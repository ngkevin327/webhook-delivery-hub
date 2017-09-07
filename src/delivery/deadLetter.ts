/**
 * Dead-letter persistence and listing for failed deliveries.
 */

import { randomBytes } from "crypto";
import { query } from "../db/pool";
import { log } from "../logging";
import type { DeliveryId } from "../types/delivery";

export interface DeadLetterRow {
  id: string;
  deliveryId: DeliveryId;
  reason: string;
  finalPayload: string;
  createdAt: Date;
}

function newId(): string {
  return randomBytes(16).toString("hex");
}

export async function recordDeadLetter(
  deliveryId: DeliveryId,
  reason: string,
  finalPayload: string
): Promise<string> {
  const id = newId();
  const sql = `
    INSERT INTO dead_letters (id, delivery_id, reason, final_payload)
    VALUES ($1, $2, $3, $4)
  `;
  await query(sql, [id, deliveryId, reason, finalPayload]);
  log.warn("dead_letter_recorded", {
    deliveryId,
    deadLetterId: id,
  });
  return id;
}

export async function listRecentDeadLetters(
  limit: number
): Promise<DeadLetterRow[]> {
  if (limit < 1 || limit > 500) {
    throw new Error("limit out of range");
  }
  const sql = `
    SELECT id, delivery_id AS "deliveryId", reason,
           final_payload AS "finalPayload", created_at AS "createdAt"
    FROM dead_letters
    ORDER BY created_at DESC
    LIMIT $1
  `;
  const res = await query(sql, [limit]);
  return res.rows as DeadLetterRow[];
}

export async function countDeadLetters(): Promise<number> {
  const res = await query(`SELECT COUNT(*)::int AS c FROM dead_letters`);
  return res.rows[0].c as number;
}

export async function findDeadLetterByDelivery(
  deliveryId: DeliveryId
): Promise<DeadLetterRow | null> {
  const sql = `
    SELECT id, delivery_id AS "deliveryId", reason,
           final_payload AS "finalPayload", created_at AS "createdAt"
    FROM dead_letters
    WHERE delivery_id = $1
    ORDER BY created_at DESC
    LIMIT 1
  `;
  const res = await query(sql, [deliveryId]);
  if (res.rows.length === 0) {
    return null;
  }
  return res.rows[0] as DeadLetterRow;
}

/**
 * Marks a delivery row as pending again after operator review (manual replay).
 * Caller must ensure subscriber endpoint is healthy before invoking.
 */
export async function enqueueReplayFromDeadLetter(
  deliveryId: DeliveryId,
  operatorNote: string
): Promise<void> {
  const sql = `
    UPDATE deliveries
    SET status = 'pending',
        attempt_count = 0,
        next_attempt_at = NOW(),
        last_error = $2,
        updated_at = NOW()
    WHERE id = $1
  `;
  const note = `replay:${operatorNote}`;
  const res = await query(sql, [deliveryId, note]);
  if (res.rowCount === 0) {
    throw new Error("delivery not found for replay");
  }
  log.info("dead_letter_replay_enqueued", { deliveryId });
}
