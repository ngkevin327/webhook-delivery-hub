/**
 * WEBHOOK_CLOCK_SKEW_SEC bounds signature timestamp acceptance for HMAC verify.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("WEBHOOK_CLOCK_SKEW_SEC configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to five minutes", () => {
    delete process.env.WEBHOOK_CLOCK_SKEW_SEC;
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(300);
  });

  it("accepts the minimum of sixty seconds", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "60";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(60);
  });

  it("accepts one hour", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "3600";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(3600);
  });

  it("rejects values under one minute", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "59";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/WEBHOOK_CLOCK_SKEW_SEC/);
  });

  it("rejects values over one hour", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "3601";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/WEBHOOK_CLOCK_SKEW_SEC/);
  });

  it("rejects negative skew", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "-120";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("rejects non-numeric skew", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "five";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts ten minutes for loose staging clocks", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "600";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(600);
  });

  it("accepts fifteen minutes", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "900";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(900);
  });

  it("is stable across cache resets", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "180";
    process.env.NODE_ENV = "test";
    const a = loadConfig().webhookClockSkewSec;
    resetConfigCacheForTests();
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "180";
    process.env.NODE_ENV = "test";
    const b = loadConfig().webhookClockSkewSec;
    expect(a).toBe(b);
    expect(a).toBe(180);
  });

  it("accepts two hundred forty seconds", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "240";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(240);
  });

  it("accepts twelve minutes", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "720";
    process.env.NODE_ENV = "test";
    expect(loadConfig().webhookClockSkewSec).toBe(720);
  });
});
