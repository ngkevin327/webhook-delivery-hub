/**
 * Register OS signal handlers for clean HTTP and pool teardown.
 */

import { log } from "../logging";
import { closePool } from "../db/pool";
import { disconnectRedis } from "../redis/client";

export type ShutdownCallback = () => void | Promise<void>;

const callbacks: ShutdownCallback[] = [];

export function onShutdown(fn: ShutdownCallback): void {
  callbacks.push(fn);
}

let shuttingDown = false;

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function resetShutdownStateForTests(): void {
  shuttingDown = false;
  callbacks.length = 0;
}

async function runCallbacks(): Promise<void> {
  for (const fn of callbacks) {
    try {
      await Promise.resolve(fn());
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log.warn("shutdown_callback_error", { message: msg });
    }
  }
}

/**
 * Optional pause after user callbacks so in-flight HTTP requests can finish.
 * Bounded to avoid hanging orchestration forever.
 */
export function readShutdownGraceMs(): number {
  const raw = process.env.SHUTDOWN_GRACE_MS;
  if (raw === undefined || raw === "") {
    return 0;
  }
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 0 || n > 60_000) {
    return 0;
  }
  return n;
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Runs registered shutdown hooks, optionally waits SHUTDOWN_GRACE_MS, then
 * closes the Postgres pool and Redis connection. Safe to call once per process.
 */
export async function gracefulShutdown(reason: string): Promise<void> {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  log.info("shutdown_begin", { reason });
  await runCallbacks();
  const grace = readShutdownGraceMs();
  if (grace > 0) {
    log.info("shutdown_grace_wait", { ms: grace });
    await sleepMs(grace);
  }
  try {
    await closePool();
  } catch (e) {
    log.warn("shutdown_pg_error", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
  try {
    await disconnectRedis();
  } catch (e) {
    log.warn("shutdown_redis_error", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
  log.info("shutdown_complete", { reason });
}

export function installSignalHandlers(): void {
  const handler = (sig: string) => {
    gracefulShutdown(sig).then(
      () => {
        process.exit(0);
      },
      (err) => {
        log.error("shutdown_fatal", {
          message: err instanceof Error ? err.message : String(err),
        });
        process.exit(1);
      }
    );
  };

  process.on("SIGINT", () => handler("SIGINT"));
  process.on("SIGTERM", () => handler("SIGTERM"));

  process.on("uncaughtException", (err: Error) => {
    log.error("uncaught_exception", { message: err.message });
    process.exit(1);
  });

  process.on(
    "unhandledRejection",
    (reason: {} | null | undefined, _p: Promise<any>) => {
      const msg =
        reason instanceof Error ? reason.message : JSON.stringify(reason);
      log.error("unhandled_rejection", { message: msg });
    }
  );
}
