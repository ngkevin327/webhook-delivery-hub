/**
 * One-shot worker tick for cron: drain due deliveries once then exit.
 * Usage: node dist/jobs/drainOnceMain.js
 */

import { loadConfig } from "../config";
import { log } from "../logging";
import { installSignalHandlers } from "../shutdown/handler";
import { disconnectRedis } from "../redis/client";
import { closePool } from "../db/pool";
import { drainDueBatch } from "../worker/drain";

function parseArgs(argv: string[]): { verbose: boolean } {
  let verbose = false;
  argv.forEach((a) => {
    if (a === "--verbose" || a === "-v") {
      verbose = true;
    }
  });
  return { verbose };
}

async function teardown(): Promise<void> {
  try {
    await closePool();
  } catch (e) {
    log.warn("drain_teardown_pg", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
  try {
    await disconnectRedis();
  } catch (e) {
    log.warn("drain_teardown_redis", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

async function run(): Promise<void> {
  installSignalHandlers();
  const flags = parseArgs(process.argv.slice(2));

  const cfg = loadConfig();
  log.info("drain_once_start", {
    nodeEnv: cfg.nodeEnv,
    region: cfg.awsRegion,
    verbose: flags.verbose,
  });

  const result = await drainDueBatch();
  log.info("drain_once_done", {
    processed: result.processed,
    skippedNoLock: result.skippedNoLock,
  });

  await teardown();

  if (result.skippedNoLock) {
    process.exitCode = 2;
  } else {
    process.exitCode = 0;
  }
}

run()
  .then(() => {
    process.exit(process.exitCode === undefined ? 0 : process.exitCode);
  })
  .catch((err) => {
    log.error("drain_once_fatal", {
      message: err instanceof Error ? err.message : String(err),
    });
    teardown()
      .then(() => process.exit(1))
      .catch(() => process.exit(1));
  });

/**
 * Exit codes: 0 processed work or empty queue, 2 lost leader lock, 1 unexpected error.
 * Compose/cron can treat 2 as benign when multiple workers race.
 */
export function drainOnceExitCodeHelp(): string {
  return [
    "0 — processed batch or nothing to do after acquiring lock",
    "1 — configuration or runtime failure",
    "2 — another worker held the Redis leader lock",
  ].join("\n");
}

export function describeDrainOnceUsage(): string {
  return [
    "drainOnceMain.js [--verbose]",
    "",
    "Connects to Redis/Postgres using env, acquires leader lock,",
    "runs one drainDueBatch, then exits with a documented code.",
  ].join("\n");
}

export async function runDrainOnceBody(): Promise<{
  processed: number;
  skippedNoLock: boolean;
}> {
  const result = await drainDueBatch();
  return {
    processed: result.processed,
    skippedNoLock: result.skippedNoLock,
  };
}
