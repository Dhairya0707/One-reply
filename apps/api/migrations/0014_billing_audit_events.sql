-- Immutable billing audit trail for checkout, portal, webhook, and admin grant lifecycle events.
CREATE TABLE IF NOT EXISTS billing_events (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL,
  status TEXT NOT NULL,
  environment TEXT,
  subscription_id TEXT,
  customer_id TEXT,
  attempt_id TEXT,
  webhook_event_id TEXT,
  message TEXT,
  metadata_json TEXT,
  request_id TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_billing_events_created ON billing_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_billing_events_user ON billing_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_billing_events_sub ON billing_events(subscription_id, created_at DESC);
