ALTER TABLE reply_memory_settings ADD COLUMN learn_from_notes INTEGER NOT NULL DEFAULT 0 CHECK (learn_from_notes IN (0, 1));
ALTER TABLE reply_memory_settings ADD COLUMN note_learning_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE reply_memory_note_evidence (
    output_id TEXT PRIMARY KEY REFERENCES reply_feedback(output_id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    revision TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
    settings_version INTEGER NOT NULL,
    queued_at INTEGER NOT NULL DEFAULT (unixepoch()),
    attempts INTEGER NOT NULL DEFAULT 0,
    processed_at INTEGER
);

CREATE INDEX idx_reply_memory_note_queue
    ON reply_memory_note_evidence(user_id, processed_at, queued_at);

CREATE TABLE reply_memory_note_jobs (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    available_at INTEGER NOT NULL,
    lease TEXT NOT NULL
);

CREATE TABLE reply_memory_note_suggestions (
    revision TEXT PRIMARY KEY REFERENCES reply_memory_note_evidence(revision) ON DELETE CASCADE,
    preference TEXT NOT NULL CHECK (length(preference) BETWEEN 1 AND 160),
    operation TEXT NOT NULL DEFAULT 'propose' CHECK (operation IN ('propose', 'merge', 'conflict')),
    target_preference_id TEXT,
    reason_summary TEXT NOT NULL DEFAULT ''
);

CREATE TRIGGER reply_memory_note_enqueue_insert AFTER INSERT ON reply_feedback
WHEN NEW.comment <> ''
BEGIN
    INSERT INTO reply_memory_note_evidence (output_id, user_id, settings_version)
    SELECT NEW.output_id, r.user_id, s.note_learning_version
    FROM usage_requests r JOIN reply_memory_settings s ON s.user_id = r.user_id
    WHERE r.request_id = NEW.output_id AND s.enabled = 1 AND s.learn_from_notes = 1;
END;

CREATE TRIGGER reply_memory_note_enqueue_update AFTER UPDATE OF comment, rating ON reply_feedback
WHEN OLD.comment <> NEW.comment OR OLD.rating <> NEW.rating
BEGIN
    DELETE FROM reply_memory_note_evidence WHERE output_id = OLD.output_id;
    INSERT INTO reply_memory_note_evidence (output_id, user_id, settings_version)
    SELECT NEW.output_id, r.user_id, s.note_learning_version
    FROM usage_requests r JOIN reply_memory_settings s ON s.user_id = r.user_id
    WHERE r.request_id = NEW.output_id AND NEW.comment <> ''
      AND s.enabled = 1 AND s.learn_from_notes = 1;
END;

CREATE TRIGGER reply_memory_note_retract AFTER DELETE ON reply_memory_note_evidence
BEGIN
    DELETE FROM reply_memory_preferences
    WHERE user_id = OLD.user_id AND id LIKE 'note-%' AND source = 'learned'
      AND EXISTS (SELECT 1 FROM json_each(supporting_outputs) WHERE value = OLD.revision);
END;
