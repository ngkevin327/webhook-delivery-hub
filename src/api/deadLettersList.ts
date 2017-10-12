/**
 * Admin listing of dead-letter rows for support workflows.
 *
 * Routes:
 * - GET /v1/dead-letters?limit=50 — newest rows (same limit semantics as deliveries).
 * - GET /v1/dead-letters?deliveryId=<uuid> — single row for that delivery if present.
 */

import * as http from "http";
import * as querystring from "querystring";
import {
  countDeadLetters,
  findDeadLetterByDelivery,
  listRecentDeadLetters,
} from "../delivery/deadLetter";
import { getConfig } from "../config";
import { newDeliveryId } from "../types/delivery";
import { log } from "../logging";
import { parseDeliveriesLimitParam } from "./deliveriesList";

/** Parsed query for the list endpoint (no delivery filter). */
export interface DeadLettersListQuery {
  readonly kind: "list";
  readonly limit: number;
}

/** Parsed query for lookup by delivery id. */
export interface DeadLettersByDeliveryQuery {
  readonly kind: "byDelivery";
  readonly deliveryId: string;
}

export type ParsedDeadLettersQuery =
  | DeadLettersListQuery
  | DeadLettersByDeliveryQuery
  | { readonly kind: "invalid_limit" };

/**
 * Parses `url.search` (with or without leading `?`) into list vs single-delivery mode.
 * Delivery id wins when present; limit applies only to the list mode.
 */
function firstParam(
  v: string | string[] | undefined
): string | undefined {
  if (v === undefined) {
    return undefined;
  }
  return Array.isArray(v) ? v[0] : v;
}

export function parseDeadLettersQuery(search: string): ParsedDeadLettersQuery {
  const qs = search.startsWith("?") ? search.slice(1) : search;
  const params = querystring.parse(qs);
  const deliveryRaw = firstParam(params.deliveryId);
  if (deliveryRaw !== undefined && deliveryRaw !== "") {
    return { kind: "byDelivery", deliveryId: deliveryRaw };
  }
  const limitRaw = firstParam(params.limit);
  const limitParam =
    limitRaw === undefined ? null : String(limitRaw);
  try {
    const limit = parseDeliveriesLimitParam(
      limitParam,
      getConfig().adminListLimitMax
    );
    return { kind: "list", limit };
  } catch {
    return { kind: "invalid_limit" };
  }
}

export async function handleGetV1DeadLetters(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  search: string
): Promise<void> {
  const parsed = parseDeadLettersQuery(search);

  if (parsed.kind === "invalid_limit") {
    sendJson(res, 400, { error: "invalid_limit" });
    return;
  }

  if (parsed.kind === "byDelivery") {
    try {
      const id = newDeliveryId(parsed.deliveryId);
      const row = await findDeadLetterByDelivery(id);
      if (!row) {
        sendJson(res, 404, { error: "not_found" });
        return;
      }
      sendJson(res, 200, { item: row });
      return;
    } catch {
      sendJson(res, 400, { error: "invalid_delivery_id" });
      return;
    }
  }

  const limit = parsed.limit;

  try {
    const rows = await listRecentDeadLetters(limit);
    const total = await countDeadLetters();
    log.info("dead_letters_list", { count: rows.length, total });
    sendJson(res, 200, {
      items: rows,
      count: rows.length,
      total,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error("dead_letters_list_failed", { message: msg });
    sendJson(res, 500, { error: "query_failed" });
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
