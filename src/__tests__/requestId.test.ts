import {
  createRequestId,
  safePathForLog,
  summarizeIncoming,
} from "../http/requestId";
import * as http from "http";

describe("requestId", () => {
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
});
