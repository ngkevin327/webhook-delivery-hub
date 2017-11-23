import {
  resetAllForTests,
  getCounter,
  inc,
  describeRateLimitCounters,
  exportCountersSubset,
} from "../metrics/counters";
import {
  rateLimitRejectionRatio,
  describeSlidingWindowMetrics,
} from "../rateLimit/slidingWindow";

describe("rate limit metrics", () => {
  beforeEach(() => {
    resetAllForTests();
  });

  it("starts at zero ratio", () => {
    expect(rateLimitRejectionRatio()).toBe(0);
  });

  it("exposes counters after manual inc", () => {
    inc("rate_limit_checks", 4);
    inc("rate_limit_rejections", 1);
    expect(getCounter("rate_limit_checks")).toBe(4);
    expect(rateLimitRejectionRatio()).toBe(0.25);
  });

  it("describeRateLimitCounters formats ratio", () => {
    inc("rate_limit_checks", 10);
    inc("rate_limit_rejections", 2);
    const line = describeRateLimitCounters();
    expect(line).toContain("checks=10");
    expect(line).toContain("rejections=2");
  });

  it("exportCountersSubset picks keys", () => {
    inc("rate_limit_checks", 1);
    const sub = exportCountersSubset(["rate_limit_checks"]);
    expect(sub.rate_limit_checks).toBe(1);
  });

  it("describeSlidingWindowMetrics includes labels", () => {
    inc("rate_limit_checks", 5);
    inc("rate_limit_rejections", 1);
    const s = describeSlidingWindowMetrics();
    expect(s).toContain("sliding_window");
    expect(s).toContain("rejection_ratio=");
    expect(s).toContain("checks=5");
  });
});
