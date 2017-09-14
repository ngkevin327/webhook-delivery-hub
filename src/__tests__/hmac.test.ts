import { resetConfigCacheForTests, loadConfig } from "../config";
import {
  signPayload,
  verifySignature,
  extractSignatureFromHeaders,
} from "../security/hmac";

describe("hmac signing", () => {
  beforeEach(() => {
    process.env.NODE_ENV = "test";
    process.env.WEBHOOK_SIGNING_SECRET = "unit-test-secret";
    resetConfigCacheForTests();
    loadConfig();
  });

  afterEach(() => {
    delete process.env.WEBHOOK_SIGNING_SECRET;
    delete process.env.WEBHOOK_CLOCK_SKEW_SEC;
    resetConfigCacheForTests();
  });

  it("round-trips verify", () => {
    const body = '{"hello":"world"}';
    const ts = Math.floor(Date.now() / 1000);
    const signed = signPayload(body, ts);
    const ok = verifySignature({
      rawBody: body,
      signatureHeader: signed.signatureHeader,
      timestampHeader: String(ts),
      nowSec: ts,
    });
    expect(ok).toBe(true);
  });

  it("rejects stale timestamp", () => {
    const body = "{}";
    const ts = 1000;
    const signed = signPayload(body, ts);
    const ok = verifySignature({
      rawBody: body,
      signatureHeader: signed.signatureHeader,
      timestampHeader: String(ts),
      nowSec: ts + 999999,
    });
    expect(ok).toBe(false);
  });

  it("allows skew within configured WEBHOOK_CLOCK_SKEW_SEC", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "120";
    resetConfigCacheForTests();
    loadConfig();
    const body = '{"a":1}';
    const ts = 10_000;
    const signed = signPayload(body, ts);
    const ok = verifySignature({
      rawBody: body,
      signatureHeader: signed.signatureHeader,
      timestampHeader: String(ts),
      nowSec: ts + 100,
    });
    expect(ok).toBe(true);
  });

  it("rejects when outside configured skew window", () => {
    process.env.WEBHOOK_CLOCK_SKEW_SEC = "60";
    resetConfigCacheForTests();
    loadConfig();
    const body = '{"a":1}';
    const ts = 50_000;
    const signed = signPayload(body, ts);
    const ok = verifySignature({
      rawBody: body,
      signatureHeader: signed.signatureHeader,
      timestampHeader: String(ts),
      nowSec: ts + 200,
    });
    expect(ok).toBe(false);
  });

  it("extracts headers case-insensitively", () => {
    const h = extractSignatureFromHeaders({
      "X-Webhook-Signature": "sha256=abc",
      "x-webhook-timestamp": "123",
    });
    expect(h.signature).toBeDefined();
    expect(h.timestamp).toBe("123");
  });

  it("rejects malformed signature prefix", () => {
    const ok = verifySignature({
      rawBody: "{}",
      signatureHeader: "md5=nope",
      timestampHeader: String(Math.floor(Date.now() / 1000)),
    });
    expect(ok).toBe(false);
  });
});
