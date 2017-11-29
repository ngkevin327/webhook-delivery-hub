/**
 * Map raw SQS message bodies into internal webhook envelopes.
 */

import {
  coerceEnvelope,
  WebhookEventEnvelope,
} from "../types/webhookEvent";

export interface SqsFanoutPayload {
  subscriberId: string;
  envelope: WebhookEventEnvelope;
}

export interface ParseResult {
  ok: true;
  value: SqsFanoutPayload;
}

export interface ParseFailure {
  ok: false;
  reason: string;
}

export type SqsParseOutcome = ParseResult | ParseFailure;

/** Guard against pathological double-encoding loops from upstream publishers. */
const MAX_SNS_UNWRAP_DEPTH = 4;

/**
 * Expected worker queue JSON shape:
 * { "subscriberId": "uuid", "envelope": { ...WebhookEventEnvelope } }
 *
 * When the queue is subscribed to an SNS topic, the payload may be an SNS
 * notification object; we unwrap the `Message` field when present.
 */
export function parseSqsFanoutBody(raw: string): SqsParseOutcome {
  return parseSqsFanoutBodyInner(raw, 0);
}

function parseSqsFanoutBodyInner(raw: string, depth: number): SqsParseOutcome {
  if (depth > MAX_SNS_UNWRAP_DEPTH) {
    return { ok: false, reason: "sns_unwrap_depth" };
  }
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, reason: `json:${msg}` };
  }
  if (typeof parsed !== "object" || parsed === null) {
    return { ok: false, reason: "not_object" };
  }
  /*
   * SNS notifications repeat the outer envelope; only the string Message body
   * carries our fanout JSON. Ignore other Type values and pass through.
   */
  if (
    parsed.Type === "Notification" &&
    typeof parsed.Message === "string"
  ) {
    return parseSqsFanoutBodyInner(parsed.Message, depth + 1);
  }
  if (typeof parsed.subscriberId !== "string") {
    return { ok: false, reason: "missing_subscriberId" };
  }
  if (parsed.subscriberId.length < 8 || parsed.subscriberId.length > 64) {
    return { ok: false, reason: "bad_subscriberId" };
  }
  if (typeof parsed.envelope !== "object" || parsed.envelope === null) {
    return { ok: false, reason: "missing_envelope" };
  }
  try {
    const envelope = coerceEnvelope(parsed.envelope);
    return {
      ok: true,
      value: {
        subscriberId: parsed.subscriberId,
        envelope,
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, reason: `envelope:${msg}` };
  }
}


export function formatSqsFanoutBody(payload: SqsFanoutPayload): string {
  return JSON.stringify({
    subscriberId: payload.subscriberId,
    envelope: {
      eventType: payload.envelope.eventType,
      eventId: payload.envelope.eventId,
      occurredAt: payload.envelope.occurredAt,
      payloadJson: payload.envelope.payloadJson,
    },
  });
}

export function describeParseOutcome(o: SqsParseOutcome): string {
  if (o.ok) {
    return `ok subscriber=${o.value.subscriberId} event=${o.value.envelope.eventType}`;
  }
  return `fail:${o.reason}`;
}
