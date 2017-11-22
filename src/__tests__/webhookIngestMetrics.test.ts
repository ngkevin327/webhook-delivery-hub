/**
 * Metrics for accepted webhook ingest (POST /v1/events).
 */

import {
  describeIngestCounters,
  formatPrometheusText,
  getCounter,
  recordWebhookEventAccepted,
  resetAllForTests,
  snapshot,
} from "../metrics/counters";

describe("webhook_events_accepted counter", () => {
  beforeEach(() => {
    resetAllForTests();
  });

  it("starts at zero", () => {
    expect(getCounter("webhook_events_accepted")).toBe(0);
  });

  it("increments via recordWebhookEventAccepted", () => {
    recordWebhookEventAccepted();
    expect(getCounter("webhook_events_accepted")).toBe(1);
    recordWebhookEventAccepted();
    expect(getCounter("webhook_events_accepted")).toBe(2);
  });

  it("appears in prometheus text export", () => {
    recordWebhookEventAccepted();
    const text = formatPrometheusText();
    expect(text).toContain("webhook_events_accepted");
    expect(text).toContain("webhook_events_accepted 1");
  });

  it("is included in snapshot map", () => {
    recordWebhookEventAccepted();
    const snap = snapshot();
    expect(snap.webhook_events_accepted).toBe(1);
  });

  it("resets with other counters", () => {
    recordWebhookEventAccepted();
    resetAllForTests();
    expect(getCounter("webhook_events_accepted")).toBe(0);
  });

  it("does not affect delivery outcome counters", () => {
    recordWebhookEventAccepted();
    expect(getCounter("deliveries_attempted")).toBe(0);
    expect(getCounter("deliveries_succeeded")).toBe(0);
  });

  it("describeIngestCounters shows placeholder when empty", () => {
    expect(describeIngestCounters()).toContain("no events");
  });

  it("describeIngestCounters includes count after accepts", () => {
    recordWebhookEventAccepted();
    recordWebhookEventAccepted();
    const line = describeIngestCounters();
    expect(line).toContain("accepted_events=2");
  });
});

describe("prometheus export ordering for ingest", () => {
  beforeEach(() => {
    resetAllForTests();
  });

  it("lists webhook_events_accepted after rate limit counters", () => {
    recordWebhookEventAccepted();
    const text = formatPrometheusText();
    const idxRate = text.indexOf("rate_limit_rejections");
    const idxIngest = text.indexOf("webhook_events_accepted");
    expect(idxRate).toBeGreaterThan(-1);
    expect(idxIngest).toBeGreaterThan(idxRate);
  });

  it("exports TYPE line before value line for ingest counter", () => {
    recordWebhookEventAccepted();
    const text = formatPrometheusText();
    const lines = text.split("\n").filter((l) => l.length > 0);
    const typeIdx = lines.findIndex((l) =>
      l.includes("TYPE webhook_events_accepted")
    );
    const valIdx = lines.findIndex((l) => l.startsWith("webhook_events_accepted "));
    expect(typeIdx).toBeGreaterThan(-1);
    expect(valIdx).toBeGreaterThan(-1);
    expect(typeIdx).toBeLessThan(valIdx);
  });
});
