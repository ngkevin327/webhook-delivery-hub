import {
  attachRequestIdHeader,
  createRequestId,
  getOrCreateRequestId,
  safePathForLog,
  summarizeIncoming,
} from "../http/requestId";
import { loadConfig, resetConfigCacheForTests } from "../config";
import * as http from "http";

describe("requestId", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("creates hex ids", () => {
    const a = createRequestId();
    const b = createRequestId();
    expect(a.length).toBeGreaterThan(8);
    expect(a).not.toBe(b);
  });

  it("safePathForLog strips query", () => {
    expect(safePathForLog("http://x/foo?secret=1")).toBe("/foo");
  });

  it("summarizeIncoming builds method path", () => {
    const req = new http.IncomingMessage(null as any);
    req.method = "POST";
    req.url = "/v1/events";
    expect(summarizeIncoming(req)).toContain("POST");
    expect(summarizeIncoming(req)).toContain("/v1/events");
  });

  it("safePathForLog handles malformed input", () => {
    const p = safePathForLog("not-a-url");
    expect(p.length).toBeGreaterThan(0);
  });

  it("reads inbound id from configured header", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-correlation-id";
    process.env.NODE_ENV = "test";
    loadConfig();
    const req = new http.IncomingMessage(null as any);
    req.headers = { "x-correlation-id": "upstream-abc" };
    expect(getOrCreateRequestId(req)).toBe("upstream-abc");
  });

  it("echoes attachRequestIdHeader on configured name", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-trace-token";
    process.env.NODE_ENV = "test";
    loadConfig();
    const res = new http.ServerResponse(reqStub());
    attachRequestIdHeader(res, "tid-1");
    expect(res.getHeader("x-trace-token")).toBe("tid-1");
  });

  it("generates id when custom header missing", () => {
    process.env.HTTP_REQUEST_ID_HEADER = "x-rid";
    process.env.NODE_ENV = "test";
    loadConfig();
    const req = new http.IncomingMessage(null as any);
    req.headers = {};
    const id = getOrCreateRequestId(req);
    expect(id.length).toBeGreaterThan(8);
  });
});

function reqStub(): any {
  return { method: "GET", url: "/" };
}
