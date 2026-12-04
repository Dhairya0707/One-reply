-- Leases allow queue consumers to claim an inbox event exactly once at a time.
-- Expired leases are recoverable by the scheduled inbox drainer.
ALTER TABLE webhook_events ADD COLUMN lease_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE webhook_events ADD COLUMN lease_token TEXT;

CREATE INDEX IF NOT EXISTS idx_webhook_events_drain
  ON webhook_events(source,status,next_attempt_at,lease_until,received_at);
