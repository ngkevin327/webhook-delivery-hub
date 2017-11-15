/**
 * PG_POOL_IDLE_TIMEOUT_MS maps to pg Pool idleTimeoutMillis.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("PG_POOL_IDLE_TIMEOUT_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to thirty seconds", () => {
    delete process.env.PG_POOL_IDLE_TIMEOUT_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(30000);
  });

  it("accepts five second floor", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(5000);
  });

  it("accepts ten minutes ceiling", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "600000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(600000);
  });

  it("rejects below five seconds", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "4999";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_POOL_IDLE_TIMEOUT_MS/);
  });

  it("rejects above ten minutes", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "600001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_POOL_IDLE_TIMEOUT_MS/);
  });

  it("rejects invalid strings", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "idle";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts sixty seconds for steady traffic", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "60000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(60000);
  });

  it("accepts two minutes for bursty batch jobs", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(120000);
  });

  it("is stable across cache resets", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const a = loadConfig().pgPoolIdleTimeoutMs;
    resetConfigCacheForTests();
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const b = loadConfig().pgPoolIdleTimeoutMs;
    expect(a).toBe(b);
    expect(a).toBe(45000);
  });

  it("accepts ninety seconds", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "90000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(90000);
  });

  it("accepts five minutes", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "300000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(300000);
  });

  it("accepts fifteen seconds", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "15000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(15000);
  });

  it("accepts eight minutes", () => {
    process.env.PG_POOL_IDLE_TIMEOUT_MS = "480000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgPoolIdleTimeoutMs).toBe(480000);
  });
});
