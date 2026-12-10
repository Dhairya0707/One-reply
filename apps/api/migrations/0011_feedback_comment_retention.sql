CREATE INDEX IF NOT EXISTS idx_reply_feedback_comment_retention
    ON reply_feedback(updated_at) WHERE comment <> '';
