/**
 * Environment-backed configuration with explicit defaults for local dev.
 */

export type LogLevelName = "debug" | "info" | "warn" | "error";

export interface AppConfig {
  readonly nodeEnv: "development" | "test" | "production";
  readonly port: number;
  readonly redisUrl: string;
  readonly databaseUrl: string;
  readonly awsRegion: string;
  readonly snsTopicArn: string | null;
  readonly sqsQueueUrl: string | null;
  readonly webhookSigningSecret: string;
  readonly maxConcurrentDeliveries: number;
  readonly defaultTimeoutMs: number;
  readonly httpUserAgent: string;
  readonly maxDeliveryAttempts: number;
  readonly backoffBaseMs: number;
  readonly backoffFactor: number;
  readonly backoffMaxMs: number;
  readonly backoffJitterRatio: number;
  readonly logLevel: LogLevelName;
  /**
   * Sliding-window length for per-subscriber delivery rate limiting (ms).
   * Must stay within the same bounds enforced by `reserveSlidingWindow`.
   */
  readonly rateLimitWindowMs: number;
  /**
   * Delay before the next attempt when a delivery is deferred for rate limiting (ms).
   */
  readonly rateLimitRetryDelayMs: number;
  /**
   * Max concurrent connections in the shared `pg` pool (libpq pool size).
   */
  readonly databasePoolMax: number;
  /**
   * Lower bound for outbound webhook HTTP socket timeouts (ms).
   */
  readonly httpOutboundMinTimeoutMs: number;
  /**
   * Upper bound for outbound webhook HTTP socket timeouts (ms).
   */
  readonly httpOutboundMaxTimeoutMs: number;
  /**
   * Allowed skew between signing timestamp and verifier clock (seconds).
   */
  readonly webhookClockSkewSec: number;
  /**
   * SQS visibility timeout for long-poll receives (seconds).
   */
  readonly sqsVisibilityTimeoutSec: number;
  /**
   * Maximum JSON body size for POST /v1/events ingestion (bytes).
   */
  readonly webhookIngestMaxBytes: number;
  /**
   * How many due rows to load per leader drain tick (cannot exceed maxConcurrentDeliveries).
   */
  readonly drainDueBatchLimit: number;
  /**
   * Initial TCP connect timeout for Redis clients (ms).
   */
  readonly redisConnectTimeoutMs: number;
  /**
   * libpq connection establishment timeout for the Postgres pool (ms).
   */
  readonly pgConnectionTimeoutMs: number;
  /**
   * Idle time before pg pool closes an unused client connection (ms).
   */
  readonly pgPoolIdleTimeoutMs: number;
  /**
   * Upper bound for admin API `?limit=` query parameters (deliveries and dead letters).
   */
  readonly adminListLimitMax: number;
  /**
   * Socket timeout for AWS SDK HTTP calls (SNS/SQS), in milliseconds.
   */
  readonly awsHttpTimeoutMs: number;
  /**
   * receiveMessage MaxNumberOfMessages (1–10 per AWS limits).
   */
  readonly sqsReceiveMaxMessages: number;
  /**
   * Incoming/outgoing HTTP header used for request correlation ids (lowercase token).
   */
  readonly httpRequestIdHeader: string;
  /**
   * Max bytes retained from each outbound webhook HTTP response body (snippets and logs).
   */
  readonly outboundResponseBodyMaxBytes: number;
}

function readEnv(name: string): string | undefined {
  const v = process.env[name];
  if (v === undefined || v === "") {
    return undefined;
  }
  return v;
}

function requireEnv(name: string): string {
  const v = readEnv(name);
  if (v === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

function readInt(name: string, fallback: number): number {
  const raw = readEnv(name);
  if (raw === undefined) {
    return fallback;
  }
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 0) {
    throw new Error(`Invalid integer for ${name}: ${raw}`);
  }
  return n;
}

function readLogLevel(nodeEnv: AppConfig["nodeEnv"]): LogLevelName {
  const raw = readEnv("LOG_LEVEL");
  if (raw === "debug" || raw === "info" || raw === "warn" || raw === "error") {
    return raw;
  }
  if (raw !== undefined && raw !== "") {
    throw new Error(`Invalid LOG_LEVEL: ${raw}`);
  }
  return nodeEnv === "production" ? "info" : "debug";
}

function readNodeEnv(): AppConfig["nodeEnv"] {
  const e = readEnv("NODE_ENV") || "development";
  if (e === "development" || e === "test" || e === "production") {
    return e;
  }
  throw new Error(`Unsupported NODE_ENV: ${e}`);
}

/**
 * Loads configuration from process.env.
 * In tests, call with a prepared env or stub process.env before import.
 */
export function loadConfig(): AppConfig {
  const nodeEnv = readNodeEnv();
  const logLevel = readLogLevel(nodeEnv);
  const port = readInt("PORT", 3000);
  const redisUrl =
    readEnv("REDIS_URL") || "redis://127.0.0.1:6379";
  const databaseUrl =
    readEnv("DATABASE_URL") ||
    "postgres://webhook:webhook@127.0.0.1:5432/webhooks";
  const awsRegion = readEnv("AWS_REGION") || "us-east-1";
  const snsTopicArn = readEnv("SNS_TOPIC_ARN") || null;
  const sqsQueueUrl = readEnv("SQS_QUEUE_URL") || null;
  const webhookSigningSecret =
    readEnv("WEBHOOK_SIGNING_SECRET") ||
    (nodeEnv === "production"
      ? requireEnv("WEBHOOK_SIGNING_SECRET")
      : "dev-only-secret-change-me");
  const maxConcurrentDeliveries = readInt("MAX_CONCURRENT_DELIVERIES", 20);
  const defaultTimeoutMs = readInt("DEFAULT_TIMEOUT_MS", 10000);
  const httpUserAgent =
    readEnv("HTTP_USER_AGENT") ||
    "reliable-webhooks/0.1 (+https://github.com/local/reliable-webhooks)";
  const maxDeliveryAttempts = readInt("MAX_DELIVERY_ATTEMPTS", 8);
  const backoffBaseMs = readInt("BACKOFF_BASE_MS", 2000);
  const backoffFactor = readInt("BACKOFF_FACTOR_X100", 200) / 100;
  const backoffMaxMs = readInt("BACKOFF_MAX_MS", 900000);
  const backoffJitterRatio = readInt("BACKOFF_JITTER_PCT", 20) / 100;

  if (maxConcurrentDeliveries > 500) {
    throw new Error("MAX_CONCURRENT_DELIVERIES unreasonably high");
  }
  if (defaultTimeoutMs < 1000 || defaultTimeoutMs > 120000) {
    throw new Error("DEFAULT_TIMEOUT_MS out of supported range");
  }
  if (maxDeliveryAttempts < 1 || maxDeliveryAttempts > 50) {
    throw new Error("MAX_DELIVERY_ATTEMPTS out of supported range");
  }
  if (backoffBaseMs < 500 || backoffBaseMs > 600000) {
    throw new Error("BACKOFF_BASE_MS out of supported range");
  }
  if (backoffFactor < 1.1 || backoffFactor > 10) {
    throw new Error("BACKOFF_FACTOR_X100 out of supported range");
  }
  if (backoffMaxMs < backoffBaseMs || backoffMaxMs > 3600000) {
    throw new Error("BACKOFF_MAX_MS out of supported range");
  }
  if (backoffJitterRatio < 0 || backoffJitterRatio > 0.5) {
    throw new Error("BACKOFF_JITTER_PCT out of supported range");
  }
  if (Number.isNaN(backoffFactor)) {
    throw new Error("BACKOFF_FACTOR_X100 produced NaN");
  }

  /* Keep aligned with reserveSlidingWindow() bounds (5s–1h). */
  const rateLimitWindowMs = readInt("RATE_LIMIT_WINDOW_MS", 60_000);
  if (rateLimitWindowMs < 5000 || rateLimitWindowMs > 3_600_000) {
    throw new Error("RATE_LIMIT_WINDOW_MS out of supported range");
  }

  const rateLimitRetryDelayMs = readInt("RATE_LIMIT_RETRY_DELAY_MS", 2000);
  if (rateLimitRetryDelayMs < 500 || rateLimitRetryDelayMs > 120000) {
    throw new Error("RATE_LIMIT_RETRY_DELAY_MS out of supported range");
  }

  const databasePoolMax = readInt("PG_POOL_MAX", 20);
  if (databasePoolMax < 1 || databasePoolMax > 100) {
    throw new Error("PG_POOL_MAX out of supported range");
  }

  const httpOutboundMinTimeoutMs = readInt("HTTP_OUTBOUND_MIN_TIMEOUT_MS", 1000);
  const httpOutboundMaxTimeoutMs = readInt("HTTP_OUTBOUND_MAX_TIMEOUT_MS", 120000);
  if (httpOutboundMinTimeoutMs < 250 || httpOutboundMinTimeoutMs > 60000) {
    throw new Error("HTTP_OUTBOUND_MIN_TIMEOUT_MS out of supported range");
  }
  if (
    httpOutboundMaxTimeoutMs < httpOutboundMinTimeoutMs ||
    httpOutboundMaxTimeoutMs > 300000
  ) {
    throw new Error("HTTP_OUTBOUND_MAX_TIMEOUT_MS out of supported range");
  }

  const webhookClockSkewSec = readInt("WEBHOOK_CLOCK_SKEW_SEC", 300);
  if (webhookClockSkewSec < 60 || webhookClockSkewSec > 3600) {
    throw new Error("WEBHOOK_CLOCK_SKEW_SEC out of supported range");
  }

  const sqsVisibilityTimeoutSec = readInt("SQS_VISIBILITY_TIMEOUT_SEC", 30);
  if (sqsVisibilityTimeoutSec < 0 || sqsVisibilityTimeoutSec > 43200) {
    throw new Error("SQS_VISIBILITY_TIMEOUT_SEC out of supported range");
  }

  const webhookIngestMaxBytes = readInt("WEBHOOK_INGEST_MAX_BYTES", 262144);
  if (webhookIngestMaxBytes < 4096 || webhookIngestMaxBytes > 1048576) {
    throw new Error("WEBHOOK_INGEST_MAX_BYTES out of supported range");
  }

  const drainDueBatchLimit = readInt(
    "DRAIN_DUE_BATCH_LIMIT",
    maxConcurrentDeliveries
  );
  if (drainDueBatchLimit < 1 || drainDueBatchLimit > maxConcurrentDeliveries) {
    throw new Error("DRAIN_DUE_BATCH_LIMIT out of supported range");
  }

  const redisConnectTimeoutMs = readInt("REDIS_CONNECT_TIMEOUT_MS", 8000);
  if (redisConnectTimeoutMs < 1000 || redisConnectTimeoutMs > 120000) {
    throw new Error("REDIS_CONNECT_TIMEOUT_MS out of supported range");
  }

  const pgConnectionTimeoutMs = readInt("PG_CONNECT_TIMEOUT_MS", 10_000);
  if (pgConnectionTimeoutMs < 1000 || pgConnectionTimeoutMs > 120000) {
    throw new Error("PG_CONNECT_TIMEOUT_MS out of supported range");
  }

  const pgPoolIdleTimeoutMs = readInt("PG_POOL_IDLE_TIMEOUT_MS", 30_000);
  if (pgPoolIdleTimeoutMs < 5000 || pgPoolIdleTimeoutMs > 600000) {
    throw new Error("PG_POOL_IDLE_TIMEOUT_MS out of supported range");
  }

  const adminListLimitMax = readInt("ADMIN_LIST_LIMIT_MAX", 100);
  if (adminListLimitMax < 10 || adminListLimitMax > 500) {
    throw new Error("ADMIN_LIST_LIMIT_MAX out of supported range");
  }

  const awsHttpTimeoutMs = readInt("AWS_HTTP_TIMEOUT_MS", 120000);
  if (awsHttpTimeoutMs < 1000 || awsHttpTimeoutMs > 300000) {
    throw new Error("AWS_HTTP_TIMEOUT_MS out of supported range");
  }

  const sqsReceiveMaxMessages = readInt("SQS_RECEIVE_MAX_MESSAGES", 1);
  if (sqsReceiveMaxMessages < 1 || sqsReceiveMaxMessages > 10) {
    throw new Error("SQS_RECEIVE_MAX_MESSAGES out of supported range");
  }

  const httpRequestIdHeaderRaw =
    readEnv("HTTP_REQUEST_ID_HEADER") || "x-request-id";
  const httpRequestIdHeader = httpRequestIdHeaderRaw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,63}$/.test(httpRequestIdHeader)) {
    throw new Error("HTTP_REQUEST_ID_HEADER invalid");
  }

  const outboundResponseBodyMaxBytes = readInt(
    "OUTBOUND_RESPONSE_BODY_MAX_BYTES",
    4096
  );
  if (
    outboundResponseBodyMaxBytes < 256 ||
    outboundResponseBodyMaxBytes > 65536
  ) {
    throw new Error("OUTBOUND_RESPONSE_BODY_MAX_BYTES out of supported range");
  }

  return {
    nodeEnv,
    port,
    redisUrl,
    databaseUrl,
    awsRegion,
    snsTopicArn,
    sqsQueueUrl,
    webhookSigningSecret,
    maxConcurrentDeliveries,
    defaultTimeoutMs,
    httpUserAgent,
    maxDeliveryAttempts,
    backoffBaseMs,
    backoffFactor,
    backoffMaxMs,
    backoffJitterRatio,
    logLevel,
    rateLimitWindowMs,
    rateLimitRetryDelayMs,
    databasePoolMax,
    httpOutboundMinTimeoutMs,
    httpOutboundMaxTimeoutMs,
    webhookClockSkewSec,
    sqsVisibilityTimeoutSec,
    webhookIngestMaxBytes,
    drainDueBatchLimit,
    redisConnectTimeoutMs,
    pgConnectionTimeoutMs,
    pgPoolIdleTimeoutMs,
    adminListLimitMax,
    awsHttpTimeoutMs,
    sqsReceiveMaxMessages,
    httpRequestIdHeader,
    outboundResponseBodyMaxBytes,
  };
}

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cached === null) {
    cached = loadConfig();
  }
  return cached;
}

export function resetConfigCacheForTests(): void {
  cached = null;
}
