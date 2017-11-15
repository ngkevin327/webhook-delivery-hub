/**
 * Unit tests for dead-letter admin query parsing (no DB).
 */

import { parseDeadLettersQuery } from "../api/deadLettersList";
import type {
  DeadLettersListQuery,
  ParsedDeadLettersQuery,
} from "../api/deadLettersList";

function isList(p: ParsedDeadLettersQuery): p is DeadLettersListQuery {
  return p.kind === "list";
}

describe("parseDeadLettersQuery", () => {
  it("defaults list limit to 25 when no params", () => {
    const p = parseDeadLettersQuery("");
    expect(isList(p)).toBe(true);
    if (isList(p)) {
      expect(p.limit).toBe(25);
    }
  });

  it("parses limit for list mode", () => {
    const p = parseDeadLettersQuery("?limit=50");
    expect(isList(p)).toBe(true);
    if (isList(p)) {
      expect(p.limit).toBe(50);
    }
  });

  it("returns invalid_limit for bad limit", () => {
    expect(parseDeadLettersQuery("?limit=0").kind).toBe("invalid_limit");
    expect(parseDeadLettersQuery("?limit=101").kind).toBe("invalid_limit");
  });

  it("prefers deliveryId over limit when both present", () => {
    const p = parseDeadLettersQuery(
      "?deliveryId=550e8400-e29b-41d4-a716-446655440000&limit=10"
    );
    expect(p.kind).toBe("byDelivery");
    if (p.kind === "byDelivery") {
      expect(p.deliveryId).toBe("550e8400-e29b-41d4-a716-446655440000");
    }
  });

  it("treats empty deliveryId as absent (list mode)", () => {
    const p = parseDeadLettersQuery("?deliveryId=");
    expect(isList(p)).toBe(true);
    if (isList(p)) {
      expect(p.limit).toBe(25);
    }
  });

  it("strips leading question mark from search string", () => {
    const a = parseDeadLettersQuery("limit=5");
    const b = parseDeadLettersQuery("?limit=5");
    expect(a.kind).toBe("list");
    expect(b.kind).toBe("list");
    if (a.kind === "list" && b.kind === "list") {
      expect(a.limit).toBe(5);
      expect(b.limit).toBe(5);
    }
  });
});
