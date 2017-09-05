/**
 * Inbound event envelope before persistence (application-level contract).
 */

export interface WebhookEventEnvelope {
  /** Logical name of the event, e.g. invoice.paid */
  eventType: string;
  /** Opaque id for idempotency keys at the subscriber */
  eventId: string;
  /** ISO-8601 timestamp when the event was created in the producer */
  occurredAt: string;
  /** JSON-serialized payload; stored as text in DB */
  payloadJson: string;
}

export type SigningAlgorithm = "sha256";

export interface SignedWebhookPayload extends WebhookEventEnvelope {
  algorithm: SigningAlgorithm;
}

export function parseOccurredAt(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid occurredAt: ${iso}`);
  }
  return d;
}

export function summarizeEnvelope(e: WebhookEventEnvelope): string {
  return `${e.eventType}#${e.eventId}@${e.occurredAt}`;
}

const MAX_EVENT_TYPE_LEN = 128;
const MAX_EVENT_ID_LEN = 256;

export function validateEnvelope(e: WebhookEventEnvelope): void {
  if (!e.eventType || e.eventType.length > MAX_EVENT_TYPE_LEN) {
    throw new Error("eventType invalid");
  }
  if (!e.eventId || e.eventId.length > MAX_EVENT_ID_LEN) {
    throw new Error("eventId invalid");
  }
  parseOccurredAt(e.occurredAt);
  if (typeof e.payloadJson !== "string") {
    throw new Error("payloadJson must be string");
  }
  if (e.payloadJson.length > 1024 * 512) {
    throw new Error("payload too large for single row");
  }
}

/** Narrow unknown JSON from queue workers into a typed envelope. */
export function coerceEnvelope(input: unknown): WebhookEventEnvelope {
  if (typeof input !== "object" || input === null) {
    throw new Error("envelope must be object");
  }
  const o = input as Record<string, unknown>;
  const eventType = o.eventType;
  const eventId = o.eventId;
  const occurredAt = o.occurredAt;
  const payloadJson = o.payloadJson;
  if (
    typeof eventType !== "string" ||
    typeof eventId !== "string" ||
    typeof occurredAt !== "string" ||
    typeof payloadJson !== "string"
  ) {
    throw new Error("envelope fields missing or wrong type");
  }
  const env: WebhookEventEnvelope = {
    eventType,
    eventId,
    occurredAt,
    payloadJson,
  };
  validateEnvelope(env);
  return env;
}
