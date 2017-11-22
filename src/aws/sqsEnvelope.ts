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

/**
 * Expected worker queue JSON shape:
 * { "subscriberId": "uuid", "envelope": { ...WebhookEventEnvelope } }
 */
export function parseSqsFanoutBody(raw: string): SqsParseOutcome {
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
