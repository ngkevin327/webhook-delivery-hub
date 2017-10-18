/**
 * HTTP ingress for enqueueing outbound webhook deliveries from the app.
 */

import * as http from "http";
import { insertDelivery } from "../db/deliveryRepo";
import { getSubscriberById } from "../db/subscriberRepo";
import { getConfig } from "../config";
import { readJsonBody } from "../http/readJsonBody";
import { log } from "../logging";
import {
  recordWebhookEventAccepted,
  recordWebhookPayloadRejected,
} from "../metrics/counters";
import { newSubscriberId, SubscriberId } from "../types/delivery";
import {
  validateEnvelope,
  WebhookEventEnvelope,
} from "../types/webhookEvent";

export interface IngestPayload {
  subscriberId: string;
  eventType: string;
  eventId: string;
  occurredAt: string;
  payloadJson: string;
}

export async function handlePostV1Events(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<void> {
  const parsed = await readJsonBody<IngestPayload>(req, {
    maxBytes: getConfig().webhookIngestMaxBytes,
  });
  if (!parsed.ok) {
    if (parsed.status === 413) {
      recordWebhookPayloadRejected();
    }
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }
  const body = parsed.value;
  if (
    typeof body.subscriberId !== "string" ||
    typeof body.eventType !== "string" ||
    typeof body.eventId !== "string" ||
    typeof body.occurredAt !== "string" ||
    typeof body.payloadJson !== "string"
  ) {
    sendJson(res, 400, { error: "missing_fields" });
    return;
  }

  let subId: SubscriberId;
  try {
    subId = newSubscriberId(body.subscriberId);
  } catch {
    sendJson(res, 400, { error: "invalid_subscriber_id" });
    return;
  }

  const sub = await getSubscriberById(subId);
  if (!sub || sub.disabled) {
    sendJson(res, 404, { error: "subscriber_not_found" });
    return;
  }

  const envelope: WebhookEventEnvelope = {
    eventType: body.eventType,
    eventId: body.eventId,
    occurredAt: body.occurredAt,
    payloadJson: body.payloadJson,
  };

  try {
    validateEnvelope(envelope);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    sendJson(res, 400, { error: "invalid_envelope", detail: msg });
    return;
  }

  try {
    const deliveryId = await insertDelivery({
      subscriberId: subId,
      eventType: envelope.eventType,
      eventId: envelope.eventId,
      payload: envelope.payloadJson,
      contentType: "application/json",
    });
    recordWebhookEventAccepted();
    log.info("ingest_enqueued", {
      deliveryId,
      subscriberId: body.subscriberId,
      eventType: body.eventType,
    });
    sendJson(res, 202, {
      status: "accepted",
      deliveryId,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error("ingest_failed", { message: msg });
    sendJson(res, 500, { error: "enqueue_failed" });
  }
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: object
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload, "utf8"),
  });
  res.end(payload);
}
