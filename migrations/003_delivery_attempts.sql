-- Per-attempt audit trail for observability and support debugging.

CREATE TABLE IF NOT EXISTS delivery_attempts (
  id              BIGSERIAL PRIMARY KEY,
  delivery_id     UUID NOT NULL REFERENCES deliveries (id) ON DELETE CASCADE,
  attempt_number  INTEGER NOT NULL,
  http_status     INTEGER,
  error_message   TEXT,
  duration_ms     INTEGER,
  bytes_sent      INTEGER,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attempts_delivery
  ON delivery_attempts (delivery_id, recorded_at DESC);

COMMENT ON TABLE delivery_attempts IS 'One row per outbound HTTP try, including failures before a response.';
