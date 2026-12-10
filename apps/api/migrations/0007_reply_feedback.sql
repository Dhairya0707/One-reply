ALTER TABLE usage_requests ADD COLUMN output_feature TEXT
    CHECK (output_feature IN ('generate', 'refine', 'enhance'));

CREATE TABLE IF NOT EXISTS reply_feedback (
    output_id TEXT PRIMARY KEY REFERENCES usage_requests(request_id) ON DELETE CASCADE,
    rating TEXT NOT NULL CHECK (rating IN ('up', 'down')),
    reasons TEXT NOT NULL DEFAULT '[]',
    comment TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
