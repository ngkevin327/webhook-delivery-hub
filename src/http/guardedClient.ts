/**
 * Wraps the raw webhook client with circuit breaker accounting.
 */

import {
  allowRequest,
  recordFailure,
  recordSuccess,
} from "./circuitBreaker";
import { sendWebhook } from "./client";
import { inc } from "../metrics/counters";
import { OutboundRequest, OutboundResponse } from "./types";

export async function sendWebhookGuarded(
  req: OutboundRequest
): Promise<OutboundResponse> {
  if (!allowRequest(req.url)) {
    inc("circuit_breaker_blocks", 1);
    return {
      statusCode: null,
      headers: {},
      bodySnippet: "",
      bytesSent: Buffer.byteLength(req.body, "utf8"),
      elapsedMs: 0,
      errorMessage: "circuit_open",
    };
  }

  const res = await sendWebhook(req);
  if (res.errorMessage || res.statusCode === null) {
    recordFailure(req.url);
  } else if (res.statusCode >= 500) {
    recordFailure(req.url);
  } else {
    recordSuccess(req.url);
  }
  return res;
}
