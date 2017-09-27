/**
 * Subscriber registry counts for capacity dashboards.
 */

jest.mock("../db/pool", () => ({
  query: jest.fn(),
}));

import { countActiveSubscribers } from "../db/subscriberRepo";
import { query } from "../db/pool";

describe("countActiveSubscribers", () => {
  beforeEach(() => {
    (query as jest.Mock).mockReset();
  });

  it("returns zero when no rows come back", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 0 }] })
    );
    await expect(countActiveSubscribers()).resolves.toBe(0);
  });

  it("parses integer counts from Postgres", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 42 }] })
    );
    await expect(countActiveSubscribers()).resolves.toBe(42);
  });

  it("issues a single aggregate query", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 3 }] })
    );
    await countActiveSubscribers();
    expect(query).toHaveBeenCalledTimes(1);
    const text = (query as jest.Mock).mock.calls[0][0] as string;
    expect(text).toMatch(/COUNT\(\*\)/i);
    expect(text).toMatch(/disabled = false/i);
  });

  it("propagates database failures", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.reject(new Error("connection reset"))
    );
    try {
      await countActiveSubscribers();
      throw new Error("expected rejection");
    } catch (e) {
      expect((e as Error).message).toMatch(/connection reset/);
    }
  });

  it("coerces numeric strings defensively", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: "12" }] })
    );
    await expect(countActiveSubscribers()).resolves.toBe(12);
  });

  it("handles large subscriber fleets", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 50000 }] })
    );
    await expect(countActiveSubscribers()).resolves.toBe(50000);
  });

  it("does not request full subscriber rows", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 1 }] })
    );
    await countActiveSubscribers();
    const text = String((query as jest.Mock).mock.calls[0][0]);
    expect(text).not.toMatch(/target_url/i);
  });

  it("filters disabled accounts only", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 7 }] })
    );
    await countActiveSubscribers();
    const text = String((query as jest.Mock).mock.calls[0][0]);
    expect(text).toMatch(/WHERE disabled = false/i);
  });

  it("returns one for single-tenant stacks", async () => {
    (query as jest.Mock).mockReturnValue(
      Promise.resolve({ rows: [{ c: 1 }] })
    );
    await expect(countActiveSubscribers()).resolves.toBe(1);
  });
});
