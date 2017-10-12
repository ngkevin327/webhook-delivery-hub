import { parseDeliveriesLimitParam } from "../api/deliveriesList";

describe("parseDeliveriesLimitParam", () => {
  const max = 100;

  it("defaults to twenty five when max allows", () => {
    expect(parseDeliveriesLimitParam(null, max)).toBe(25);
    expect(parseDeliveriesLimitParam("", max)).toBe(25);
  });

  it("defaults to max when ceiling is below twenty five", () => {
    expect(parseDeliveriesLimitParam(null, 10)).toBe(10);
  });

  it("parses numeric strings", () => {
    expect(parseDeliveriesLimitParam("10", max)).toBe(10);
    expect(parseDeliveriesLimitParam("1", max)).toBe(1);
  });

  it("rejects out of range against max", () => {
    expect(() => parseDeliveriesLimitParam("0", max)).toThrow();
    expect(() => parseDeliveriesLimitParam("101", max)).toThrow();
    expect(() => parseDeliveriesLimitParam("nope", max)).toThrow();
  });

  it("accepts the ceiling when raised", () => {
    expect(parseDeliveriesLimitParam("250", 500)).toBe(250);
  });
});
