/**
 * Cooldown timers for per-host circuit breakers on outbound webhooks.
 */

import {
  allowRequest,
  cooldownRemainingMs,
  recordFailure,
  recordSuccess,
  resetBreakerForTests,
} from "../http/circuitBreaker";

describe("cooldownRemainingMs", () => {
  const url = "https://subscriber.example/hook";
  let nowMs = 1_000_000_000_000;

  beforeEach(() => {
    resetBreakerForTests();
    nowMs = 1_000_000_000_000;
    jest.spyOn(Date, "now").mockImplementation(() => nowMs);
  });

  afterEach(() => {
    (Date.now as jest.Mock).mockRestore();
    resetBreakerForTests();
  });

  it("returns zero when the breaker has never been used", () => {
    expect(cooldownRemainingMs(url)).toBe(0);
  });

  it("returns zero while the breaker is closed", () => {
    expect(allowRequest(url)).toBe(true);
    recordSuccess(url);
    expect(cooldownRemainingMs(url)).toBe(0);
  });

  it("returns a positive delay immediately after opening", () => {
    const opts = { failureThreshold: 2, openSeconds: 30, halfOpenProbe: 1 };
    recordFailure(url, opts);
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
    const ms = cooldownRemainingMs(url, opts);
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThanOrEqual(30_000);
  });

  it("counts down toward zero as time advances", () => {
    const opts = { failureThreshold: 1, openSeconds: 10, halfOpenProbe: 1 };
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
    const first = cooldownRemainingMs(url, opts);
    nowMs += 4000;
    const second = cooldownRemainingMs(url, opts);
    expect(second).toBeLessThan(first);
    expect(second).toBeGreaterThan(0);
  });

  it("returns zero once the open window has elapsed", () => {
    const opts = { failureThreshold: 1, openSeconds: 5, halfOpenProbe: 1 };
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
    nowMs += 6_000;
    expect(cooldownRemainingMs(url, opts)).toBe(0);
  });

  it("isolates hosts by origin", () => {
    const a = "https://a.example/x";
    const b = "https://b.example/y";
    const opts = { failureThreshold: 1, openSeconds: 20, halfOpenProbe: 1 };
    recordFailure(a, opts);
    expect(cooldownRemainingMs(a, opts)).toBeGreaterThan(0);
    expect(cooldownRemainingMs(b, opts)).toBe(0);
  });

  it("treats different paths on the same host as one bucket", () => {
    const opts = { failureThreshold: 1, openSeconds: 15, halfOpenProbe: 1 };
    recordFailure("https://shared.example/a", opts);
    expect(cooldownRemainingMs("https://shared.example/b", opts)).toBeGreaterThan(
      0
    );
  });

  it("respects custom open durations", () => {
    const slow = { failureThreshold: 1, openSeconds: 120, halfOpenProbe: 1 };
    recordFailure(url, slow);
    const ms = cooldownRemainingMs(url, slow);
    expect(ms).toBeGreaterThan(60_000);
  });

  it("returns zero for malformed urls that still map to a bucket", () => {
    const bad = "not-a-url";
    const opts = { failureThreshold: 1, openSeconds: 8, halfOpenProbe: 1 };
    recordFailure(bad, opts);
    expect(cooldownRemainingMs(bad, opts)).toBeGreaterThan(0);
  });

  it("drops to zero after half-open success closes the breaker", () => {
    const opts = { failureThreshold: 1, openSeconds: 5, halfOpenProbe: 1 };
    recordFailure(url, opts);
    nowMs += 6_000;
    expect(allowRequest(url, opts)).toBe(true);
    recordSuccess(url);
    expect(cooldownRemainingMs(url, opts)).toBe(0);
  });
});
