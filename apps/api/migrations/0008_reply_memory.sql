CREATE TABLE IF NOT EXISTS reply_memory_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
    evidence_after INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reply_memory_preferences (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    preference TEXT NOT NULL CHECK (length(preference) BETWEEN 1 AND 160),
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'learned')),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, id)
);
