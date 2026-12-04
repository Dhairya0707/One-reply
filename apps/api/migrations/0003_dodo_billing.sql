-- Billing projection and durable provider event inbox.
ALTER TABLE webhook_events ADD COLUMN environment TEXT;
ALTER TABLE webhook_events ADD COLUMN business_id TEXT;
ALTER TABLE webhook_events ADD COLUMN resource_id TEXT;
ALTER TABLE webhook_events ADD COLUMN payload_json TEXT;
ALTER TABLE webhook_events ADD COLUMN next_attempt_at INTEGER NOT NULL DEFAULT (unixepoch());
CREATE INDEX IF NOT EXISTS idx_webhook_events_retry ON webhook_events(status, next_attempt_at);
UPDATE webhook_events SET next_attempt_at=received_at WHERE source='dodo';
CREATE TABLE IF NOT EXISTS billing_customers (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(user_id, environment, business_id),
  UNIQUE(environment, business_id, customer_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  status TEXT NOT NULL,
  cancel_at_next_billing_date INTEGER NOT NULL DEFAULT 0,
  current_period_start TEXT,
  current_period_end TEXT,
  past_due_ends_at TEXT,
  last_event_id TEXT,
  provider_updated_at TEXT,
  synced_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(environment, business_id, subscription_id)
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id, status, current_period_end);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON subscriptions(environment, business_id, customer_id);

CREATE TABLE IF NOT EXISTS checkout_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  checkout_url TEXT,
  session_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expires_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_checkout_attempts_user ON checkout_attempts(user_id, created_at DESC);

-- Canonical fresh-install schema stays aligned with migrations for local D1 tests.
CREATE TABLE IF NOT EXISTS billing_customers (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(user_id, environment, business_id),
  UNIQUE(environment, business_id, customer_id)
);
CREATE TABLE IF NOT EXISTS subscriptions (
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  status TEXT NOT NULL,
  cancel_at_next_billing_date INTEGER NOT NULL DEFAULT 0,
  current_period_start TEXT,
  current_period_end TEXT,
  past_due_ends_at TEXT,
  last_event_id TEXT,
  provider_updated_at TEXT,
  synced_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(environment, business_id, subscription_id)
);
CREATE TABLE IF NOT EXISTS checkout_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  environment TEXT NOT NULL,
  business_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  checkout_url TEXT,
  session_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expires_at INTEGER
);

-- Queue consumer: webhook HTTP requests are acknowledged only after the inbox row is durable.

