/**
 * Entry point for the webhook delivery service.
 * Future commits will wire HTTP ingress, queue workers, and persistence.
 */

import { loadConfig } from "./config";
import { collectHealth, formatHealthReport } from "./health";
import { log } from "./logging";
import {
  installSignalHandlers,
  onShutdown,
} from "./shutdown/handler";
import { startAdminServer } from "./server/adminHttp";
import { DeliveryStatus } from "./types";

const SERVICE_NAME = "reliable-webhooks";

function banner(): string {
  const lines = [
    `=== ${SERVICE_NAME} ===`,
    "Starting process (scaffold build).",
    "Configure REDIS_URL, DATABASE_URL, and AWS credentials before production use.",
    `Loaded delivery statuses: ${Object.keys(DeliveryStatus).length}`,
  ];
  return lines.join("\n");
}

async function mainAsync(): Promise<void> {
  installSignalHandlers();
  const cfg = loadConfig();
  log.info("boot", {
    nodeEnv: cfg.nodeEnv,
    port: cfg.port,
    region: cfg.awsRegion,
  });
  // eslint-disable-next-line no-console
  console.log(banner());
  const admin = process.env.ADMIN_HTTP === "1";
  if (admin) {
    const handle = await startAdminServer();
    log.info("admin_ready", { port: handle.port });
    onShutdown(() => handle.close());
  }
  try {
    const h = await collectHealth();
    // eslint-disable-next-line no-console
    console.log(formatHealthReport(h));
  } catch (e) {
    log.warn("health_check_failed", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
  if (admin) {
    return;
  }
  process.exit(0);
}

function main(): void {
  mainAsync().catch((err) => {
    log.error("fatal", { message: err instanceof Error ? err.message : String(err) });
    process.exit(1);
  });
}

main();
