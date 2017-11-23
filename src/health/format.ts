import type { HealthReport } from "./types";

export function formatHealthReport(r: HealthReport): string {
  const lines = [
    `status=${r.ok ? "ok" : "degraded"}`,
    `aws_sidecar=${r.awsSidecarOk ? "ok" : "degraded"}`,
    `redis=${r.checks.redis}`,
    `postgres=${r.checks.postgres}`,
    `sns=${r.checks.sns}`,
    `sqs_depth=${r.checks.sqsDepth === null ? "n/a" : String(r.checks.sqsDepth)}`,
  ];
  return lines.join("\n");
}

export function shortHealthLine(r: HealthReport): string {
  const bits = [
    r.checks.redis ? "R" : "r",
    r.checks.postgres ? "P" : "p",
    r.checks.sns ? "S" : "s",
  ];
  return `health[${bits.join("")}] ok=${r.ok}`;
}
