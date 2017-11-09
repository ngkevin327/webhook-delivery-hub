/**
 * OUTBOUND_RESPONSE_BODY_MAX_BYTES caps stored outbound HTTP response snippets.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("OUTBOUND_RESPONSE_BODY_MAX_BYTES configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to four kilobytes", () => {
    delete process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES;
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(4096);
  });

  it("accepts two hundred fifty six byte floor", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "256";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(256);
  });

  it("accepts sixty four kilobyte ceiling", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "65536";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(65536);
  });

  it("rejects below two hundred fifty six", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "255";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/OUTBOUND_RESPONSE_BODY_MAX_BYTES/);
  });

  it("rejects above sixty four kilobytes", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "65537";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/OUTBOUND_RESPONSE_BODY_MAX_BYTES/);
  });

  it("rejects invalid strings", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "big";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts eight kilobytes for verbose error pages", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "8192";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(8192);
  });

  it("accepts sixteen kilobytes", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "16384";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(16384);
  });

  it("is stable across cache resets", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "2048";
    process.env.NODE_ENV = "test";
    const a = loadConfig().outboundResponseBodyMaxBytes;
    resetConfigCacheForTests();
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "2048";
    process.env.NODE_ENV = "test";
    const b = loadConfig().outboundResponseBodyMaxBytes;
    expect(a).toBe(b);
    expect(a).toBe(2048);
  });

  it("accepts five hundred twelve bytes for minimal logs", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "512";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(512);
  });

  it("accepts thirty two kilobytes", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "32768";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(32768);
  });

  it("accepts one kilobyte", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "1024";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(1024);
  });

  it("accepts forty eight kilobytes", () => {
    process.env.OUTBOUND_RESPONSE_BODY_MAX_BYTES = "49152";
    process.env.NODE_ENV = "test";
    expect(loadConfig().outboundResponseBodyMaxBytes).toBe(49152);
  });
});
