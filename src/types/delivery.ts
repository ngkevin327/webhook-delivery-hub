/**
 * Core delivery lifecycle for a single webhook attempt chain.
 */

export type DeliveryId = string & { readonly __brand: "DeliveryId" };
export type SubscriberId = string & { readonly __brand: "SubscriberId" };

export const DeliveryStatus = {
  Pending: "pending",
  InFlight: "in_flight",
  Succeeded: "succeeded",
  FailedRetryable: "failed_retryable",
  DeadLettered: "dead_lettered",
} as const;

export type DeliveryStatus =
  (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

export interface DeliveryRecord {
  id: DeliveryId;
  subscriberId: SubscriberId;
  targetUrl: string;
  payload: string;
  contentType: string;
  status: DeliveryStatus;
  attemptCount: number;
  nextAttemptAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function isTerminalStatus(s: DeliveryStatus): boolean {
  return (
    s === DeliveryStatus.Succeeded || s === DeliveryStatus.DeadLettered
  );
}

export function assertDeliveryRecord(x: unknown): asserts x is DeliveryRecord {
  if (typeof x !== "object" || x === null) {
    throw new Error("DeliveryRecord expected");
  }
  const o = x as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.subscriberId !== "string") {
    throw new Error("DeliveryRecord id fields invalid");
  }
}

/** Maps HTTP status to whether we should retry or dead-letter immediately. */
export function classifyHttpOutcome(status: number): "ok" | "retry" | "fail" {
  if (status >= 200 && status < 300) {
    return "ok";
  }
  if (status === 408 || status === 429) {
    return "retry";
  }
  if (status >= 500 && status < 600) {
    return "retry";
  }
  if (status >= 400 && status < 500) {
    return "fail";
  }
  return "retry";
}

export interface DeliveryAttemptMeta {
  deliveryId: DeliveryId;
  attemptNumber: number;
  startedAt: Date;
  finishedAt: Date;
  httpStatus: number | null;
  bytesSent: number;
}

export function newDeliveryId(raw: string): DeliveryId {
  if (!raw || raw.length > 128) {
    throw new Error("Invalid delivery id");
  }
  return raw as DeliveryId;
}

export function newSubscriberId(raw: string): SubscriberId {
  if (!raw || raw.length > 64) {
    throw new Error("Invalid subscriber id");
  }
  return raw as SubscriberId;
}
