import {
  allowRequest,
  recordFailure,
  recordSuccess,
  resetBreakerForTests,
  breakerSnapshot,
} from "../http/circuitBreaker";

/** Covers breaker state machine used by guarded outbound HTTP. */
describe("circuitBreaker", () => {
  const url = "https://hooks.example.com/path";

  beforeEach(() => {
    resetBreakerForTests();
  });

  it("starts closed", () => {
    expect(allowRequest(url)).toBe(true);
  });

  it("opens after repeated failures", () => {
    const opts = { failureThreshold: 3, openSeconds: 60, halfOpenProbe: 1 };
    recordFailure(url, opts);
    recordFailure(url, opts);
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
  });

  it("allows half-open probe after window", () => {
    jest.useFakeTimers();
    const opts = { failureThreshold: 1, openSeconds: 1, halfOpenProbe: 1 };
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
    jest.advanceTimersByTime(1500);
    expect(allowRequest(url, opts)).toBe(true);
    jest.useRealTimers();
  });

  it("closes from half-open on success", () => {
    const opts = { failureThreshold: 1, openSeconds: 0, halfOpenProbe: 1 };
    recordFailure(url, opts);
    allowRequest(url, opts);
    recordSuccess(url);
    expect(allowRequest(url, opts)).toBe(true);
  });

  it("reopens from half-open on failure", () => {
    const opts = { failureThreshold: 1, openSeconds: 60, halfOpenProbe: 1 };
    recordFailure(url, opts);
    allowRequest(url, opts);
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(false);
  });

  it("snapshot lists hosts", () => {
    recordFailure(url);
    const snap = breakerSnapshot();
    expect(Object.keys(snap).length).toBeGreaterThan(0);
  });

  it("groups by host not full path", () => {
    const a = "https://hooks.example.com/a";
    const b = "https://hooks.example.com/b";
    recordFailure(a);
    recordFailure(b);
    const snap = breakerSnapshot();
    const keys = Object.keys(snap);
    expect(keys.length).toBe(1);
  });

  it("resets cleanly", () => {
    recordFailure(url);
    resetBreakerForTests();
    expect(Object.keys(breakerSnapshot()).length).toBe(0);
  });

  it("clears failure streak after success in closed state", () => {
    const opts = { failureThreshold: 10, openSeconds: 60, halfOpenProbe: 1 };
    recordFailure(url, opts);
    recordFailure(url, opts);
    recordSuccess(url);
    recordFailure(url, opts);
    expect(allowRequest(url, opts)).toBe(true);
  });

  it("handles malformed urls without throwing allowRequest", () => {
    expect(() => allowRequest("not-a-url")).not.toThrow();
  });

  it("tracks independent hosts separately", () => {
    const u1 = "https://a.example.com/h";
    const u2 = "https://b.example.com/h";
    const opts = { failureThreshold: 2, openSeconds: 60, halfOpenProbe: 1 };
    recordFailure(u1, opts);
    recordFailure(u1, opts);
    recordFailure(u2, opts);
    expect(allowRequest(u1, opts)).toBe(false);
    expect(allowRequest(u2, opts)).toBe(true);
  });
});
