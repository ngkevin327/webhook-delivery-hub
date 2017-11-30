/**
 * PG_POOL_MAX caps the shared PostgreSQL driver's connection pool size.
 *
 * Bounds stay conservative so a typo cannot allocate hundreds of idle sockets
 * against a small RDS instance while still allowing headroom for bursty admin
 * queries during incidents.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("PG_POOL_MAX configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to twenty concurrent connections", () => {
    delete process.env.PG_POOL_MAX;
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(20);
  });

  it("accepts the minimum of one", () => {
    process.env.PG_POOL_MAX = "1";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(1);
  });

  it("accepts fifty for mid-sized deployments", () => {
    process.env.PG_POOL_MAX = "50";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(50);
  });

  it("accepts the upper bound of one hundred", () => {
    process.env.PG_POOL_MAX = "100";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(100);
  });

  it("rejects zero as unusable for a pool", () => {
    process.env.PG_POOL_MAX = "0";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_POOL_MAX/);
  });

  it("rejects values above one hundred", () => {
    process.env.PG_POOL_MAX = "101";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/PG_POOL_MAX/);
  });

  it("rejects negative values", () => {
    process.env.PG_POOL_MAX = "-3";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("surfaces invalid strings", () => {
    process.env.PG_POOL_MAX = "twenty";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("is stable across repeated loads with the same env", () => {
    process.env.PG_POOL_MAX = "32";
    process.env.NODE_ENV = "test";
    const a = loadConfig().databasePoolMax;
    resetConfigCacheForTests();
    process.env.PG_POOL_MAX = "32";
    process.env.NODE_ENV = "test";
    const b = loadConfig().databasePoolMax;
    expect(a).toBe(b);
    expect(a).toBe(32);
  });

  it("allows small pools for docker-compose laptops", () => {
    process.env.PG_POOL_MAX = "4";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(4);
  });

  it("allows twelve for staging stacks", () => {
    process.env.PG_POOL_MAX = "12";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(12);
  });

  it("allows eighty-eight under the cap", () => {
    process.env.PG_POOL_MAX = "88";
    process.env.NODE_ENV = "test";
    expect(loadConfig().databasePoolMax).toBe(88);
  });
});
