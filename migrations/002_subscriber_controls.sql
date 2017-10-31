-- Subscriber operational flags and lookup indexes.

ALTER TABLE subscribers
  ADD COLUMN IF NOT EXISTS disabled BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_subscribers_active
  ON subscribers (disabled)
  WHERE disabled = false;

CREATE INDEX IF NOT EXISTS idx_deliveries_created
  ON deliveries (created_at DESC);

COMMENT ON COLUMN subscribers.disabled IS 'When true, scheduler skips deliveries for this subscriber.';
