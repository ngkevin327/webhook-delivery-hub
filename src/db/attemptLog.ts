/**
 * Append-only log of each delivery HTTP attempt.
 */

import { query } from "./pool";
import { DeliveryId } from "../types/delivery";

export interface AttemptLogInput {
  deliveryId: DeliveryId;
  attemptNumber: number;
  httpStatus: number | null;
  errorMessage: string | null;
  durationMs: number;
  bytesSent: number;
}

export async function recordDeliveryAttempt(
  input: AttemptLogInput
): Promise<void> {
  if (input.attemptNumber < 1 || input.attemptNumber > 1000) {
    throw new Error("attemptNumber out of range");
  }
  if (input.durationMs < 0 || input.durationMs > 600000) {
    throw new Error("durationMs out of range");
  }
  const sql = `
    INSERT INTO delivery_attempts (
      delivery_id, attempt_number, http_status, error_message,
      duration_ms, bytes_sent
    )
    VALUES ($1, $2, $3, $4, $5, $6)
  `;
  await query(sql, [
    input.deliveryId,
    input.attemptNumber,
    input.httpStatus,
    input.errorMessage,
    input.durationMs,
    input.bytesSent,
  ]);
}

export interface AttemptRow {
  attemptNumber: number;
  httpStatus: number | null;
  errorMessage: string | null;
  durationMs: number;
  recordedAt: Date;
}

export async function listAttemptsForDelivery(
  deliveryId: DeliveryId,
  limit: number
): Promise<AttemptRow[]> {
  if (limit < 1 || limit > 200) {
    throw new Error("limit out of range");
  }
  const sql = `
    SELECT attempt_number AS "attemptNumber",
           http_status AS "httpStatus",
           error_message AS "errorMessage",
           duration_ms AS "durationMs",
           recorded_at AS "recordedAt"
    FROM delivery_attempts
    WHERE delivery_id = $1
    ORDER BY recorded_at DESC
    LIMIT $2
  `;
  const res = await query(sql, [deliveryId, limit]);
  return res.rows as AttemptRow[];
}

export async function countAttempts(deliveryId: DeliveryId): Promise<number> {
  const sql = `
    SELECT COUNT(*)::int AS c
    FROM delivery_attempts
    WHERE delivery_id = $1
  `;
  const res = await query(sql, [deliveryId]);
  return res.rows[0].c as number;
}
