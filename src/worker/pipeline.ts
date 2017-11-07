/**
 * Single-delivery execution pipeline (HTTP POST + state transitions).
 */

import { getConfig } from "../config";
import { recordDeadLetter } from "../delivery/deadLetter";
import { applyDispatchOutcome } from "../delivery/scheduler";
import {
  findDeliveryById,
  markInFlight,
  updateDeliveryState,
} from "../db/deliveryRepo";
import { getSubscriberById } from "../db/subscriberRepo";
import { sendWebhookGuarded } from "../http/guardedClient";
import { buildSignedHeaders } from "../security/hmac";
import { log } from "../logging";
import { inc, observeDeliveryStatus } from "../metrics/counters";
import { reserveSlidingWindow } from "../rateLimit/slidingWindow";
import type { DeliveryId } from "../types/delivery";
import { DeliveryStatus } from "../types/delivery";

const WINDOW_MS = 60 * 1000;

export interface PipelineResult {
  deliveryId: DeliveryId;
  outcome: "sent" | "skipped_rate_limited" | "failed" | "not_found";
  detail?: string;
}

export async function runDeliveryOnce(
  id: DeliveryId
): Promise<PipelineResult> {
  const record = await findDeliveryById(id);
  if (!record) {
    return { deliveryId: id, outcome: "not_found" };
  }

  const ok = await markInFlight(id);
  if (!ok) {
    return {
      deliveryId: id,
      outcome: "failed",
      detail: "could not claim delivery",
    };
  }

  const sub = await getSubscriberById(record.subscriberId);
  if (!sub || sub.disabled) {
    const disabled = {
      ...record,
      status: DeliveryStatus.DeadLettered,
      lastError: "subscriber disabled or missing",
      updatedAt: new Date(),
    };
    await updateDeliveryState(disabled);
    await recordDeadLetter(
      id,
      "subscriber_disabled",
      record.payload
    );
    return { deliveryId: id, outcome: "failed", detail: "subscriber disabled" };
  }

  const rl = await reserveSlidingWindow(
    record.subscriberId,
    WINDOW_MS,
    sub.ratePerMinute
  );
  if (!rl.allowed) {
    const retry = {
      ...record,
      status: DeliveryStatus.FailedRetryable,
      attemptCount: record.attemptCount,
      nextAttemptAt: new Date(Date.now() + 2000),
      lastError: "rate_limited",
      updatedAt: new Date(),
    };
    await updateDeliveryState(retry);
    observeDeliveryStatus(retry.status, true);
    return { deliveryId: id, outcome: "skipped_rate_limited" };
  }

  const headers = buildSignedHeaders(record.payload);
  const httpRes = await sendWebhookGuarded({
    url: record.targetUrl,
    method: "POST",
    headers,
    body: record.payload,
    timeoutMs: getConfig().defaultTimeoutMs,
  });

  const dispatch = applyDispatchOutcome(
    record,
    {
      httpStatus: httpRes.statusCode,
      errorMessage: httpRes.errorMessage,
    },
    getConfig().maxDeliveryAttempts
  );

  await updateDeliveryState(dispatch);

  if (dispatch.status === DeliveryStatus.DeadLettered) {
    await recordDeadLetter(
      id,
      dispatch.lastError || "unknown",
      record.payload
    );
  }

  log.info("delivery_attempt", {
    deliveryId: id,
    status: dispatch.status,
    httpStatus: httpRes.statusCode === null ? "" : String(httpRes.statusCode),
  });

  observeDeliveryStatus(dispatch.status, false);
  if (httpRes.errorMessage) {
    inc("http_errors", 1);
  }

  return {
    deliveryId: id,
    outcome: "sent",
    detail: dispatch.status,
  };
}
