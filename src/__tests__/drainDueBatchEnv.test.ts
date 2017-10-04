/**
 * DRAIN_DUE_BATCH_LIMIT bounds how many due deliveries a drain tick loads.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("DRAIN_DUE_BATCH_LIMIT configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to MAX_CONCURRENT_DELIVERIES when unset", () => {
    delete process.env.DRAIN_DUE_BATCH_LIMIT;
    delete process.env.MAX_CONCURRENT_DELIVERIES;
    process.env.NODE_ENV = "test";
    const cfg = loadConfig();
    expect(cfg.drainDueBatchLimit).toBe(cfg.maxConcurrentDeliveries);
    expect(cfg.drainDueBatchLimit).toBe(20);
  });

  it("accepts one when concurrency is twenty", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "20";
    process.env.DRAIN_DUE_BATCH_LIMIT = "1";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(1);
  });

  it("accepts the full concurrency ceiling", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "50";
    process.env.DRAIN_DUE_BATCH_LIMIT = "50";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(50);
  });

  it("rejects zero", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "20";
    process.env.DRAIN_DUE_BATCH_LIMIT = "0";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/DRAIN_DUE_BATCH_LIMIT/);
  });

  it("rejects above max concurrent deliveries", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "10";
    process.env.DRAIN_DUE_BATCH_LIMIT = "11";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/DRAIN_DUE_BATCH_LIMIT/);
  });

  it("rejects invalid integers", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "20";
    process.env.DRAIN_DUE_BATCH_LIMIT = "few";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("allows small batches under high concurrency", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "100";
    process.env.DRAIN_DUE_BATCH_LIMIT = "5";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(5);
  });

  it("is stable across cache resets", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "30";
    process.env.DRAIN_DUE_BATCH_LIMIT = "12";
    process.env.NODE_ENV = "test";
    const a = loadConfig().drainDueBatchLimit;
    resetConfigCacheForTests();
    process.env.MAX_CONCURRENT_DELIVERIES = "30";
    process.env.DRAIN_DUE_BATCH_LIMIT = "12";
    process.env.NODE_ENV = "test";
    const b = loadConfig().drainDueBatchLimit;
    expect(a).toBe(b);
    expect(a).toBe(12);
  });

  it("accepts eight for gradual drain under load", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "40";
    process.env.DRAIN_DUE_BATCH_LIMIT = "8";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(8);
  });

  it("accepts fifteen", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "25";
    process.env.DRAIN_DUE_BATCH_LIMIT = "15";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(15);
  });

  it("accepts three for tiny hosts", () => {
    process.env.MAX_CONCURRENT_DELIVERIES = "10";
    process.env.DRAIN_DUE_BATCH_LIMIT = "3";
    process.env.NODE_ENV = "test";
    expect(loadConfig().drainDueBatchLimit).toBe(3);
  });
});
