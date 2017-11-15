/**
 * Read-only listing of recent deliveries for the admin API.
 */

import * as http from "http";
import * as querystring from "querystring";
import {
  countDeliveriesTotal,
  listRecentDeliverySummaries,
} from "../db/deliveryRepo";
import { log } from "../logging";

export function parseDeliveriesLimitParam(raw: string | null): number {
  if (raw === null || raw === "") {
    return 25;
  }
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 1 || n > 100) {
    throw new Error("invalid_limit");
  }
  return n;
}

function firstQueryParam(
  v: string | string[] | undefined
): string | undefined {
  if (v === undefined) {
    return undefined;
  }
  return Array.isArray(v) ? v[0] : v;
}

export async function handleGetV1Deliveries(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  search: string
): Promise<void> {
  const qs = search.startsWith("?") ? search.slice(1) : search;
  const params = querystring.parse(qs);
  const limitRaw = firstQueryParam(params.limit);
  const limitParam =
    limitRaw === undefined ? null : String(limitRaw);
  let limit: number;
  try {
    limit = parseDeliveriesLimitParam(limitParam);
  } catch {
    sendJson(res, 400, { error: "invalid_limit" });
    return;
  }

  try {
    const rows = await listRecentDeliverySummaries(limit);
    const total = await countDeliveriesTotal();
    log.info("deliveries_list", { count: rows.length, total });
    sendJson(res, 200, {
      items: rows,
      count: rows.length,
      total,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log.error("deliveries_list_failed", { message: msg });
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
