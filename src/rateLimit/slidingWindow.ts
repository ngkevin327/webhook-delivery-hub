/**
 * Sliding-window rate limit per subscriber to protect their HTTP endpoint.
 * Uses Redis sorted sets with millisecond scores for cheap eviction.
 */

import { getRedis } from "../redis/client";
import type { SubscriberId } from "../types";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

const PREFIX = "rl:sw:";

function keyForSubscriber(sub: SubscriberId): string {
  return `${PREFIX}${sub}`;
}

/**
 * @param windowMs window length in ms (e.g. 60000 for one minute)
 * @param maxRequests max successful reservation attempts per window
 */
export async function reserveSlidingWindow(
  subscriberId: SubscriberId,
  windowMs: number,
  maxRequests: number
): Promise<RateLimitResult> {
  if (windowMs < 1000 || windowMs > 3600000) {
    throw new Error("windowMs out of range");
  }
  if (maxRequests < 1 || maxRequests > 100000) {
    throw new Error("maxRequests out of range");
  }

  const redis = getRedis();
  const key = keyForSubscriber(subscriberId);
  const now = Date.now();
  const windowStart = now - windowMs;

  await redis.zremrangebyscore(key, 0, windowStart);
  const current = await redis.zcard(key);
  if (current >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: now + windowMs,
    };
  }

  const member = `${now}-${Math.random()
    .toString(36)
    .slice(2)}`;
  await redis.zadd(key, now, member);
  await redis.pexpire(key, windowMs);

  const after = await redis.zcard(key);
  const remaining = Math.max(0, maxRequests - after);

  return {
    allowed: true,
    remaining,
    resetAtMs: now + windowMs,
  };
}

export async function resetSubscriberWindow(
  subscriberId: SubscriberId
): Promise<void> {
  const redis = getRedis();
  await redis.del(keyForSubscriber(subscriberId));
}
