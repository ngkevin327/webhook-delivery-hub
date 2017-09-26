/**
 * SQS_VISIBILITY_TIMEOUT_SEC for receiveMessage long-poll workers.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("SQS_VISIBILITY_TIMEOUT_SEC configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to thirty seconds", () => {
    delete process.env.SQS_VISIBILITY_TIMEOUT_SEC;
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(30);
  });

  it("accepts zero for fire-and-forget style queues", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "0";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(0);
  });

  it("accepts five minutes", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "300";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(300);
  });

  it("accepts the twelve hour AWS maximum", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "43200";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(43200);
  });

  it("rejects values above twelve hours", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "43201";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/SQS_VISIBILITY_TIMEOUT_SEC/);
  });

  it("rejects negative timeouts", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "-5";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("rejects invalid strings", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "fast";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("is stable across cache resets", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "120";
    process.env.NODE_ENV = "test";
    const a = loadConfig().sqsVisibilityTimeoutSec;
    resetConfigCacheForTests();
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "120";
    process.env.NODE_ENV = "test";
    const b = loadConfig().sqsVisibilityTimeoutSec;
    expect(a).toBe(b);
    expect(a).toBe(120);
  });

  it("accepts ninety seconds for slow handlers", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "90";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(90);
  });

  it("accepts fifteen minutes", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "900";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(900);
  });

  it("accepts forty five seconds", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "45";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(45);
  });

  it("accepts one hour for poison-message investigation", () => {
    process.env.SQS_VISIBILITY_TIMEOUT_SEC = "3600";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsVisibilityTimeoutSec).toBe(3600);
  });
});
