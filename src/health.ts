/**
 * Readiness checks for orchestrators (Docker/K8s) and local debugging.
 */

import { healthCheckSns } from "./aws/sns";
import { configuredQueueUrl, approximateQueueDepth } from "./aws/sqs";
import { pingRedis } from "./redis/client";
import { query } from "./db/pool";

export interface HealthReport {
  ok: boolean;
  checks: {
    redis: boolean;
    postgres: boolean;
    sns: boolean;
    sqsDepth: number | null;
  };
}

export async function collectHealth(): Promise<HealthReport> {
  const redis = await pingRedis();
  let postgres = false;
  try {
    await query("SELECT 1");
    postgres = true;
  } catch {
    postgres = false;
  }
  const sns = await healthCheckSns();
  let sqsDepth: number | null = null;
  const q = configuredQueueUrl();
  if (q) {
    sqsDepth = await approximateQueueDepth(q);
  } else {
    sqsDepth = null;
  }

  const ok = redis && postgres && sns;
  return {
    ok,
    checks: {
      redis,
      postgres,
      sns,
      sqsDepth,
    },
  };
}

export function formatHealthReport(r: HealthReport): string {
  const lines = [
    `status=${r.ok ? "ok" : "degraded"}`,
    `redis=${r.checks.redis}`,
    `postgres=${r.checks.postgres}`,
    `sns=${r.checks.sns}`,
    `sqs_depth=${r.checks.sqsDepth === null ? "n/a" : String(r.checks.sqsDepth)}`,
  ];
  return lines.join("\n");
}
