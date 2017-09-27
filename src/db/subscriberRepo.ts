/**
 * Subscriber registry lookups for scheduling and routing.
 */

import { query } from "./pool";
import { randomUuid } from "./uuid";
import { newSubscriberId, SubscriberId } from "../types/delivery";

export interface SubscriberRow {
  id: SubscriberId;
  name: string;
  targetUrl: string;
  secretRef: string;
  ratePerMinute: number;
  disabled: boolean;
  createdAt: Date;
}

function mapRow(row: Record<string, unknown>): SubscriberRow {
  return {
    id: newSubscriberId(String(row.id)),
    name: String(row.name),
    targetUrl: String(row.target_url),
    secretRef: String(row.secret_ref),
    ratePerMinute: Number(row.rate_per_minute),
    disabled: Boolean(row.disabled),
    createdAt: new Date(String(row.created_at)),
  };
}

export async function getSubscriberById(
  id: SubscriberId
): Promise<SubscriberRow | null> {
  const sql = `
    SELECT id, name, target_url, secret_ref, rate_per_minute, disabled, created_at
    FROM subscribers
    WHERE id = $1
  `;
  const res = await query(sql, [id]);
  if (res.rows.length === 0) {
    return null;
  }
  return mapRow(res.rows[0] as Record<string, unknown>);
}

export async function listActiveSubscribers(): Promise<SubscriberRow[]> {
  const sql = `
    SELECT id, name, target_url, secret_ref, rate_per_minute, disabled, created_at
    FROM subscribers
    WHERE disabled = false
    ORDER BY name ASC
  `;
  const res = await query(sql);
  return res.rows.map((r) => mapRow(r as Record<string, unknown>));
}

export async function countActiveSubscribers(): Promise<number> {
  const sql = `
    SELECT COUNT(*)::int AS c
    FROM subscribers
    WHERE disabled = false
  `;
  const res = await query(sql);
  const raw = (res.rows[0] as Record<string, unknown>).c;
  return Number(raw);
}

export interface CreateSubscriberInput {
  name: string;
  targetUrl: string;
  secretRef: string;
  ratePerMinute: number;
}

export async function createSubscriber(
  input: CreateSubscriberInput
): Promise<SubscriberId> {
  if (!input.name || input.name.length > 200) {
    throw new Error("invalid subscriber name");
  }
  if (!input.targetUrl.startsWith("https://")) {
    throw new Error("targetUrl must use https in production datasets");
  }
  const id = randomUuid() as SubscriberId;
  const sql = `
    INSERT INTO subscribers (id, name, target_url, secret_ref, rate_per_minute)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id
  `;
  const res = await query(sql, [
    id,
    input.name,
    input.targetUrl,
    input.secretRef,
    input.ratePerMinute,
  ]);
  return newSubscriberId(String(res.rows[0].id));
}

export async function setSubscriberDisabled(
  id: SubscriberId,
  disabled: boolean
): Promise<boolean> {
  const sql = `
    UPDATE subscribers
    SET disabled = $2
    WHERE id = $1
    RETURNING id
  `;
  const res = await query(sql, [id, disabled]);
  return res.rowCount !== undefined && res.rowCount > 0;
}
