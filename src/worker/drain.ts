/**
 * Drain a batch of due deliveries while holding a leader lock.
 */

import { randomBytes } from "crypto";
import { listDueDeliveries } from "../db/deliveryRepo";
import { getConfig } from "../config";
import {
  extendLeader,
  releaseLeader,
  tryAcquireLeader,
} from "../coordination/leaderLock";
import { log } from "../logging";
import { runDeliveryOnce } from "./pipeline";

const NS = "delivery-worker";

function holderId(): string {
  return randomBytes(8).toString("hex");
}

export interface DrainResult {
  processed: number;
  skippedNoLock: boolean;
}

export async function drainDueBatch(): Promise<DrainResult> {
  const cfg = getConfig();
  const token = holderId();
  const acquired = await tryAcquireLeader(NS, token, 45);
  if (!acquired) {
    return { processed: 0, skippedNoLock: true };
  }

  let processed = 0;
  try {
    const batch = cfg.maxConcurrentDeliveries;
    const due = await listDueDeliveries(batch);
    for (const d of due) {
      await extendLeader(NS, token, 45);
      const r = await runDeliveryOnce(d.id);
      if (r.outcome === "sent" || r.outcome === "skipped_rate_limited") {
        processed += 1;
      }
      log.info("drain_tick", {
        deliveryId: d.id,
        outcome: r.outcome,
      });
    }
  } finally {
    await releaseLeader(NS, token);
  }

  return { processed, skippedNoLock: false };
}
