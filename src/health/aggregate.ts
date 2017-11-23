/**
 * Composes individual dependency probes into a single readiness view.
 */

import { healthCheckSns } from "../aws/sns";
import { approximateQueueDepth, configuredQueueUrl } from "../aws/sqs";
import { pingRedis } from "../redis/client";
import { query } from "../db/pool";
import { getConfig } from "../config";
import type { HealthReport } from "./types";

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

  return {
    ok,
    awsSidecarOk,
    checks: {
      redis,
      postgres,
      sns,
      sqsDepth,
    },
  };
}
