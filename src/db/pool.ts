/**
 * PostgreSQL connection pool for delivery persistence.
 */

import { Pool, PoolClient, QueryResult } from "pg";
import { getConfig } from "../config";
import { log } from "../logging";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (pool === null) {
    const cfg = getConfig();
    pool = new Pool({
      connectionString: cfg.databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10_000,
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
  params?: unknown[]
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
