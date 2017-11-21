/**
 * Safely read JSON bodies from incoming HTTP requests with a byte ceiling.
 */

import * as http from "http";

export interface ReadJsonOptions {
  maxBytes: number;
}

export interface ReadJsonSuccess<T> {
  ok: true;
  value: T;
}

export interface ReadJsonFailure {
  ok: false;
  status: number;
  error: string;
}

export type ReadJsonResult<T> = ReadJsonSuccess<T> | ReadJsonFailure;

function readRawBody(
  req: http.IncomingMessage,
  maxBytes: number
): Promise<ReadJsonFailure | { ok: true; raw: string }> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on("data", (c: Buffer) => {
      total += c.length;
      if (total > maxBytes) {
        resolve({
          ok: false,
          status: 413,
          error: "payload_too_large",
        });
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      const buf = Buffer.concat(chunks);
      resolve({ ok: true, raw: buf.toString("utf8") });
    });
    req.on("error", (err: Error) => {
      resolve({
        ok: false,
        status: 400,
        error: err.message,
      });
    });
  });
}

export async function readJsonBody<T>(
  req: http.IncomingMessage,
  opts: ReadJsonOptions
): Promise<ReadJsonResult<T>> {
  const rawResult = await readRawBody(req, opts.maxBytes);
  if (!rawResult.ok) {
    return rawResult;
  }
  const text = rawResult.raw.trim();
  if (text.length === 0) {
    return {
      ok: false,
      status: 400,
      error: "empty_body",
    };
  }
  try {
    const parsed = JSON.parse(text) as T;
    return { ok: true, value: parsed };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      status: 400,
      error: `invalid_json:${msg}`,
    };
  }
}
