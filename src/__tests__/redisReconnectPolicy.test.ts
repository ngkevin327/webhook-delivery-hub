/**
 * Pure reconnect backoff used by the shared Redis client.
 */

import { redisReconnectDelayMs } from "../redis/client";

describe("redisReconnectDelayMs", () => {
  it("returns zero for the first scheduler tick", () => {
    expect(redisReconnectDelayMs(0)).toBe(0);
  });

  it("increases exponentially then caps", () => {
    const a1 = redisReconnectDelayMs(1);
    const a2 = redisReconnectDelayMs(2);
    const a3 = redisReconnectDelayMs(3);
    expect(a1).not.toBeNull();
    expect(a2).not.toBeNull();
    expect(a3).not.toBeNull();
    if (a1 !== null && a2 !== null && a3 !== null) {
      expect(a2).toBeGreaterThanOrEqual(a1);
      expect(a3).toBeGreaterThanOrEqual(a2);
    }
  });

  it("never exceeds five seconds before giving up range", () => {
    for (let t = 1; t <= 32; t += 1) {
      const d = redisReconnectDelayMs(t);
      expect(d).not.toBeNull();
      if (d !== null) {
        expect(d).toBeLessThanOrEqual(5000);
      }
    }
  });

  it("returns null after many attempts", () => {
    expect(redisReconnectDelayMs(33)).toBeNull();
    expect(redisReconnectDelayMs(100)).toBeNull();
  });

  it("is deterministic for representative attempts", () => {
    expect(redisReconnectDelayMs(1)).toBe(75);
    expect(redisReconnectDelayMs(2)).toBe(150);
    expect(redisReconnectDelayMs(3)).toBe(300);
  });

  it("flattens growth for very large attempt indices below the cap", () => {
    const d17 = redisReconnectDelayMs(17);
    const d18 = redisReconnectDelayMs(18);
    expect(d17).toBe(5000);
    expect(d18).toBe(5000);
  });

  it("matches a small table of early attempts", () => {
    const table: Array<[number, number]> = [
      [1, 75],
      [2, 150],
      [3, 300],
      [4, 600],
      [5, 1200],
      [6, 2400],
      [7, 4800],
      [8, 5000],
    ];
    table.forEach(([attempt, expected]) => {
      expect(redisReconnectDelayMs(attempt)).toBe(expected);
    });
  });
});
