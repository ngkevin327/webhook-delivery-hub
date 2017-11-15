import { loadConfig, resetConfigCacheForTests, LogLevelName } from "../config";
import {
  isLevelEnabled,
  describeLogThreshold,
} from "../logging";

describe("LOG_LEVEL config", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  function level(): LogLevelName {
    return loadConfig().logLevel;
  }

  it("defaults to debug in test when unset", () => {
    delete process.env.LOG_LEVEL;
    process.env.NODE_ENV = "test";
    expect(level()).toBe("debug");
  });

  it("respects explicit LOG_LEVEL=warn", () => {
    process.env.LOG_LEVEL = "warn";
    process.env.NODE_ENV = "test";
    expect(level()).toBe("warn");
  });

  it("defaults production to info when LOG_LEVEL unset", () => {
    delete process.env.LOG_LEVEL;
    process.env.NODE_ENV = "production";
    process.env.WEBHOOK_SIGNING_SECRET = "x";
    expect(level()).toBe("info");
  });

  it("throws on invalid LOG_LEVEL", () => {
    process.env.LOG_LEVEL = "verbose";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("honors LOG_LEVEL=error for isLevelEnabled", () => {
    process.env.LOG_LEVEL = "error";
    process.env.NODE_ENV = "test";
    resetConfigCacheForTests();
    loadConfig();
    expect(isLevelEnabled("error")).toBe(true);
    expect(isLevelEnabled("debug")).toBe(false);
  });

  it("describeLogThreshold mentions min", () => {
    process.env.LOG_LEVEL = "info";
    process.env.NODE_ENV = "test";
    resetConfigCacheForTests();
    loadConfig();
    expect(describeLogThreshold()).toContain("min=");
  });

  it("allows debug when LOG_LEVEL=debug", () => {
    process.env.LOG_LEVEL = "debug";
    process.env.NODE_ENV = "test";
    resetConfigCacheForTests();
    loadConfig();
    expect(isLevelEnabled("debug")).toBe(true);
  });
});
