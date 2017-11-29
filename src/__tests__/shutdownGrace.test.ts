/**
 * SHUTDOWN_GRACE_MS parsing for graceful drain before closing pools.
 * Values are clamped so a typo cannot stall shutdown for hours.
 */

import { readShutdownGraceMs } from "../shutdown/handler";

describe("readShutdownGraceMs", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
  });

  it("defaults to zero when unset", () => {
    delete process.env.SHUTDOWN_GRACE_MS;
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("parses positive milliseconds", () => {
    process.env.SHUTDOWN_GRACE_MS = "2500";
    expect(readShutdownGraceMs()).toBe(2500);
  });

  it("treats empty as zero", () => {
    process.env.SHUTDOWN_GRACE_MS = "";
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("rejects negative values", () => {
    process.env.SHUTDOWN_GRACE_MS = "-1";
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("rejects values above one minute", () => {
    process.env.SHUTDOWN_GRACE_MS = "60001";
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("rejects non-numeric strings", () => {
    process.env.SHUTDOWN_GRACE_MS = "soon";
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("allows the upper inclusive bound", () => {
    process.env.SHUTDOWN_GRACE_MS = "60000";
    expect(readShutdownGraceMs()).toBe(60000);
  });

  it("allows zero explicitly", () => {
    process.env.SHUTDOWN_GRACE_MS = "0";
    expect(readShutdownGraceMs()).toBe(0);
  });

  it("truncates float-looking strings via parseInt", () => {
    process.env.SHUTDOWN_GRACE_MS = "1000.7";
    expect(readShutdownGraceMs()).toBe(1000);
  });

  it("handles leading zeros as octal-free decimal", () => {
    process.env.SHUTDOWN_GRACE_MS = "01000";
    expect(readShutdownGraceMs()).toBe(1000);
  });

  it("treats whitespace-only as invalid", () => {
    process.env.SHUTDOWN_GRACE_MS = "   ";
    expect(readShutdownGraceMs()).toBe(0);
  });
});
