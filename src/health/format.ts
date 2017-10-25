import type { HealthReport } from "./types";

export function formatHealthReport(r: HealthReport): string {
  const versionLine =
    r.serviceVersion === null
      ? "version=unknown"
      : `version=${r.serviceVersion}`;
  const lines = [
    `status=${r.ok ? "ok" : "degraded"}`,
    `aws_sidecar=${r.awsSidecarOk ? "ok" : "degraded"}`,
    versionLine,
    `uptime_sec=${r.processUptimeSec}`,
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
  const ver =
    r.serviceVersion === null ? "-" : r.serviceVersion.replace(/\s+/g, "_");
  return `health[${bits.join("")}] v=${ver} ok=${r.ok}`;
}
