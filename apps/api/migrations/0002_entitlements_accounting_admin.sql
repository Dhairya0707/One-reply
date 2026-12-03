-- OneReply D1 Migration 0002: Entitlements, Atomic Accounting, Admin & Audit Foundation

-- 1. Extend users table for account status, activity tracking, and extension token revocation
ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN last_seen_at INTEGER;
ALTER TABLE users ADD COLUMN deleted_at INTEGER;
ALTER TABLE users ADD COLUMN ext_token_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN ext_token_min_iat INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_users_status_plan_last_seen ON users(status, plan, last_seen_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. Extend daily_usage for voice analysis and active reservations
ALTER TABLE daily_usage ADD COLUMN voice_analysis_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE daily_usage ADD COLUMN generation_reserved INTEGER NOT NULL DEFAULT 0;
ALTER TABLE daily_usage ADD COLUMN refine_reserved INTEGER NOT NULL DEFAULT 0;
ALTER TABLE daily_usage ADD COLUMN voice_analysis_reserved INTEGER NOT NULL DEFAULT 0;

-- 3. Admin memberships (strictly separated from product plan)
CREATE TABLE IF NOT EXISTS admin_memberships (
    user_id TEXT PRIMARY KEY,
    role TEXT NOT NULL DEFAULT 'owner', -- 'owner' | 'support'
    enabled INTEGER NOT NULL DEFAULT 1,
    version INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- 4. Plan policies (versioned, seeded with current Free & Creator/Pro defaults)
CREATE TABLE IF NOT EXISTS plan_policies (
    id TEXT PRIMARY KEY,
    version INTEGER NOT NULL,
    plan_key TEXT NOT NULL, -- 'free' | 'pro'
    public_name TEXT NOT NULL, -- 'Free' | 'Creator'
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

-- 5. Complimentary plan grants
CREATE TABLE IF NOT EXISTS user_access_grants (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    plan_key TEXT NOT NULL, -- 'pro'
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

-- 6. Per-user absolute limit overrides (NULL = inherit plan, 0 = disabled)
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

-- 7. Additive daily bonus quota adjustments
CREATE TABLE IF NOT EXISTS quota_adjustments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    operation TEXT NOT NULL, -- 'generation' | 'refine' | 'voice_analysis'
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

-- 8. Atomic usage requests & reservation lifecycle
CREATE TABLE IF NOT EXISTS usage_requests (
    request_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    operation TEXT NOT NULL, -- 'generation' | 'refine' | 'voice_analysis'
    admitted_date_utc TEXT NOT NULL,
    policy_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'reserved', -- 'reserved' | 'succeeded' | 'failed' | 'expired'
    failure_category TEXT,
    reservation_expires_at INTEGER NOT NULL,
    backend_trace_id TEXT,
    langfuse_trace_id TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    settled_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_usage_requests_user_date ON usage_requests(user_id, admitted_date_utc, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_requests_pending ON usage_requests(status, reservation_expires_at);

-- 9. AI provider attempts (metadata only, never prompt/reply content)
CREATE TABLE IF NOT EXISTS ai_attempts (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES usage_requests(request_id) ON DELETE CASCADE,
    provider TEXT NOT NULL, -- 'groq' | 'nvidia'
    model TEXT NOT NULL,
    attempt_order INTEGER NOT NULL,
    outcome TEXT NOT NULL, -- 'succeeded' | 'failed' | 'timeout'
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

-- 10. Admin audit log (immutable, retained across user deletion)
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

-- 11. Admin support notes (separate from user writing profile)
CREATE TABLE IF NOT EXISTS admin_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    author_user_id TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_admin_notes_user ON admin_notes(user_id, created_at DESC);

-- 12. Webhook events (Clerk / Billing deduplication & retry tracking)
CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL, -- 'clerk' | 'dodo'
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'received', -- 'received' | 'processed' | 'failed'
    attempts INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    received_at INTEGER NOT NULL DEFAULT (unixepoch()),
    processed_at INTEGER,
    UNIQUE(source, event_id)
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON webhook_events(status, received_at DESC);
