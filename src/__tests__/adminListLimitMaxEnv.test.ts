/**
 * ADMIN_LIST_LIMIT_MAX caps admin list `limit` query parameters.
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("ADMIN_LIST_LIMIT_MAX configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to one hundred", () => {
    delete process.env.ADMIN_LIST_LIMIT_MAX;
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(100);
  });

  it("accepts minimum ten", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "10";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(10);
  });

  it("accepts maximum five hundred", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "500";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(500);
  });

  it("rejects below ten", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "9";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/ADMIN_LIST_LIMIT_MAX/);
  });

  it("rejects above five hundred", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "501";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/ADMIN_LIST_LIMIT_MAX/);
  });

  it("rejects invalid strings", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "many";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts fifty for conservative hosts", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "50";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(50);
  });

  it("accepts two hundred for support dashboards", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "200";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(200);
  });

  it("is stable across cache resets", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "175";
    process.env.NODE_ENV = "test";
    const a = loadConfig().adminListLimitMax;
    resetConfigCacheForTests();
    process.env.ADMIN_LIST_LIMIT_MAX = "175";
    process.env.NODE_ENV = "test";
    const b = loadConfig().adminListLimitMax;
    expect(a).toBe(b);
    expect(a).toBe(175);
  });

  it("accepts one hundred fifty", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "150";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(150);
  });

  it("accepts three hundred", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "300";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(300);
  });

  it("accepts four hundred", () => {
    process.env.ADMIN_LIST_LIMIT_MAX = "400";
    process.env.NODE_ENV = "test";
    expect(loadConfig().adminListLimitMax).toBe(400);
  });
});
