import {
  parseSqsFanoutBody,
  formatSqsFanoutBody,
  describeParseOutcome,
} from "../aws/sqsEnvelope";

describe("sqsEnvelope", () => {
  const valid = {
    subscriberId: "550e8400-e29b-41d4-a716-446655440000",
    envelope: {
      eventType: "invoice.paid",
      eventId: "evt_1",
      occurredAt: "2017-11-22T12:00:00.000Z",
      payloadJson: "{}",
    },
  };

  it("parses valid fanout JSON", () => {
    const raw = JSON.stringify(valid);
    const r = parseSqsFanoutBody(raw);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.envelope.eventType).toBe("invoice.paid");
    }
  });

  it("rejects bad json", () => {
    const r = parseSqsFanoutBody("{");
    expect(r.ok).toBe(false);
  });

  it("rejects missing envelope", () => {
    const r = parseSqsFanoutBody(JSON.stringify({ subscriberId: valid.subscriberId }));
    expect(r.ok).toBe(false);
  });

  it("formats and round-trips", () => {
    const r = parseSqsFanoutBody(JSON.stringify(valid));
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    const again = parseSqsFanoutBody(formatSqsFanoutBody(r.value));
    expect(again.ok).toBe(true);
  });

  it("describeParseOutcome summarizes", () => {
    const r = parseSqsFanoutBody(JSON.stringify(valid));
    expect(describeParseOutcome(r)).toContain("ok");
  });
});
