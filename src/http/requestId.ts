/**
 * Correlation ids for tracing a single HTTP exchange through logs.
 */

import * as crypto from "crypto";
import * as http from "http";
import { URL } from "url";
import { getConfig } from "../config";

export function createRequestId(): string {
  return crypto.randomBytes(12).toString("hex");
}

export function getOrCreateRequestId(req: http.IncomingMessage): string {
  const headerName = getConfig().httpRequestIdHeader;
  const raw = req.headers[headerName];
  const fromHeader = Array.isArray(raw) ? raw[0] : raw;
  if (
    fromHeader &&
    typeof fromHeader === "string" &&
    fromHeader.length > 4 &&
    fromHeader.length < 200
  ) {
    return fromHeader;
  }
  return createRequestId();
}

export function attachRequestIdHeader(
  res: http.ServerResponse,
  id: string
): void {
  res.setHeader(getConfig().httpRequestIdHeader, id);
}

export function requestIdField(id: string): { requestId: string } {
  return { requestId: id };
}

/**
 * Redacts query strings for logs (keeps path only).
 */
export function safePathForLog(urlField: string): string {
  try {
    const u = new URL(urlField, "http://localhost");
    return u.pathname;
  } catch {
    return urlField.split("?")[0].slice(0, 200);
  }
}

export function summarizeIncoming(req: http.IncomingMessage): string {
  const m = req.method || "GET";
  const u = req.url || "/";
  const pathOnly = safePathForLog(`http://x${u}`);
  return `${m} ${pathOnly}`;
}
