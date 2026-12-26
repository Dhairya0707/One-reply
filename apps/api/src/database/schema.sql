-- OneReply Cloudflare D1 Production Schema
-- Canonical fresh-install schema (synced with migrations 0001 and 0002)

-- 1. Users table (synced from Clerk identity)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, -- Clerk User ID (e.g. user_2...)
    email TEXT,
    plan TEXT NOT NULL DEFAULT 'free', -- 'free' | 'pro'
    status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'suspended' | 'deleted'
    last_seen_at INTEGER,
    deleted_at INTEGER,
    ext_token_version INTEGER NOT NULL DEFAULT 1,
    ext_token_min_iat INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_users_status_plan_last_seen ON users(status, plan, last_seen_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. User writing & generation preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    tone TEXT NOT NULL DEFAULT 'Friendly',
    style TEXT NOT NULL DEFAULT 'Plain',
    length TEXT NOT NULL DEFAULT 'Short',
    allow_emoji INTEGER NOT NULL DEFAULT 1,
    use_my_voice INTEGER NOT NULL DEFAULT 1,
    tactic TEXT NOT NULL DEFAULT 'auto',
    pitch TEXT NOT NULL DEFAULT 'off',
    spin TEXT NOT NULL DEFAULT 'steady',
    algo_mode INTEGER NOT NULL DEFAULT 0,
    human_tone INTEGER NOT NULL DEFAULT 0,
    context_aware INTEGER NOT NULL DEFAULT 1,
    reply_mode TEXT NOT NULL DEFAULT 'manual' CHECK (reply_mode IN ('auto', 'manual')),
    auto_start INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 3. Stylometric voice profiles
CREATE TABLE IF NOT EXISTS voice_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    profile_markdown TEXT NOT NULL DEFAULT '',
    custom_guidance TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 4. Atomic daily generation limits & usage accounting
-- Reset tracked via date_utc (YYYY-MM-DD in UTC)
CREATE TABLE IF NOT EXISTS daily_usage (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date_utc TEXT NOT NULL, -- e.g. '2026-11-20'
    generation_count INTEGER NOT NULL DEFAULT 0,
    refine_count INTEGER NOT NULL DEFAULT 0,
    voice_analysis_count INTEGER NOT NULL DEFAULT 0,
    generation_reserved INTEGER NOT NULL DEFAULT 0,
    refine_reserved INTEGER NOT NULL DEFAULT 0,
    voice_analysis_reserved INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, date_utc)
);

CREATE INDEX IF NOT EXISTS idx_daily_usage_lookup ON daily_usage(user_id, date_utc);

-- 5. Admin memberships (strictly separated from product plan)
CREATE TABLE IF NOT EXISTS admin_memberships (
    user_id TEXT PRIMARY KEY,
    role TEXT NOT NULL DEFAULT 'owner', -- 'owner' | 'support'
    enabled INTEGER NOT NULL DEFAULT 1,
    version INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 6. Plan policies
CREATE TABLE IF NOT EXISTS plan_policies (
    id TEXT PRIMARY KEY,
    version INTEGER NOT NULL,
    plan_key TEXT NOT NULL,
    public_name TEXT NOT NULL,
    generation_daily_limit INTEGER NOT NULL,
    refine_daily_limit INTEGER NOT NULL,
    voice_analysis_daily_limit INTEGER NOT NULL,
    allow_voice_studio INTEGER NOT NULL DEFAULT 1,
    allow_refinements INTEGER NOT NULL DEFAULT 1,
    effective_from INTEGER NOT NULL DEFAULT (unixepoch()),
    published_by TEXT NOT NULL DEFAULT 'system_seed',
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    UNIQUE(plan_key, version)
);

CREATE INDEX IF NOT EXISTS idx_plan_policies_lookup ON plan_policies(plan_key, effective_from DESC, version DESC);

INSERT OR IGNORE INTO plan_policies (
    id, version, plan_key, public_name,
    generation_daily_limit, refine_daily_limit, voice_analysis_daily_limit,
    allow_voice_studio, allow_refinements, effective_from, published_by
) VALUES
    ('pol_free_v1', 1, 'free', 'Free', 20, 100, 5, 1, 1, 0, 'system_seed'),
    ('pol_pro_v1', 1, 'pro', 'Creator', 500, 2500, 25, 1, 1, 0, 'system_seed');

-- 7. Complimentary plan grants
CREATE TABLE IF NOT EXISTS user_access_grants (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    plan_key TEXT NOT NULL,
    starts_at INTEGER NOT NULL DEFAULT (unixepoch()),
    expires_at INTEGER,
    revoked_at INTEGER,
    revoked_by TEXT,
    revoke_reason TEXT,
    created_by TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_user_access_grants_active ON user_access_grants(user_id, revoked_at, starts_at, expires_at);

-- 8. Per-user absolute limit overrides
CREATE TABLE IF NOT EXISTS user_limit_overrides (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
    generation_daily_limit INTEGER,
    refine_daily_limit INTEGER,
    voice_analysis_daily_limit INTEGER,
    expires_at INTEGER,
    version INTEGER NOT NULL DEFAULT 1,
    updated_by TEXT NOT NULL,
    reason TEXT NOT NULL,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 9. Additive daily bonus quota adjustments
CREATE TABLE IF NOT EXISTS quota_adjustments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    operation TEXT NOT NULL,
    amount INTEGER NOT NULL,
    date_utc TEXT NOT NULL,
    expires_at INTEGER,
    idempotency_key TEXT UNIQUE,
    reversed_at INTEGER,
    reversed_by TEXT,
    reverse_reason TEXT,
    created_by TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_quota_adjustments_user_date ON quota_adjustments(user_id, date_utc, operation, reversed_at);

-- 10. Atomic usage requests & reservation lifecycle
CREATE TABLE IF NOT EXISTS usage_requests (
    request_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    admitted_date_utc TEXT NOT NULL,
    policy_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'reserved',
    failure_category TEXT,
    reservation_expires_at INTEGER NOT NULL,
    backend_trace_id TEXT,
    langfuse_trace_id TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    settled_at INTEGER,
    output_feature TEXT CHECK (output_feature IN ('generate', 'refine', 'enhance')),
    memory_exposure TEXT CHECK (memory_exposure IN ('applied', 'comparison'))
);

CREATE INDEX IF NOT EXISTS idx_usage_requests_user_date ON usage_requests(user_id, admitted_date_utc, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_requests_pending ON usage_requests(status, reservation_expires_at);

-- 11. AI provider attempts
CREATE TABLE IF NOT EXISTS ai_attempts (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES usage_requests(request_id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    attempt_order INTEGER NOT NULL,
    outcome TEXT NOT NULL,
    latency_ms INTEGER NOT NULL,
    input_tokens INTEGER,
    output_tokens INTEGER,
    total_tokens INTEGER,
    estimated_cost_usd REAL,
    pricing_version TEXT,
    prompt_version TEXT,
    observation_id TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_ai_attempts_request ON ai_attempts(request_id, attempt_order);

-- 12. Admin audit log
CREATE TABLE IF NOT EXISTS admin_audit_log (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT NOT NULL,
    target_user_id TEXT,
    action TEXT NOT NULL,
    reason TEXT NOT NULL,
    before_json TEXT,
    after_json TEXT,
    request_id TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_target ON admin_audit_log(target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_actor ON admin_audit_log(actor_user_id, created_at DESC);

-- 13. Admin support notes
CREATE TABLE IF NOT EXISTS admin_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    author_user_id TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_admin_notes_user ON admin_notes(user_id, created_at DESC);

-- 14. Webhook events
CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'received',
    attempts INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    received_at INTEGER NOT NULL DEFAULT (unixepoch()),
    processed_at INTEGER,
    UNIQUE(source, event_id)
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON webhook_events(status, received_at DESC);

ALTER TABLE webhook_events ADD COLUMN environment TEXT;
ALTER TABLE webhook_events ADD COLUMN business_id TEXT;
ALTER TABLE webhook_events ADD COLUMN resource_id TEXT;
ALTER TABLE webhook_events ADD COLUMN payload_json TEXT;
ALTER TABLE webhook_events ADD COLUMN next_attempt_at INTEGER NOT NULL DEFAULT (unixepoch());
CREATE INDEX IF NOT EXISTS idx_webhook_events_retry ON webhook_events(status, next_attempt_at);
ALTER TABLE webhook_events ADD COLUMN lease_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE webhook_events ADD COLUMN lease_token TEXT;
CREATE INDEX IF NOT EXISTS idx_webhook_events_drain ON webhook_events(source,status,next_attempt_at,lease_until,received_at);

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

CREATE TABLE IF NOT EXISTS reply_feedback (
    output_id TEXT PRIMARY KEY REFERENCES usage_requests(request_id) ON DELETE CASCADE,
    rating TEXT NOT NULL CHECK (rating IN ('up', 'down')),
    reasons TEXT NOT NULL DEFAULT '[]',
    comment TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS reply_memory_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
    evidence_after INTEGER NOT NULL DEFAULT 0,
    learn_from_notes INTEGER NOT NULL DEFAULT 0 CHECK (learn_from_notes IN (0, 1)),
    note_learning_version INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reply_memory_preferences (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    preference TEXT NOT NULL CHECK (length(preference) BETWEEN 1 AND 160),
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'learned')),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    supporting_outputs TEXT,
    PRIMARY KEY (user_id, id)
);

CREATE TABLE IF NOT EXISTS reply_memory_removals (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    preference_id TEXT NOT NULL,
    evidence_after INTEGER NOT NULL,
    PRIMARY KEY (user_id, preference_id)
);

CREATE INDEX IF NOT EXISTS idx_usage_requests_output_reporting
    ON usage_requests(settled_at, output_feature) WHERE output_feature IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reply_feedback_comment_retention
    ON reply_feedback(updated_at) WHERE comment <> '';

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


-- Immutable billing audit trail (0014_billing_audit_events.sql)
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
