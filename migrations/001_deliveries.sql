-- Deliveries and dead-letter audit for webhook fan-out.

CREATE TABLE IF NOT EXISTS subscribers (
  id              UUID PRIMARY KEY,
  name            TEXT NOT NULL,
  target_url      TEXT NOT NULL,
  secret_ref      TEXT NOT NULL,
  rate_per_minute INTEGER NOT NULL DEFAULT 60,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deliveries (
  id               UUID PRIMARY KEY,
  subscriber_id    UUID NOT NULL REFERENCES subscribers (id),
  event_type       TEXT NOT NULL,
  event_id         TEXT NOT NULL,
  payload          TEXT NOT NULL,
  content_type     TEXT NOT NULL DEFAULT 'application/json',
  status           TEXT NOT NULL,
  attempt_count    INTEGER NOT NULL DEFAULT 0,
  next_attempt_at  TIMESTAMPTZ,
  last_error       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deliveries_subscriber_status
  ON deliveries (subscriber_id, status);

CREATE INDEX IF NOT EXISTS idx_deliveries_next_attempt
  ON deliveries (next_attempt_at)
  WHERE status IN ('pending', 'failed_retryable');

CREATE TABLE IF NOT EXISTS dead_letters (
  id              UUID PRIMARY KEY,
  delivery_id     UUID NOT NULL REFERENCES deliveries (id),
  reason          TEXT NOT NULL,
  final_payload   TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dead_letters_delivery
  ON dead_letters (delivery_id);
