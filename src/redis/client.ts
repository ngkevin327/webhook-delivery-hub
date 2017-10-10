/**
 * Shared Redis connection factory for rate limiting and coordination.
 */

import Redis from "ioredis";
import { getConfig } from "../config";
import { log } from "../logging";

let shared: any = null;

/**
 * Computes delay before the next TCP reconnect attempt (ioredis `retryStrategy`).
 * Returns null after many failures so operators notice sustained outages.
 */
export function redisReconnectDelayMs(times: number): number | null {
  if (times < 1) {
    return 0;
  }
  if (times > 32) {
    return null;
  }
  const baseMs = 75;
  const capMs = 5000;
  const exp = Math.min(times - 1, 16);
  const ms = Math.min(baseMs * Math.pow(2, exp), capMs);
  return Math.floor(ms);
}

export function getRedis(): any {
  if (shared === null) {
    const cfg = getConfig();
    const url = cfg.redisUrl;
    shared = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
      connectTimeout: cfg.redisConnectTimeoutMs,
      retryStrategy: (times: number) => {
        const delay = redisReconnectDelayMs(times);
        if (delay === null) {
          log.error("redis_giving_up_reconnect", { attempts: times });
          return null;
        }
        if (times > 1) {
          log.warn("redis_reconnect_scheduled", { attempt: times, delayMs: delay });
        }
        return delay;
      },
    });
    shared.on("error", (err: Error) => {
      log.error("redis_error", { message: err.message });
    });
    shared.on("connect", () => {
      log.info("redis_connected", {});
    });
    shared.on("reconnecting", (delay: number) => {
      log.info("redis_reconnecting", { delayMs: delay });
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
