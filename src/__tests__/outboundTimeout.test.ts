/**
 * Outbound HTTP timeout clamping for webhook delivery sockets.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";
import { clampOutboundTimeoutMs } from "../http/outboundTimeout";

describe("clampOutboundTimeoutMs", () => {
  it("returns min when requested is zero", () => {
    expect(clampOutboundTimeoutMs(0, 1000, 10000)).toBe(1000);
  });

  it("returns min when requested is negative", () => {
    expect(clampOutboundTimeoutMs(-5, 500, 5000)).toBe(500);
  });

  it("returns min for NaN", () => {
    expect(clampOutboundTimeoutMs(Number.NaN, 200, 800)).toBe(200);
  });

  it("returns min for positive infinity", () => {
    expect(clampOutboundTimeoutMs(Number.POSITIVE_INFINITY, 300, 900)).toBe(
      300
    );
  });

  it("passes through values inside the band", () => {
    expect(clampOutboundTimeoutMs(5000, 1000, 20000)).toBe(5000);
  });

  it("floors fractional milliseconds", () => {
    expect(clampOutboundTimeoutMs(5000.9, 1000, 20000)).toBe(5000);
  });

  it("raises sub-minimum values to the floor", () => {
    expect(clampOutboundTimeoutMs(400, 1000, 5000)).toBe(1000);
  });

  it("caps values above max", () => {
    expect(clampOutboundTimeoutMs(999999, 1000, 8000)).toBe(8000);
  });

  it("handles equal min and max", () => {
    expect(clampOutboundTimeoutMs(5000, 3000, 3000)).toBe(3000);
  });

  it("uses max when min exceeds requested but max is higher", () => {
    expect(clampOutboundTimeoutMs(1500, 2000, 9000)).toBe(2000);
  });
});

describe("HTTP_OUTBOUND_*_TIMEOUT_MS configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults min to one second and max to two minutes", () => {
    delete process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS;
    delete process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS;
    process.env.NODE_ENV = "test";
    const c = loadConfig();
    expect(c.httpOutboundMinTimeoutMs).toBe(1000);
    expect(c.httpOutboundMaxTimeoutMs).toBe(120000);
  });

  it("accepts a five second minimum", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "5000";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpOutboundMinTimeoutMs).toBe(5000);
  });

  it("rejects minimum below two hundred fifty ms", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "249";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_OUTBOUND_MIN_TIMEOUT_MS/);
  });

  it("rejects minimum above sixty seconds", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "60001";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "120000";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_OUTBOUND_MIN_TIMEOUT_MS/);
  });

  it("rejects max below configured min", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "5000";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "4000";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_OUTBOUND_MAX_TIMEOUT_MS/);
  });

  it("rejects max above five minutes", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "1000";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "300001";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_OUTBOUND_MAX_TIMEOUT_MS/);
  });

  it("accepts a ninety second ceiling", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "2000";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "90000";
    process.env.NODE_ENV = "test";
    const c = loadConfig();
    expect(c.httpOutboundMaxTimeoutMs).toBe(90000);
    expect(c.httpOutboundMinTimeoutMs).toBe(2000);
  });

  it("allows tightening both bounds for integration tests", () => {
    process.env.HTTP_OUTBOUND_MIN_TIMEOUT_MS = "500";
    process.env.HTTP_OUTBOUND_MAX_TIMEOUT_MS = "5000";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpOutboundMaxTimeoutMs).toBe(5000);
  });
});
