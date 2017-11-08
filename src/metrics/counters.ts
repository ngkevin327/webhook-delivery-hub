/**
 * Lightweight in-process counters for delivery outcomes (no external agent).
 */

export type CounterName =
  | "deliveries_attempted"
  | "deliveries_succeeded"
  | "deliveries_retry_scheduled"
  | "deliveries_dead_lettered"
  | "deliveries_rate_limited"
  | "http_errors"
  | "rate_limit_checks"
  | "rate_limit_rejections"
  | "webhook_events_accepted"
  | "webhook_events_rejected_oversize"
  | "circuit_breaker_blocks";

const values: Record<CounterName, number> = {
  deliveries_attempted: 0,
  deliveries_succeeded: 0,
  deliveries_retry_scheduled: 0,
  deliveries_dead_lettered: 0,
  deliveries_rate_limited: 0,
  http_errors: 0,
  rate_limit_checks: 0,
  rate_limit_rejections: 0,
  webhook_events_accepted: 0,
  webhook_events_rejected_oversize: 0,
  circuit_breaker_blocks: 0,
};

export function inc(name: CounterName, delta: number = 1): void {
  if (delta <= 0) {
    return;
  }
  values[name] += delta;
}

export function getCounter(name: CounterName): number {
  return values[name];
}

export function snapshot(): Record<CounterName, number> {
  return { ...values };
}

export function formatPrometheusText(): string {
  const lines: string[] = [];
  const names: CounterName[] = [
    "deliveries_attempted",
    "deliveries_succeeded",
    "deliveries_retry_scheduled",
    "deliveries_dead_lettered",
    "deliveries_rate_limited",
    "http_errors",
    "rate_limit_checks",
    "rate_limit_rejections",
    "webhook_events_accepted",
    "webhook_events_rejected_oversize",
    "circuit_breaker_blocks",
  ];
  names.forEach((n) => {
    lines.push(`# TYPE ${n} counter`);
    lines.push(`${n} ${values[n]}`);
  });
  return lines.join("\n") + "\n";
}

export function resetAllForTests(): void {
  (Object.keys(values) as CounterName[]).forEach((k) => {
    values[k] = 0;
  });
}

/**
 * Maps terminal delivery status to counter increments for observability.
 */
export function observeDeliveryStatus(
  status: string,
  rateLimited: boolean
): void {
  inc("deliveries_attempted", 1);
  if (rateLimited) {
    inc("deliveries_rate_limited", 1);
    return;
  }
  if (status === "succeeded") {
    inc("deliveries_succeeded", 1);
  } else if (status === "failed_retryable") {
    inc("deliveries_retry_scheduled", 1);
  } else if (status === "dead_lettered") {
    inc("deliveries_dead_lettered", 1);
  }
}

export function snapshotJson(): string {
  return JSON.stringify(snapshot(), null, 2);
}

/**
 * Returns a coarse ratio of successes to attempts for dashboards.
 */
export function successRatio(): number {
  const a = values.deliveries_attempted;
  if (a === 0) {
    return 0;
  }
  return values.deliveries_succeeded / a;
}

export function describeCountersHuman(): string {
  const snap = snapshot();
  const parts = Object.keys(snap).map((k) => {
    const key = k as CounterName;
    return `${key}=${snap[key]}`;
  });
  return parts.join(", ");
}

export function describeRateLimitCounters(): string {
  const c = getCounter("rate_limit_checks");
  const r = getCounter("rate_limit_rejections");
  if (c === 0) {
    return "rate_limit: no checks yet";
  }
  const ratio = r / c;
  return `rate_limit: checks=${c} rejections=${r} ratio=${ratio.toFixed(4)}`;
}

export function exportCountersSubset(
  keys: CounterName[]
): Record<string, number> {
  const out: Record<string, number> = {};
  keys.forEach((k) => {
    out[k] = values[k];
  });
  return out;
}

/** Called when POST /v1/events persisted a new delivery row. */
export function recordWebhookEventAccepted(): void {
  inc("webhook_events_accepted", 1);
}

/** POST /v1/events body exceeded configured maxBytes (HTTP 413). */
export function recordWebhookPayloadRejected(): void {
  inc("webhook_events_rejected_oversize", 1);
}

/**
 * Human-readable line for logs when correlating ingress volume with queue depth.
 */
export function describeIngestCounters(): string {
  const accepted = getCounter("webhook_events_accepted");
  const rejected = getCounter("webhook_events_rejected_oversize");
  if (accepted === 0 && rejected === 0) {
    return "ingest: no events accepted yet";
  }
  return `ingest: accepted_events=${accepted} rejected_oversize=${rejected}`;
}

