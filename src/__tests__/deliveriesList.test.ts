import { parseDeliveriesLimitParam } from "../api/deliveriesList";

describe("parseDeliveriesLimitParam", () => {
  it("defaults to 25", () => {
    expect(parseDeliveriesLimitParam(null)).toBe(25);
    expect(parseDeliveriesLimitParam("")).toBe(25);
  });

  it("parses numeric strings", () => {
    expect(parseDeliveriesLimitParam("10")).toBe(10);
    expect(parseDeliveriesLimitParam("1")).toBe(1);
  });

  it("rejects out of range", () => {
    expect(() => parseDeliveriesLimitParam("0")).toThrow();
    expect(() => parseDeliveriesLimitParam("101")).toThrow();
    expect(() => parseDeliveriesLimitParam("nope")).toThrow();
  });
});
