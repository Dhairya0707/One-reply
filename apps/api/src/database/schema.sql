-- OneReply Cloudflare D1 Production Schema
-- Minimal, atomic, high-performance table structures

-- 1. Users table (synced from Clerk identity)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, -- Clerk User ID (e.g. user_2...)
    email TEXT,
    plan TEXT NOT NULL DEFAULT 'free', -- 'free' | 'pro'
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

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
    PRIMARY KEY (user_id, date_utc)
);

-- Index for instant daily usage checks
CREATE INDEX IF NOT EXISTS idx_daily_usage_lookup 
ON daily_usage(user_id, date_utc);
