/**
 * Exponential backoff with jitter for retry scheduling.
 */

import { getConfig } from "../config";

export interface BackoffOptions {
  baseMs: number;
  factor: number;
  maxMs: number;
  jitterRatio: number;
  attempt: number;
}

const DEFAULT_BASE_MS = 2000;
const DEFAULT_FACTOR = 2;
const DEFAULT_MAX_MS = 900000;
const DEFAULT_JITTER = 0.2;

export function computeDelayMs(opts: BackoffOptions): number {
  if (opts.attempt < 0) {
    throw new Error("attempt must be non-negative");
  }
  const base = opts.baseMs > 0 ? opts.baseMs : DEFAULT_BASE_MS;
  const factor = opts.factor > 1 ? opts.factor : DEFAULT_FACTOR;
  const max = opts.maxMs > 0 ? opts.maxMs : DEFAULT_MAX_MS;
  const jitter =
    opts.jitterRatio >= 0 && opts.jitterRatio <= 1
      ? opts.jitterRatio
      : DEFAULT_JITTER;

  const raw = Math.min(
    max,
    base * Math.pow(factor, Math.max(0, opts.attempt))
  );
  const spread = raw * jitter;
  const delta = (Math.random() * 2 - 1) * spread;
  const out = Math.round(raw + delta);
  return Math.min(max, Math.max(base, out));
}

export function nextAttemptAt(
  attempt: number,
  overrides?: Partial<BackoffOptions>
): Date {
  const o = overrides || {};
  const delay = computeDelayMs({
    baseMs: o.baseMs !== undefined ? o.baseMs : DEFAULT_BASE_MS,
    factor: o.factor !== undefined ? o.factor : DEFAULT_FACTOR,
    maxMs: o.maxMs !== undefined ? o.maxMs : DEFAULT_MAX_MS,
    jitterRatio: o.jitterRatio !== undefined ? o.jitterRatio : DEFAULT_JITTER,
    attempt,
  });
  return new Date(Date.now() + delay);
}

/**
 * Uses BACKOFF_* environment values from {@link getConfig}.
 */
export function nextAttemptAtFromConfig(attempt: number): Date {
  const c = getConfig();
  return nextAttemptAt(attempt, {
    baseMs: c.backoffBaseMs,
    factor: c.backoffFactor,
    maxMs: c.backoffMaxMs,
    jitterRatio: c.backoffJitterRatio,
  });
}

export interface BackoffConfigSnapshot {
  baseMs: number;
  factor: number;
  maxMs: number;
  jitterRatio: number;
}

export function snapshotBackoffFromConfig(): BackoffConfigSnapshot {
  const c = getConfig();
  return {
    baseMs: c.backoffBaseMs,
    factor: c.backoffFactor,
    maxMs: c.backoffMaxMs,
    jitterRatio: c.backoffJitterRatio,
  };
}

export function formatBackoffSummary(s: BackoffConfigSnapshot): string {
  return [
    `base=${s.baseMs}ms`,
    `factor=${s.factor}`,
    `max=${s.maxMs}ms`,
    `jitter=${Math.round(s.jitterRatio * 100)}pct`,
  ].join(" ");
}

export function describeBackoffPlan(maxAttempts: number): string {
  const lines: string[] = [];
  for (let i = 0; i < maxAttempts; i += 1) {
    const ms = computeDelayMs({
      baseMs: DEFAULT_BASE_MS,
      factor: DEFAULT_FACTOR,
      maxMs: DEFAULT_MAX_MS,
      jitterRatio: 0,
      attempt: i,
    });
    lines.push(`attempt ${i + 1}: ~${ms}ms (no jitter)`);
  }
  return lines.join("\n");
}
