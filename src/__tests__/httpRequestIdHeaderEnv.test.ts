/**
 * HTTP_REQUEST_ID_HEADER names the inbound/outbound correlation header.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("HTTP_REQUEST_ID_HEADER configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to x-request-id", () => {
    delete process.env.HTTP_REQUEST_ID_HEADER;
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-request-id");
  });

  it("accepts x-correlation-id", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-correlation-id";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-correlation-id");
  });

  it("normalizes mixed case to lowercase", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "X-Trace-Token";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-trace-token");
  });

  it("trims surrounding whitespace", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "  x-amzn-trace-id  ";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-amzn-trace-id");
  });

  it("accepts three character minimum", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "abc";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("abc");
  });

  it("rejects two character names", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "ab";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_REQUEST_ID_HEADER/);
  });

  it("rejects empty after trim", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "   ";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_REQUEST_ID_HEADER/);
  });

  it("rejects characters outside token grammar", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x_request_id";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_REQUEST_ID_HEADER/);
  });

  it("rejects leading hyphen", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "-bad";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_REQUEST_ID_HEADER/);
  });

  it("accepts sixty four character max", () => {
    const long = "x-" + "a".repeat(62);
    process.env.HTTP_REQUEST_ID_HEADER = long;
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader.length).toBe(64);
  });

  it("rejects sixty five characters", () => {
    const long = "x-" + "a".repeat(63);
    process.env.HTTP_REQUEST_ID_HEADER = long;
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/HTTP_REQUEST_ID_HEADER/);
  });

  it("is stable across cache resets", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-otel-trace";
    process.env.NODE_ENV = "test";
    const a = loadConfig().httpRequestIdHeader;
    resetConfigCacheForTests();
    process.env.HTTP_REQUEST_ID_HEADER = "x-otel-trace";
    process.env.NODE_ENV = "test";
    const b = loadConfig().httpRequestIdHeader;
    expect(a).toBe(b);
  });

  it("accepts x-forwarded-request-id", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-forwarded-request-id";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-forwarded-request-id");
  });

  it("accepts digits in the token", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-rid-2";
    process.env.NODE_ENV = "test";
    expect(loadConfig().httpRequestIdHeader).toBe("x-rid-2");
  });
});
