/**
 * HMAC-SHA256 signing for outbound webhook bodies (recipient verification).
 */

import * as crypto from "crypto";
import { getConfig } from "../config";

const HEADER_SIGNATURE = "X-Webhook-Signature";
const HEADER_TIMESTAMP = "X-Webhook-Timestamp";

export interface SignResult {
  signatureHeader: string;
  timestampHeader: string;
  body: string;
}

function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

export function signPayload(body: string, timestampSec: number): SignResult {
  const secret = getConfig().webhookSigningSecret;
  const payload = `${timestampSec}.${body}`;
  const h = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
  const signatureHeader = `sha256=${h}`;
  return {
    signatureHeader,
    timestampHeader: String(timestampSec),
    body,
  };
}

export function buildSignedHeaders(
  body: string
): Record<string, string> {
  const ts = Math.floor(Date.now() / 1000);
  const signed = signPayload(body, ts);
  return {
    [HEADER_SIGNATURE]: signed.signatureHeader,
    [HEADER_TIMESTAMP]: signed.timestampHeader,
    "Content-Type": "application/json",
  };
}

export interface VerifyInput {
  rawBody: string;
  signatureHeader: string | undefined;
  timestampHeader: string | undefined;
  nowSec?: number;
}

export function verifySignature(input: VerifyInput): boolean {
  const secret = getConfig().webhookSigningSecret;
  const sig = input.signatureHeader;
  const tsRaw = input.timestampHeader;
  if (!sig || !tsRaw) {
    return false;
  }
  const m = /^sha256=([a-f0-9]+)$/.exec(sig);
  if (!m) {
    return false;
  }
  const ts = parseInt(tsRaw, 10);
  if (Number.isNaN(ts)) {
    return false;
  }
  const now =
    input.nowSec !== undefined
      ? input.nowSec
      : Math.floor(Date.now() / 1000);
  const maxSkew = getConfig().webhookClockSkewSec;
  if (Math.abs(now - ts) > maxSkew) {
    return false;
  }
  const payload = `${ts}.${input.rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
  return constantTimeEqual(m[1], expected);
}

export function signatureHeaderNames(): {
  signature: string;
  timestamp: string;
} {
  return {
    signature: HEADER_SIGNATURE,
    timestamp: HEADER_TIMESTAMP,
  };
}

/**
 * Parses "sha256=..." from a header map (case-insensitive keys).
 */
export function extractSignatureFromHeaders(
  headers: Record<string, string | string[] | undefined>
): { signature?: string; timestamp?: string } {
  const lower: Record<string, string | string[] | undefined> = {};
  Object.keys(headers).forEach((k) => {
    lower[k.toLowerCase()] = headers[k];
  });
  const sigRaw =
    lower["x-webhook-signature"] !== undefined
      ? lower["x-webhook-signature"]
      : lower[HEADER_SIGNATURE.toLowerCase()];
  const tsRaw =
    lower["x-webhook-timestamp"] !== undefined
      ? lower["x-webhook-timestamp"]
      : lower[HEADER_TIMESTAMP.toLowerCase()];
  const signature = Array.isArray(sigRaw) ? sigRaw[0] : sigRaw;
  const timestamp = Array.isArray(tsRaw) ? tsRaw[0] : tsRaw;
  return { signature, timestamp };
}
