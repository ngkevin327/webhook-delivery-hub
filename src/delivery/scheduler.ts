/**
 * Maps HTTP/network outcomes to delivery status and next retry time.
 */

import { DeliveryStatus, classifyHttpOutcome } from "../types/delivery";
import { DeliveryRecord } from "../types/delivery";
import { nextAttemptAtFromConfig } from "./backoff";

export interface DispatchOutcome {
  httpStatus: number | null;
  errorMessage: string | null;
}

export function applyDispatchOutcome(
  record: DeliveryRecord,
  outcome: DispatchOutcome,
  maxAttempts: number
): DeliveryRecord {
  const statusCode = outcome.httpStatus;
  const err = outcome.errorMessage;

  if (statusCode !== null) {
    const c = classifyHttpOutcome(statusCode);
    if (c === "ok") {
      return {
        ...record,
        status: DeliveryStatus.Succeeded,
        attemptCount: record.attemptCount + 1,
        nextAttemptAt: null,
        lastError: null,
        updatedAt: new Date(),
      };
    }
    if (c === "fail") {
      return {
        ...record,
        status: DeliveryStatus.DeadLettered,
        attemptCount: record.attemptCount + 1,
        nextAttemptAt: null,
        lastError: `HTTP ${statusCode}`,
        updatedAt: new Date(),
      };
    }
  }

  const attempts = record.attemptCount + 1;
  if (attempts >= maxAttempts) {
    return {
      ...record,
      status: DeliveryStatus.DeadLettered,
      attemptCount: attempts,
      nextAttemptAt: null,
      lastError: err || (statusCode ? `HTTP ${statusCode}` : "delivery failed"),
      updatedAt: new Date(),
    };
  }

  const when = nextAttemptAtFromConfig(attempts - 1);
  return {
    ...record,
    status: DeliveryStatus.FailedRetryable,
    attemptCount: attempts,
    nextAttemptAt: when,
    lastError: err || (statusCode ? `HTTP ${statusCode}` : "retry"),
    updatedAt: new Date(),
  };
}

export function initialPendingRecord(
  partial: Pick<
    DeliveryRecord,
    | "id"
    | "subscriberId"
    | "targetUrl"
    | "payload"
    | "contentType"
  >
): DeliveryRecord {
  const now = new Date();
  return {
    ...partial,
    status: DeliveryStatus.Pending,
    attemptCount: 0,
    nextAttemptAt: now,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
}
