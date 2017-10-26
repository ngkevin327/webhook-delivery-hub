/**
 * SQS_RECEIVE_MAX_MESSAGES maps to receiveMessage MaxNumberOfMessages (AWS max 10).
 */

import { loadConfig, resetConfigCacheForTests } from "../config";

describe("SQS_RECEIVE_MAX_MESSAGES configuration", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
    resetConfigCacheForTests();
  });

  it("defaults to one for long-poll receiveOne", () => {
    delete process.env.SQS_RECEIVE_MAX_MESSAGES;
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(1);
  });

  it("accepts ten for batch prefetch experiments", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "10";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(10);
  });

  it("accepts five", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "5";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(5);
  });

  it("rejects zero", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "0";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/SQS_RECEIVE_MAX_MESSAGES/);
  });

  it("rejects above ten", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "11";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow(/SQS_RECEIVE_MAX_MESSAGES/);
  });

  it("rejects invalid strings", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "many";
    process.env.NODE_ENV = "test";
    expect(() => loadConfig()).toThrow();
  });

  it("accepts two for dual-message workers", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "2";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(2);
  });

  it("accepts three", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "3";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(3);
  });

  it("is stable across cache resets", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "7";
    process.env.NODE_ENV = "test";
    const a = loadConfig().sqsReceiveMaxMessages;
    resetConfigCacheForTests();
    process.env.SQS_RECEIVE_MAX_MESSAGES = "7";
    process.env.NODE_ENV = "test";
    const b = loadConfig().sqsReceiveMaxMessages;
    expect(a).toBe(b);
    expect(a).toBe(7);
  });

  it("accepts eight", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "8";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(8);
  });

  it("accepts nine", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "9";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(9);
  });

  it("accepts four for moderate batching", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "4";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(4);
  });

  it("accepts six", () => {
    process.env.SQS_RECEIVE_MAX_MESSAGES = "6";
    process.env.NODE_ENV = "test";
    expect(loadConfig().sqsReceiveMaxMessages).toBe(6);
  });
});
