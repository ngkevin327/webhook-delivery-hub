/**
 * PostgreSQL connection pool for delivery persistence.
 */

import { Pool, PoolClient, QueryResult } from "pg";
import { getConfig } from "../config";
import { log } from "../logging";

let pool: Pool | null = null;

/**
 * Appends `application_name` for pg_stat_activity visibility unless already set.
 */
export function databaseUrlWithApplicationName(
  databaseUrl: string,
  applicationName: string = "reliable_webhooks"
): string {
  /*
   * Driver-specific: libpq honors application_name for pg_stat_activity.
   * Skip when already set so docker-compose DATABASE_URL remains authoritative.
   */
  if (databaseUrl.indexOf("application_name=") >= 0) {
    return databaseUrl;
  }
  const joiner = databaseUrl.indexOf("?") >= 0 ? "&" : "?";
  return `${databaseUrl}${joiner}application_name=${encodeURIComponent(
    applicationName
  )}`;
}

export function getPool(): Pool {
  if (pool === null) {
    const cfg = getConfig();
    const conn = databaseUrlWithApplicationName(cfg.databaseUrl);
    pool = new Pool({
      connectionString: conn,
      max: cfg.databasePoolMax,
      idleTimeoutMillis: cfg.pgPoolIdleTimeoutMs,
      connectionTimeoutMillis: cfg.pgConnectionTimeoutMs,
    });
    pool.on("error", (err: Error) => {
      log.error("pg_pool_error", { message: err.message });
    });
  }
  return pool;
}

export async function withClient<T>(
  fn: (c: PoolClient) => Promise<T>
): Promise<T> {
  const p = getPool();
  const client = await p.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function query(
  text: string,
  params?: any[]
): Promise<QueryResult> {
  const p = getPool();
  return p.query(text, params);
}

export async function closePool(): Promise<void> {
  if (pool !== null) {
    await pool.end();
    pool = null;
  }
}
