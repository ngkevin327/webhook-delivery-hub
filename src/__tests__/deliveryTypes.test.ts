import {
  classifyHttpOutcome,
  DeliveryStatus,
  isAuthOrContractFailure,
  isEdgeOrGatewayFailure,
  isTerminalStatus,
  summarizeHttpStatusBucket,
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

describe("isEdgeOrGatewayFailure", () => {
  it("flags common gateway statuses", () => {
    expect(isEdgeOrGatewayFailure(502)).toBe(true);
    expect(isEdgeOrGatewayFailure(503)).toBe(true);
    expect(isEdgeOrGatewayFailure(504)).toBe(true);
  });

  it("ignores application-level failures", () => {
    expect(isEdgeOrGatewayFailure(500)).toBe(false);
    expect(isEdgeOrGatewayFailure(501)).toBe(false);
    expect(isEdgeOrGatewayFailure(400)).toBe(false);
  });
});

describe("isAuthOrContractFailure", () => {
  it("covers auth and validation style responses", () => {
    expect(isAuthOrContractFailure(401)).toBe(true);
    expect(isAuthOrContractFailure(403)).toBe(true);
    expect(isAuthOrContractFailure(405)).toBe(true);
    expect(isAuthOrContractFailure(422)).toBe(true);
  });

  it("does not mark generic client errors", () => {
    expect(isAuthOrContractFailure(404)).toBe(false);
    expect(isAuthOrContractFailure(410)).toBe(false);
  });
});

describe("summarizeHttpStatusBucket", () => {
  it("maps success band", () => {
    expect(summarizeHttpStatusBucket(200)).toBe("success");
    expect(summarizeHttpStatusBucket(201)).toBe("success");
  });

  it("isolates explicit throttling", () => {
    expect(summarizeHttpStatusBucket(429)).toBe("throttle");
  });

  it("groups other 4xx as client", () => {
    expect(summarizeHttpStatusBucket(400)).toBe("client");
    expect(summarizeHttpStatusBucket(404)).toBe("client");
  });

  it("prefers edge bucket for LB style codes", () => {
    expect(summarizeHttpStatusBucket(503)).toBe("edge");
    expect(summarizeHttpStatusBucket(502)).toBe("edge");
  });

  it("falls back to server for other 5xx", () => {
    expect(summarizeHttpStatusBucket(500)).toBe("server");
    expect(summarizeHttpStatusBucket(507)).toBe("server");
  });

  it("returns unknown for nullish or odd codes", () => {
    expect(summarizeHttpStatusBucket(null)).toBe("unknown");
    expect(summarizeHttpStatusBucket(Number.NaN)).toBe("unknown");
    expect(summarizeHttpStatusBucket(199)).toBe("unknown");
  });
});
