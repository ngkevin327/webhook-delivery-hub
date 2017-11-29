import {
  parseSqsFanoutBody,
  formatSqsFanoutBody,
  describeParseOutcome,
} from "../aws/sqsEnvelope";

/* Worker queue may receive raw fanout JSON or SNS notification wrappers. */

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

  it("unwraps SNS notification JSON around the fanout payload", () => {
    const inner = JSON.stringify(valid);
    const sns = {
      Type: "Notification",
      Message: inner,
      TopicArn: "arn:aws:sns:us-east-1:123:topic",
    };
    const r = parseSqsFanoutBody(JSON.stringify(sns));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.envelope.eventId).toBe("evt_1");
    }
  });

  it("fails on excessive SNS nesting", () => {
    let raw = JSON.stringify(valid);
    for (let i = 0; i < 8; i += 1) {
      raw = JSON.stringify({ Type: "Notification", Message: raw });
    }
    const r = parseSqsFanoutBody(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("sns_unwrap_depth");
    }
  });

  it("does not unwrap when Message is not a string", () => {
    const bad = {
      Type: "Notification",
      Message: { nested: true },
    };
    const r = parseSqsFanoutBody(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("missing_subscriberId");
    }
  });

  it("unwraps two SNS layers back-to-back", () => {
    const inner = JSON.stringify(valid);
    const mid = JSON.stringify({
      Type: "Notification",
      Message: inner,
    });
    const outer = JSON.stringify({
      Type: "Notification",
      Message: mid,
    });
    const r = parseSqsFanoutBody(outer);
    expect(r.ok).toBe(true);
  });

  it("describeParseOutcome reflects sns unwrap success", () => {
    const inner = JSON.stringify(valid);
    const sns = {
      Type: "Notification",
      Message: inner,
    };
    const r = parseSqsFanoutBody(JSON.stringify(sns));
    expect(describeParseOutcome(r)).toContain("invoice.paid");
  });

  it("describeParseOutcome notes json errors on inner body", () => {
    const sns = {
      Type: "Notification",
      Message: "{",
    };
    const r = parseSqsFanoutBody(JSON.stringify(sns));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(describeParseOutcome(r)).toContain("fail:");
    }
  });
});
