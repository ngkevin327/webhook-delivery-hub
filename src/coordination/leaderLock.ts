/**
 * Best-effort single-leader lock in Redis for cron-style workers.
 */

import { getRedis } from "../redis/client";
import { log } from "../logging";

const PREFIX = "coord:leader:";

export function lockKey(namespace: string): string {
  if (!namespace || namespace.length > 64) {
    throw new Error("invalid lock namespace");
  }
  return `${PREFIX}${namespace}`;
}

export async function tryAcquireLeader(
  namespace: string,
  holderId: string,
  ttlSec: number
): Promise<boolean> {
  if (ttlSec < 5 || ttlSec > 3600) {
    throw new Error("ttlSec out of range");
  }
  const key = lockKey(namespace);
  const redis = getRedis();
  const res = await redis.set(key, holderId, "EX", ttlSec, "NX");
  const ok = res === "OK";
  if (ok) {
    log.info("leader_acquired", { namespace, holderId });
  } else {
    log.debug("leader_busy", { namespace });
  }
  return ok;
}

export async function releaseLeader(
  namespace: string,
  holderId: string
): Promise<void> {
  const key = lockKey(namespace);
  const redis = getRedis();
  const lua = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;
  await redis.eval(lua, 1, key, holderId);
}

export async function isLeaderHeld(namespace: string): Promise<boolean> {
  const key = lockKey(namespace);
  const redis = getRedis();
  const n = await redis.exists(key);
  return Number(n) === 1;
}

export async function extendLeader(
  namespace: string,
  holderId: string,
  ttlSec: number
): Promise<boolean> {
  const key = lockKey(namespace);
  const redis = getRedis();
  const lua = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("expire", KEYS[1], ARGV[2])
    else
      return 0
    end
  `;
  const res = await redis.eval(lua, 1, key, holderId, String(ttlSec));
  return Number(res) === 1;
}
