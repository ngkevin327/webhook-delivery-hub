/**
 * One-shot migration runner for SQL files (dev/staging convenience).
 */

import * as fs from "fs";
import * as path from "path";
import { log } from "../logging";
import { getPool } from "./pool";

export async function runMigrations(migrationsDir: string): Promise<void> {
  const pool = getPool();
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const full = path.join(migrationsDir, file);
    const sql = fs.readFileSync(full, "utf8");
    log.info("migration_start", { file });
    await pool.query(sql);
    log.info("migration_done", { file });
  }
}

export function defaultMigrationsDir(): string {
  return path.join(__dirname, "..", "..", "migrations");
}
