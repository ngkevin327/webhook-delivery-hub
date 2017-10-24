import {
  classifyHttpOutcome,
  isTerminalStatus,
  DeliveryStatus,
} from "../types/delivery";

describe("classifyHttpOutcome", () => {
  it("treats 2xx as ok", () => {
    expect(classifyHttpOutcome(200)).toBe("ok");
    expect(classifyHttpOutcome(204)).toBe("ok");
  });

  it("retries 408 and 429", () => {
    expect(classifyHttpOutcome(408)).toBe("retry");
    expect(classifyHttpOutcome(429)).toBe("retry");
  });

  it("retries 5xx", () => {
    expect(classifyHttpOutcome(500)).toBe("retry");
    expect(classifyHttpOutcome(503)).toBe("retry");
  });

  it("fails fast on most 4xx", () => {
    expect(classifyHttpOutcome(400)).toBe("fail");
    expect(classifyHttpOutcome(404)).toBe("fail");
  });

  it("retries unknown codes conservatively", () => {
    expect(classifyHttpOutcome(301)).toBe("retry");
  });
});

describe("isTerminalStatus", () => {
  it("detects terminal states", () => {
    expect(isTerminalStatus(DeliveryStatus.Succeeded)).toBe(true);
    expect(isTerminalStatus(DeliveryStatus.DeadLettered)).toBe(true);
    expect(isTerminalStatus(DeliveryStatus.Pending)).toBe(false);
  });
});
