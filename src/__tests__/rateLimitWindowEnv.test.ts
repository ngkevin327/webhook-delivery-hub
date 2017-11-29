/**
 * RATE_LIMIT_WINDOW_MS for the delivery pipeline sliding window.
 *
 * The worker shares the same bounds as `reserveSlidingWindow` (5s minimum,
 * 1 hour maximum) so misconfiguration fails fast at process boot.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("RATE_LIMIT_WINDOW_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to one minute", () => {
    delete process.env.RATE_LIMIT_WINDOW_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitWindowMs).toBe(60_000);
  });

  it("accepts five seconds", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitWindowMs).toBe(5000);
  });

  it("rejects values under five seconds", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "4999";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/RATE_LIMIT_WINDOW_MS/);
  });

  it("rejects values over one hour", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "3600001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/RATE_LIMIT_WINDOW_MS/);
  });

  it("accepts one hour exactly", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "3600000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitWindowMs).toBe(3_600_000);
  });

  it("is stable across repeated loads with same env", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "120000";
    process.env.NODE_ENV = "test";
    const a = loadConfig().rateLimitWindowMs;
    resetConfigCacheForTests();
    process.env.RATE_LIMIT_WINDOW_MS = "120000";
    process.env.NODE_ENV = "test";
    const b = loadConfig().rateLimitWindowMs;
    expect(a).toBe(b);
    expect(a).toBe(120000);
  });

  it("surfaces invalid strings as range errors", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "not-a-number";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("rejects negative window", () => {
    process.env.RATE_LIMIT_WINDOW_MS = "-100";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts fifteen minutes", () => {
    process.env.RATE_LIMIT_WINDOW_MS = String(15 * 60 * 1000);
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitWindowMs).toBe(900000);
  });

  it("accepts thirty minutes", () => {
    process.env.RATE_LIMIT_WINDOW_MS = String(30 * 60 * 1000);
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitWindowMs).toBe(1_800_000);
  });
});
