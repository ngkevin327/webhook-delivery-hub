/**
 * Minimal HTTP/HTTPS POST client with hard timeouts (Node 8 http module).
 */

import * as http from "http";
import * as https from "https";
import { URL } from "url";
import { getConfig } from "../config";
import { log } from "../logging";
import { clampOutboundTimeoutMs } from "./outboundTimeout";
import { OutboundRequest, OutboundResponse } from "./types";
import { truncateBody } from "./types";

function normalizeHeaders(
  raw: http.IncomingHttpHeaders
): Record<string, string> {
  const out: Record<string, string> = {};
  Object.keys(raw).forEach((k) => {
    const v = raw[k];
    if (typeof v === "string") {
      out[k] = v;
    } else if (Array.isArray(v) && v.length > 0) {
      out[k] = v.join(", ");
    }
  });
  return out;
}

export function sendWebhook(
  req: OutboundRequest
): Promise<OutboundResponse> {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const finish = (r: OutboundResponse) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };

    let url: URL;
    try {
      url = new URL(req.url);
    } catch (e) {
      finish({
        statusCode: null,
        headers: {},
        bodySnippet: "",
        bytesSent: Buffer.byteLength(req.body, "utf8"),
        elapsedMs: Date.now() - started,
        errorMessage: "invalid url",
      });
      return;
    }

    const isHttps = url.protocol === "https:";
    const lib = isHttps ? https : http;

    const cfg = getConfig();
    const responseCap = cfg.outboundResponseBodyMaxBytes;
    const headers: http.OutgoingHttpHeaders = {
      ...req.headers,
      "Content-Length": Buffer.byteLength(req.body, "utf8"),
      "User-Agent": cfg.httpUserAgent,
    };

    const socketTimeoutMs = clampOutboundTimeoutMs(
      req.timeoutMs,
      cfg.httpOutboundMinTimeoutMs,
      cfg.httpOutboundMaxTimeoutMs
    );

    const opts: http.RequestOptions = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method: req.method,
      headers,
      timeout: socketTimeoutMs,
    };

    const request = lib.request(opts, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => {
        chunks.push(c);
        const total = Buffer.concat(chunks);
        if (total.length > responseCap * 2) {
          res.destroy();
        }
      });
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString("utf8");
        finish({
          statusCode: res.statusCode || null,
          headers: normalizeHeaders(res.headers),
          bodySnippet: truncateBody(text, responseCap),
          bytesSent: Buffer.byteLength(req.body, "utf8"),
          elapsedMs: Date.now() - started,
          errorMessage: null,
        });
      });
    });

    request.on("timeout", () => {
      request.abort();
      log.warn("http_timeout", { url: req.url });
      finish({
        statusCode: null,
        headers: {},
        bodySnippet: "",
        bytesSent: Buffer.byteLength(req.body, "utf8"),
        elapsedMs: Date.now() - started,
        errorMessage: "timeout",
      });
    });

    request.on("error", (err: Error) => {
      log.warn("http_error", { url: req.url, message: err.message });
      finish({
        statusCode: null,
        headers: {},
        bodySnippet: "",
        bytesSent: Buffer.byteLength(req.body, "utf8"),
        elapsedMs: Date.now() - started,
        errorMessage: err.message,
      });
    });

    request.write(req.body, "utf8");
    request.end();
  });
}
