-- Existing accounts keep their chosen dials. New clients explicitly save their mode.
ALTER TABLE user_preferences ADD COLUMN reply_mode TEXT NOT NULL DEFAULT 'manual' CHECK (reply_mode IN ('auto', 'manual'));
