/**
 * Health text formatting when SERVICE_VERSION is surfaced on the report.
 */

import { formatHealthReport, shortHealthLine } from "../health/format";
import type { HealthReport } from "../health/types";

function baseReport(over: Partial<HealthReport> = {}): HealthReport {
  return {
    ok: true,
    awsSidecarOk: true,
    serviceVersion: null,
    processUptimeSec: 0,
    checks: {
      redis: true,
      postgres: true,
      sns: true,
      sqsDepth: null,
    },
    ...over,
  };
}

describe("formatHealthReport service version line", () => {
  it("emits version=unknown when unset", () => {
    const text = formatHealthReport(baseReport({ serviceVersion: null }));
    expect(text).toContain("version=unknown");
  });

  it("includes explicit version string", () => {
    const text = formatHealthReport(
      baseReport({ serviceVersion: "0.1.3+gabcdef" })
    );
    expect(text).toContain("version=0.1.3+gabcdef");
  });

  it("places version after aws_sidecar and before redis", () => {
    const text = formatHealthReport(
      baseReport({ serviceVersion: "v2", ok: false, awsSidecarOk: false })
    );
    const lines = text.split("\n");
    const iAws = lines.findIndex((l) => l.startsWith("aws_sidecar="));
    const iVer = lines.findIndex((l) => l.startsWith("version="));
    const iRedis = lines.findIndex((l) => l.startsWith("redis="));
    expect(iAws).toBeLessThan(iVer);
    expect(iVer).toBeLessThan(iRedis);
  });
});

describe("shortHealthLine version token", () => {
  it("uses dash when version absent", () => {
    const line = shortHealthLine(baseReport({ serviceVersion: null }));
    expect(line).toContain("v=-");
  });

  it("embeds compact version without spaces", () => {
    const line = shortHealthLine(
      baseReport({ serviceVersion: "build 42" })
    );
    expect(line).toContain("v=build_42");
  });

  it("preserves ok flag at end", () => {
    const line = shortHealthLine(baseReport({ ok: false }));
    expect(line.endsWith("ok=false")).toBe(true);
  });
});

describe("degraded health with version", () => {
  it("still prints version when redis down", () => {
    const text = formatHealthReport(
      baseReport({
        ok: false,
        serviceVersion: "prod-20171122",
        checks: {
          redis: false,
          postgres: true,
          sns: true,
          sqsDepth: 3,
        },
      })
    );
    expect(text).toContain("status=degraded");
    expect(text).toContain("version=prod-20171122");
    expect(text).toContain("redis=false");
    expect(text).toContain("sqs_depth=3");
  });
});

describe("shortHealthLine bracket layout", () => {
  it("includes three probe letters in order", () => {
    const line = shortHealthLine(
      baseReport({
        checks: {
          redis: false,
          postgres: false,
          sns: false,
          sqsDepth: null,
        },
      })
    );
    expect(line).toMatch(/health\[rps\]/);
  });
});

describe("formatHealthReport process uptime", () => {
  it("includes uptime_sec line after version", () => {
    const text = formatHealthReport(
      baseReport({ processUptimeSec: 3600, serviceVersion: "v1" })
    );
    expect(text).toContain("uptime_sec=3600");
    const lines = text.split("\n");
    const iVer = lines.findIndex((l) => l.startsWith("version="));
    const iUp = lines.findIndex((l) => l.startsWith("uptime_sec="));
    expect(iVer).toBeGreaterThan(-1);
    expect(iUp).toBeGreaterThan(-1);
    expect(iVer).toBeLessThan(iUp);
  });

  it("prints zero uptime for brand new processes", () => {
    const text = formatHealthReport(baseReport({ processUptimeSec: 0 }));
    expect(text).toContain("uptime_sec=0");
  });

  it("keeps uptime visible when dependencies fail", () => {
    const text = formatHealthReport(
      baseReport({
        ok: false,
        processUptimeSec: 999,
        checks: {
          redis: false,
          postgres: false,
          sns: true,
          sqsDepth: 0,
        },
      })
    );
    expect(text).toContain("uptime_sec=999");
    expect(text).toContain("status=degraded");
  });

  it("allows large uptime values", () => {
    const text = formatHealthReport(
      baseReport({ processUptimeSec: 8640000 })
    );
    expect(text).toContain("uptime_sec=8640000");
  });

  it("orders uptime before redis line", () => {
    const text = formatHealthReport(baseReport({ processUptimeSec: 12 }));
    const lines = text.split("\n");
    const iUp = lines.findIndex((l) => l.startsWith("uptime_sec="));
    const iRedis = lines.findIndex((l) => l.startsWith("redis="));
    expect(iUp).toBeLessThan(iRedis);
  });

  it("does not emit fractional seconds in text", () => {
    const text = formatHealthReport(baseReport({ processUptimeSec: 42 }));
    expect(text).toContain("uptime_sec=42");
    expect(text).not.toContain("uptime_sec=42.");
  });

  it("surfaces uptime alongside unknown version", () => {
    const text = formatHealthReport(
      baseReport({ serviceVersion: null, processUptimeSec: 7 })
    );
    expect(text).toContain("version=unknown");
    expect(text).toContain("uptime_sec=7");
  });

  it("lists all expected keys in stable order", () => {
    const text = formatHealthReport(
      baseReport({
        ok: true,
        awsSidecarOk: true,
        serviceVersion: "x",
        processUptimeSec: 3,
        checks: {
          redis: true,
          postgres: true,
          sns: false,
          sqsDepth: 9,
        },
      })
    );
    expect(text.split("\n")).toEqual([
      "status=ok",
      "aws_sidecar=ok",
      "version=x",
      "uptime_sec=3",
      "redis=true",
      "postgres=true",
      "sns=false",
      "sqs_depth=9",
    ]);
  });

  it("handles maximum realistic uptime for long running workers", () => {
    const text = formatHealthReport(
      baseReport({ processUptimeSec: 2147483647 })
    );
    expect(text).toContain("uptime_sec=2147483647");
  });
});
