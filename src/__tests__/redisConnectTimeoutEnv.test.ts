/**
 * REDIS_CONNECT_TIMEOUT_MS controls the ioredis TCP connect timeout.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("REDIS_CONNECT_TIMEOUT_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to eight seconds", () => {
    delete process.env.REDIS_CONNECT_TIMEOUT_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(8000);
  });

  it("accepts one second floor", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "1000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(1000);
  });

  it("accepts two minutes ceiling", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(120000);
  });

  it("rejects below one second", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "999";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/REDIS_CONNECT_TIMEOUT_MS/);
  });

  it("rejects above two minutes", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "120001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/REDIS_CONNECT_TIMEOUT_MS/);
  });

  it("rejects invalid strings", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "slow";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts five seconds for LAN clusters", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(5000);
  });

  it("accepts thirty seconds for flaky networks", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "30000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(30000);
  });

  it("is stable across cache resets", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "15000";
    process.env.NODE_ENV = "test";
    const a = loadConfig().redisConnectTimeoutMs;
    resetConfigCacheForTests();
    process.env.REDIS_CONNECT_TIMEOUT_MS = "15000";
    process.env.NODE_ENV = "test";
    const b = loadConfig().redisConnectTimeoutMs;
    expect(a).toBe(b);
    expect(a).toBe(15000);
  });

  it("accepts sixty seconds", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "60000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(60000);
  });

  it("accepts three seconds", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "3000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(3000);
  });

  it("accepts forty five seconds", () => {
    process.env.REDIS_CONNECT_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().redisConnectTimeoutMs).toBe(45000);
  });
});
