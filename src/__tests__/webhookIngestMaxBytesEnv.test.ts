/**
 * WEBHOOK_INGEST_MAX_BYTES caps JSON body size for POST /v1/events.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("WEBHOOK_INGEST_MAX_BYTES configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to two hundred fifty six kilobytes", () => {
    delete process.env.WEBHOOK_INGEST_MAX_BYTES;
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(262144);
  });

  it("accepts the four kilobyte floor", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "4096";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(4096);
  });

  it("accepts one megabyte ceiling", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "1048576";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(1048576);
  });

  it("rejects below four kilobytes", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "4095";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/WEBHOOK_INGEST_MAX_BYTES/);
  });

  it("rejects above one megabyte", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "1048577";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/WEBHOOK_INGEST_MAX_BYTES/);
  });

  it("rejects non-numeric strings", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "wide";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("rejects negative values", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "-1024";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("is stable across cache resets", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "65536";
    process.env.NODE_ENV = "test";
    const a = loadConfig().webhookIngestMaxBytes;
    resetConfigCacheForTests();
    process.env.WEBHOOK_INGEST_MAX_BYTES = "65536";
    process.env.NODE_ENV = "test";
    const b = loadConfig().webhookIngestMaxBytes;
    expect(a).toBe(b);
    expect(a).toBe(65536);
  });

  it("accepts sixty four kilobytes for lean payloads", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "65536";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(65536);
  });

  it("accepts five hundred twelve kilobytes for bulk events", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "524288";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(524288);
  });

  it("accepts ninety six kilobytes", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "98304";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(98304);
  });

  it("accepts one hundred twenty eight kilobytes", () => {
    process.env.WEBHOOK_INGEST_MAX_BYTES = "131072";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookIngestMaxBytes).toBe(131072);
  });
});
