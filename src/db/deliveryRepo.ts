/**
 * Persistence helpers for webhook deliveries.
 */

import { query } from "./pool";
import { randomUuid } from "./uuid";
import {
  DeliveryId,
  DeliveryRecord,
  DeliveryStatus,
  newDeliveryId,
  newSubscriberId,
  SubscriberId,
} from "../types/delivery";

export interface InsertDeliveryInput {
  subscriberId: SubscriberId;
  eventType: string;
  eventId: string;
  payload: string;
  contentType: string;
}

function mapJoinedRow(row: Record<string, unknown>): DeliveryRecord {
  return {
    id: newDeliveryId(String(row.id)),
    subscriberId: newSubscriberId(String(row.subscriber_id)),
    targetUrl: String(row.target_url || ""),
    payload: String(row.payload),
    contentType: String(row.content_type),
    status: row.status as DeliveryRecord["status"],
    attemptCount: Number(row.attempt_count),
    nextAttemptAt: row.next_attempt_at
      ? new Date(String(row.next_attempt_at))
      : null,
    lastError: row.last_error ? String(row.last_error) : null,
    createdAt: new Date(String(row.created_at)),
    updatedAt: new Date(String(row.updated_at)),
  };
}

export async function insertDelivery(
  input: InsertDeliveryInput
): Promise<DeliveryId> {
  const id = randomUuid() as DeliveryId;
  const sql = `
    INSERT INTO deliveries (
      id, subscriber_id, event_type, event_id, payload, content_type,
      status, attempt_count, next_attempt_at, last_error, created_at, updated_at
    )
    VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, NOW(), NULL, NOW(), NOW()
    )
  `;
  const params = [
    id,
    input.subscriberId,
    input.eventType,
    input.eventId,
    input.payload,
    input.contentType,
    DeliveryStatus.Pending,
    0,
  ];
  await query(sql, params);
  return id;
}

export async function findDeliveryById(
  id: DeliveryId
): Promise<DeliveryRecord | null> {
  const sql = `
    SELECT d.*, s.target_url
    FROM deliveries d
    JOIN subscribers s ON s.id = d.subscriber_id
    WHERE d.id = $1
  `;
  const res = await query(sql, [id]);
  if (res.rows.length === 0) {
    return null;
  }
  return mapJoinedRow(res.rows[0] as Record<string, unknown>);
}

export async function listDueDeliveries(
  limit: number
): Promise<DeliveryRecord[]> {
  if (limit < 1 || limit > 500) {
    throw new Error("listDueDeliveries limit out of range");
  }
  const sql = `
    SELECT d.*, s.target_url
    FROM deliveries d
    JOIN subscribers s ON s.id = d.subscriber_id
    WHERE d.status IN ('pending', 'failed_retryable', 'in_flight')
      AND s.disabled = false
      AND (d.next_attempt_at IS NULL OR d.next_attempt_at <= NOW())
    ORDER BY d.next_attempt_at ASC NULLS LAST
    LIMIT $1
  `;
  const res = await query(sql, [limit]);
  return res.rows.map((r) =>
    mapJoinedRow(r as Record<string, unknown>)
  );
}

export async function updateDeliveryState(
  record: DeliveryRecord
): Promise<void> {
  const sql = `
    UPDATE deliveries
    SET status = $2,
        attempt_count = $3,
        next_attempt_at = $4,
        last_error = $5,
        updated_at = NOW()
    WHERE id = $1
  `;
  await query(sql, [
    record.id,
    record.status,
    record.attemptCount,
    record.nextAttemptAt,
    record.lastError,
  ]);
}

export interface DeliverySummaryRow {
  id: string;
  subscriberId: string;
  subscriberName: string;
  eventType: string;
  eventId: string;
  status: string;
  attemptCount: number;
  updatedAt: string;
}

export async function listRecentDeliverySummaries(
  limit: number
): Promise<DeliverySummaryRow[]> {
  if (limit < 1 || limit > 200) {
    throw new Error("listRecentDeliverySummaries limit out of range");
  }
  const sql = `
    SELECT d.id,
           d.subscriber_id AS "subscriberId",
           s.name AS "subscriberName",
           d.event_type AS "eventType",
           d.event_id AS "eventId",
           d.status,
           d.attempt_count AS "attemptCount",
           d.updated_at AS "updatedAt"
    FROM deliveries d
    JOIN subscribers s ON s.id = d.subscriber_id
    ORDER BY d.updated_at DESC
    LIMIT $1
  `;
  const res = await query(sql, [limit]);
  return res.rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      subscriberId: String(r.subscriberId),
      subscriberName: String(r.subscriberName),
      eventType: String(r.eventType),
      eventId: String(r.eventId),
      status: String(r.status),
      attemptCount: Number(r.attemptCount),
      updatedAt:
        r.updatedAt instanceof Date
          ? r.updatedAt.toISOString()
          : String(r.updatedAt),
    };
  });
}

export async function countDeliveriesByStatus(
  status: string
): Promise<number> {
  const sql = `
    SELECT COUNT(*)::int AS c
    FROM deliveries
    WHERE status = $1
  `;
  const res = await query(sql, [status]);
  return res.rows[0].c as number;
}

export async function countDeliveriesTotal(): Promise<number> {
  const sql = `SELECT COUNT(*)::int AS c FROM deliveries`;
  const res = await query(sql);
  return res.rows[0].c as number;
}

export async function markInFlight(id: DeliveryId): Promise<boolean> {
  const sql = `
    UPDATE deliveries
    SET status = 'in_flight', updated_at = NOW()
    WHERE id = $1 AND status IN ('pending', 'failed_retryable')
    RETURNING id
  `;
  const res = await query(sql, [id]);
  return res.rowCount !== undefined && res.rowCount > 0;
}
