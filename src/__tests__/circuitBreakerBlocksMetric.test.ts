/**
 * circuit_breaker_blocks counts short-circuited sends while the breaker is open.
 */

import {
  formatPrometheusText,
  getCounter,
  resetAllForTests,
  snapshot,
} from "../metrics/counters";
import { sendWebhookGuarded } from "../http/guardedClient";
import {
  allowRequest,
  recordFailure,
  resetBreakerForTests,
} from "../http/circuitBreaker";

describe("circuit_breaker_blocks counter", () => {
  const url = "https://circuit-metric.example/webhook";

  beforeEach(() => {
    resetAllForTests();
    resetBreakerForTests();
  });

  it("starts at zero", () => {
    expect(getCounter("circuit_breaker_blocks")).toBe(0);
  });

  it("increments when guarded client refuses a hot host", async () => {
    const opts = { failureThreshold: 1, openSeconds: 60, halfOpenProbe: 1 };
    recordFailure(url, opts);
    expect(allowRequest(url)).toBe(false);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    expect(getCounter("circuit_breaker_blocks")).toBe(1);
  });

  it("appears in prometheus export after a block", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    const text = formatPrometheusText();
    expect(text).toContain("circuit_breaker_blocks");
    expect(text).toContain("circuit_breaker_blocks 1");
  });

  it("is included in snapshot map", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    expect(snapshot().circuit_breaker_blocks).toBe(1);
  });

  it("accumulates across multiple blocked calls", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    expect(getCounter("circuit_breaker_blocks")).toBe(2);
  });

  it("does not increment delivery_attempted", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    expect(getCounter("deliveries_attempted")).toBe(0);
  });

  it("resets with other counters", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    resetAllForTests();
    expect(getCounter("circuit_breaker_blocks")).toBe(0);
  });

  it("exports TYPE line before value line", async () => {
    const opts = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, opts);
    await sendWebhookGuarded({
      url,
      method: "POST",
      headers: {},
      body: "{}",
      timeoutMs: 5000,
    });
    const lines = formatPrometheusText().split("\n").filter((l) => l.length > 0);
    const typeIdx = lines.findIndex((l) =>
      l.includes("TYPE circuit_breaker_blocks")
    );
    const valIdx = lines.findIndex((l) => l.startsWith("circuit_breaker_blocks "));
    expect(typeIdx).toBeGreaterThan(-1);
    expect(valIdx).toBeGreaterThan(-1);
    expect(typeIdx).toBeLessThan(valIdx);
  });
});
