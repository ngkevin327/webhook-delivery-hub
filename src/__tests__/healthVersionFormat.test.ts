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
