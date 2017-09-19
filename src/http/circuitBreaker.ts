/**
 * Per-host circuit breaker to pause calls while a subscriber is down.
 */

import { URL } from "url";

export type BreakerState = "closed" | "open" | "half_open";

export interface BreakerOptions {
  failureThreshold: number;
  openSeconds: number;
  halfOpenProbe: number;
}

interface HostBucket {
  state: BreakerState;
  failures: number;
  successes: number;
  openedAt: number | null;
  lastFailureAt: number | null;
}

const DEFAULTS: BreakerOptions = {
  failureThreshold: 5,
  openSeconds: 30,
  halfOpenProbe: 1,
};

const buckets = new Map<string, HostBucket>();

function hostKey(url: string): string {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}`;
  } catch {
    return url;
  }
}

function getBucket(key: string): HostBucket {
  let b = buckets.get(key);
  if (!b) {
    b = {
      state: "closed",
      failures: 0,
      successes: 0,
      openedAt: null,
      lastFailureAt: null,
    };
    buckets.set(key, b);
  }
  return b;
}

export function allowRequest(url: string, opts: BreakerOptions = DEFAULTS): boolean {
  const key = hostKey(url);
  const b = getBucket(key);
  const now = Date.now();
  if (b.state === "open") {
    const opened = b.openedAt || now;
    if (now - opened > opts.openSeconds * 1000) {
      b.state = "half_open";
      b.successes = 0;
      return true;
    }
    return false;
  }
  if (b.state === "half_open") {
    return b.successes < opts.halfOpenProbe;
  }
  return true;
}

export function recordSuccess(url: string): void {
  const key = hostKey(url);
  const b = getBucket(key);
  if (b.state === "half_open") {
    b.state = "closed";
    b.failures = 0;
    b.successes = 0;
    b.openedAt = null;
    return;
  }
  b.failures = 0;
}

export function recordFailure(
  url: string,
  opts: BreakerOptions = DEFAULTS
): void {
  const key = hostKey(url);
  const b = getBucket(key);
  const now = Date.now();
  b.failures += 1;
  b.lastFailureAt = now;
  if (b.state === "half_open") {
    b.state = "open";
    b.openedAt = now;
    return;
  }
  if (b.failures >= opts.failureThreshold) {
    b.state = "open";
    b.openedAt = now;
  }
}

/**
 * Milliseconds until an open breaker allows the next half-open probe, or zero
 * when not cooling down from an open state.
 */
export function cooldownRemainingMs(
  url: string,
  opts: BreakerOptions = DEFAULTS
): number {
  const key = hostKey(url);
  const b = buckets.get(key);
  if (!b || b.state !== "open") {
    return 0;
  }
  const now = Date.now();
  const opened = b.openedAt || now;
  const reopenAt = opened + opts.openSeconds * 1000;
  return Math.max(0, reopenAt - now);
}

export function resetBreakerForTests(): void {
  buckets.clear();
}

export function breakerSnapshot(): Record<
  string,
  { state: BreakerState; failures: number }
> {
  const out: Record<string, { state: BreakerState; failures: number }> = {};
  buckets.forEach((v, k) => {
    out[k] = { state: v.state, failures: v.failures };
  });
  return out;
}
