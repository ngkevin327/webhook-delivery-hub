/**
 * Redis leader lock presence checks for cron overlap diagnostics.
 */

jest.mock("../redis/client", () => ({
  getRedis: jest.fn(),
}));

import { isLeaderHeld, lockKey, tryAcquireLeader } from "../coordination/leaderLock";
import { getRedis } from "../redis/client";

describe("isLeaderHeld", () => {
  const mockRedis = () => {
    const exists = jest.fn();
    (getRedis as jest.Mock).mockReturnValue({ exists });
    return { exists };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns false when the coordination key is absent", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(0));
    await expect(isLeaderHeld("drain")).resolves.toBe(false);
    expect(exists).toHaveBeenCalledWith(lockKey("drain"));
  });

  it("returns true when the key exists", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(1));
    await expect(isLeaderHeld("drain")).resolves.toBe(true);
  });

  it("coexists with successful tryAcquireLeader", async () => {
    const { exists } = mockRedis();
    const set = jest.fn();
    set.mockReturnValue(Promise.resolve("OK"));
    (getRedis as jest.Mock).mockReturnValue({
      exists,
      set,
    });
    await tryAcquireLeader("drain", "holder-a", 30);
    exists.mockReturnValue(Promise.resolve(1));
    await expect(isLeaderHeld("drain")).resolves.toBe(true);
  });

  it("propagates redis errors", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.reject(new Error("redis down")));
    try {
      await isLeaderHeld("drain");
      throw new Error("expected rejection");
    } catch (e) {
      expect((e as Error).message).toMatch(/redis down/);
    }
  });

  it("uses the same key shape as tryAcquireLeader", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(0));
    await isLeaderHeld("ns");
    expect(exists.mock.calls[0][0]).toBe("coord:leader:ns");
  });

  it("treats namespaces as opaque strings", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(0));
    await isLeaderHeld("migration-batch");
    expect(exists).toHaveBeenCalledWith("coord:leader:migration-batch");
  });

  it("distinguishes empty-looking namespaces from invalid lockKey input", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(0));
    await expect(isLeaderHeld("x")).resolves.toBe(false);
  });

  it("handles numeric-like namespace labels", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(1));
    await expect(isLeaderHeld("shard-7")).resolves.toBe(true);
  });

  it("can be called repeatedly without mutating redis state", async () => {
    const { exists } = mockRedis();
    exists.mockReturnValue(Promise.resolve(0));
    await isLeaderHeld("drain");
    await isLeaderHeld("drain");
    expect(exists).toHaveBeenCalledTimes(2);
  });
});
