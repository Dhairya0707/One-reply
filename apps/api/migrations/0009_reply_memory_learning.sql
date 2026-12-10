ALTER TABLE reply_memory_preferences ADD COLUMN supporting_outputs TEXT;

CREATE TABLE IF NOT EXISTS reply_memory_removals (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    preference_id TEXT NOT NULL,
    evidence_after INTEGER NOT NULL,
    PRIMARY KEY (user_id, preference_id)
);
