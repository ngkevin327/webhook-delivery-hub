/**
 * Shared Redis connection factory for rate limiting and coordination.
 */

import Redis from "ioredis";
import { getConfig } from "../config";
import { log } from "../logging";

let shared: Redis | null = null;

export function getRedis(): Redis {
  if (shared === null) {
    const url = getConfig().redisUrl;
    shared = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
    });
    shared.on("error", (err: Error) => {
      log.error("redis_error", { message: err.message });
    });
    shared.on("connect", () => {
      log.info("redis_connected", {});
    });
  }
  return shared;
}

export async function pingRedis(): Promise<boolean> {
  try {
    const r = getRedis();
    const pong = await r.ping();
    return pong === "PONG";
  } catch {
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (shared !== null) {
    await shared.quit();
    shared = null;
  }
}
