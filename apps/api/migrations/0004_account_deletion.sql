-- Keep a tombstone and durable provider cleanup job. Do not hard-delete paid users.
CREATE TABLE IF NOT EXISTS account_deletions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  lease_until INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  completed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_deletions_retry ON account_deletions(status,next_attempt_at);
