/**
 * Composes individual dependency probes into a single readiness view.
 */

import { healthCheckSns } from "../aws/sns";
import { approximateQueueDepth, configuredQueueUrl } from "../aws/sqs";
import { pingRedis } from "../redis/client";
import { query } from "../db/pool";
import { getConfig } from "../config";
import type { HealthReport } from "./types";

/**
 * Reads SERVICE_VERSION for health output. Ignores empty or oversized values
 * so a mis-set deploy env cannot spam multi-line /health responses.
 */
function readServiceVersion(): string | null {
  const raw = process.env.SERVICE_VERSION;
  if (raw === undefined || raw === "") {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 120) {
    return null;
  }
  return trimmed;
}

export async function probeRedis(): Promise<boolean> {
  return pingRedis();
}

export async function probePostgres(): Promise<boolean> {
  try {
    await query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export async function probeSnsOptional(): Promise<boolean> {
  const cfg = getConfig();
  if (!cfg.snsTopicArn) {
    return true;
  }
  return healthCheckSns();
}

export async function probeSqsDepth(): Promise<number | null> {
  const q = configuredQueueUrl();
  if (!q) {
    return null;
  }
  return approximateQueueDepth(q);
}

/**
 * Core readiness: Redis + Postgres must pass for `ok`.
 * AWS checks are advisory and do not fail `ok` when misconfigured offline.
 */
export async function buildHealthReport(): Promise<HealthReport> {
  const redis = await probeRedis();
  const postgres = await probePostgres();
  const sns = await probeSnsOptional();
  const sqsDepth = await probeSqsDepth();

  const ok = redis && postgres;
  const awsSidecarOk = sns;
  const serviceVersion = readServiceVersion();

  return {
    ok,
    awsSidecarOk,
    serviceVersion,
    processUptimeSec: Math.floor(process.uptime()),
    checks: {
      redis,
      postgres,
      sns,
      sqsDepth,
    },
  };
}
