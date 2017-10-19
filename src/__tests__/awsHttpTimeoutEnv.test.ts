/**
 * AWS_HTTP_TIMEOUT_MS feeds aws-sdk httpOptions.timeout for SNS and SQS clients.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("AWS_HTTP_TIMEOUT_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to two minutes", () => {
    delete process.env.AWS_HTTP_TIMEOUT_MS;
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(120000);
  });

  it("accepts one second floor", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "1000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(1000);
  });

  it("accepts five minutes ceiling", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "300000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(300000);
  });

  it("rejects below one second", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "500";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/AWS_HTTP_TIMEOUT_MS/);
  });

  it("rejects above five minutes", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "300001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/AWS_HTTP_TIMEOUT_MS/);
  });

  it("rejects invalid strings", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "slow";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts thirty seconds for fast regions", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "30000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(30000);
  });

  it("accepts ninety seconds for cross-region calls", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "90000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(90000);
  });

  it("is stable across cache resets", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const a = loadConfig().awsHttpTimeoutMs;
    resetConfigCacheForTests();
    process.env.AWS_HTTP_TIMEOUT_MS = "45000";
    process.env.NODE_ENV = "test";
    const b = loadConfig().awsHttpTimeoutMs;
    expect(a).toBe(b);
    expect(a).toBe(45000);
  });

  it("accepts sixty seconds", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "60000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(60000);
  });

  it("accepts one hundred twenty seconds explicit", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(120000);
  });

  it("accepts two hundred forty seconds", () => {
    process.env.AWS_HTTP_TIMEOUT_MS = "240000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().awsHttpTimeoutMs).toBe(240000);
  });
});
