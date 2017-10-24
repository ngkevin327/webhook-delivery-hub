import { computeDelayMs, nextAttemptAt, describeBackoffPlan } from "../delivery/backoff";

describe("computeDelayMs", () => {
  it("increases with attempt index", () => {
    const a = computeDelayMs({
      baseMs: 1000,
      factor: 2,
      maxMs: 100000,
      jitterRatio: 0,
      attempt: 0,
    });
    const b = computeDelayMs({
      baseMs: 1000,
      factor: 2,
      maxMs: 100000,
      jitterRatio: 0,
      attempt: 3,
    });
    expect(b).toBeGreaterThan(a);
  });

  it("respects ceiling", () => {
    const d = computeDelayMs({
      baseMs: 1000,
      factor: 10,
      maxMs: 5000,
      jitterRatio: 0,
      attempt: 10,
    });
    expect(d).toBeLessThanOrEqual(5000);
  });

  it("applies jitter without going below base when jitter small", () => {
    const samples: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      samples.push(
        computeDelayMs({
          baseMs: 2000,
          factor: 2,
          maxMs: 60000,
          jitterRatio: 0.1,
          attempt: 2,
        })
      );
    }
    const min = Math.min(...samples);
    const max = Math.max(...samples);
    expect(min).toBeGreaterThanOrEqual(1500);
    expect(max - min).toBeGreaterThan(0);
  });

  it("throws on negative attempt", () => {
    expect(() =>
      computeDelayMs({
        baseMs: 1000,
        factor: 2,
        maxMs: 10000,
        jitterRatio: 0,
        attempt: -1,
      })
    ).toThrow();
  });
});

describe("nextAttemptAt", () => {
  it("returns future date", () => {
    const before = Date.now();
    const t = nextAttemptAt(1);
    expect(t.getTime()).toBeGreaterThanOrEqual(before);
  });
});

describe("describeBackoffPlan", () => {
  it("lists attempts", () => {
    const text = describeBackoffPlan(4);
    expect(text).toContain("attempt 1");
    expect(text).toContain("attempt 4");
  });
});
