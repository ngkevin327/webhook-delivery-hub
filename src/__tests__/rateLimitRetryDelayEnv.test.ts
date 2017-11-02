/**
 * RATE_LIMIT_RETRY_DELAY_MS controls backoff when sliding-window rejects a send.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("RATE_LIMIT_RETRY_DELAY_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to two seconds", () => {
    delete process.env.RATE_LIMIT_RETRY_DELAY_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(2000);
  });

  it("accepts five hundred ms floor", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "500";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(500);
  });

  it("accepts two minutes ceiling", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(120000);
  });

  it("rejects below five hundred", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "499";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/RATE_LIMIT_RETRY_DELAY_MS/);
  });

  it("rejects above two minutes", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "120001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/RATE_LIMIT_RETRY_DELAY_MS/);
  });

  it("rejects invalid strings", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "soon";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts five seconds for noisy tenants", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(5000);
  });

  it("accepts thirty seconds for aggressive smoothing", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "30000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(30000);
  });

  it("is stable across cache resets", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "7500";
    process.env.NODE_ENV = "test";
    const a = loadConfig().rateLimitRetryDelayMs;
    resetConfigCacheForTests();
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "7500";
    process.env.NODE_ENV = "test";
    const b = loadConfig().rateLimitRetryDelayMs;
    expect(a).toBe(b);
    expect(a).toBe(7500);
  });

  it("accepts one second", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "1000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(1000);
  });

  it("accepts fifteen seconds", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "15000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(15000);
  });

  it("accepts sixty seconds", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "60000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(60000);
  });

  it("accepts ninety seconds", () => {
    process.env.RATE_LIMIT_RETRY_DELAY_MS = "90000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().rateLimitRetryDelayMs).toBe(90000);
  });
});
