/**
 * Entry point for the webhook delivery service.
 * Future commits will wire HTTP ingress, queue workers, and persistence.
 */

const SERVICE_NAME = "reliable-webhooks";

function banner(): string {
  const lines = [
    `=== ${SERVICE_NAME} ===`,
    "Starting process (scaffold build).",
    "Configure REDIS_URL, DATABASE_URL, and AWS credentials before production use.",
  ];
  return lines.join("\n");
}

function main(): void {
  // eslint-disable-next-line no-console
  console.log(banner());
  process.exit(0);
}

main();
