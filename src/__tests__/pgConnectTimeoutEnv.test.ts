/**
 * PG_CONNECT_TIMEOUT_MS maps to pg Pool connectionTimeoutMillis.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("PG_CONNECT_TIMEOUT_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to ten seconds", () => {
    delete process.env.PG_CONNECT_TIMEOUT_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(10000);
  });

  it("accepts one second minimum", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "1000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(1000);
  });

  it("accepts two minutes", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(120000);
  });

  it("rejects below one second", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "500";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_CONNECT_TIMEOUT_MS/);
  });

  it("rejects above two minutes", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "120001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_CONNECT_TIMEOUT_MS/);
  });

  it("rejects garbage input", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "wait";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts twenty seconds for remote RDS", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "20000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(20000);
  });

  it("accepts five seconds for local docker", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(5000);
  });

  it("is stable across cache resets", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const a = loadConfig().pgConnectionTimeoutMs;
    resetConfigCacheForTests();
    process.env.PG_CONNECT_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const b = loadConfig().pgConnectionTimeoutMs;
    expect(a).toBe(b);
    expect(a).toBe(45000);
  });

  it("accepts ninety seconds for saturated subnets", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "90000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(90000);
  });

  it("accepts fifteen seconds", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "15000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(15000);
  });

  it("accepts thirty seconds", () => {
    process.env.PG_CONNECT_TIMEOUT_MS = "30000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().pgConnectionTimeoutMs).toBe(30000);
  });
});
