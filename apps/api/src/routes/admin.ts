import { getReplyFeedbackReport } from "../services/reply-feedback-report";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { createClerkClient } from "@clerk/backend";
import { verifyToken } from "@clerk/backend";
import type { Bindings, Variables } from "../types";
import { adminAuth } from "../middleware/adminAuth";
import { constantTimeEqual, signAdminToken } from "../services/adminToken";
import { getUtcDateAndReset, resolveEntitlements } from "../services/entitlements";
import { getAdminObservability } from "../services/adminObservability";
import { isCheckoutAvailable } from "./billing";

export const adminRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

adminRoute.use("/api/admin/*", async (c, next) => {
  if (c.req.path === "/api/admin/bootstrap" || c.req.path === "/api/admin/auth/login") {
    return next();
  }
  return adminAuth(c, next);
});

const loginSchema = z.object({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(500),
});

adminRoute.post("/api/admin/auth/login", zValidator("json", loginSchema), async (c) => {
  const expectedUser = c.env.ADMIN_USERNAME;
  const expectedPass = c.env.ADMIN_PASSWORD;
  const tokenSecret = c.env.ADMIN_TOKEN_SECRET;

  if (!expectedUser || !expectedPass || !tokenSecret) {
    return c.json({ error: "Static admin authentication is not configured" }, 503);
  }

  const { username, password } = c.req.valid("json");
  const userMatch = constantTimeEqual(username.trim(), expectedUser);
  const passMatch = constantTimeEqual(password, expectedPass);

  if (!userMatch || !passMatch) {
    return c.json({ error: "Invalid username or password" }, 401);
  }

  const { token, expiresAt } = await signAdminToken(expectedUser, tokenSecret);
  return c.json({
    token,
    expiresAt,
    user: {
      userId: `admin:${expectedUser}`,
      username: expectedUser,
      role: "owner",
    },
  });
});

function auditId(): string {
  return `aud_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

adminRoute.get("/api/admin/me", async (c) => {
  return c.json({
    userId: c.get("userId"),
    role: c.get("adminRole") || "owner",
  });
});

// Bootstrap only identities explicitly listed in the deployment secret.
adminRoute.post("/api/admin/bootstrap", async (c) => {
  const authHeader = c.req.header("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const secretKey = c.env.CLERK_SECRET_KEY;
  if (!token || !secretKey || token.startsWith("onereply_ext_") || token.startsWith("guest_")) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  let userId: string;
  try {
    const payload = await verifyToken(token, { secretKey });
    if (!payload.sub) return c.json({ error: "Unauthorized" }, 401);
    userId = payload.sub;
  } catch {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const bootstrapIds = (c.env.ADMIN_BOOTSTRAP_USER_IDS || "").split(",").map((id) => id.trim()).filter(Boolean);
  if (!bootstrapIds.includes(userId)) return c.json({ error: "Forbidden" }, 403);
  await c.env.DB.prepare(
    `INSERT INTO admin_memberships (user_id, role, enabled, version)
     VALUES (?, 'owner', 1, 1) ON CONFLICT(user_id) DO NOTHING`
  ).bind(userId).run();
  return c.json({ success: true });
});

adminRoute.get("/api/admin/overview", async (c) => {
  const db = c.env.DB;
  const { dateUtc } = getUtcDateAndReset();
  const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 86400;

  const [usersAgg, active7d, todayUsage, todayFailures] = await Promise.all([
    db
      .prepare(
        `SELECT
           COUNT(*) AS total_users,
           SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_status,
           SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users,
           SUM(CASE WHEN plan = 'free' AND status != 'deleted' THEN 1 ELSE 0 END) AS free_users,
           SUM(CASE WHEN plan = 'pro' AND status != 'deleted' THEN 1 ELSE 0 END) AS pro_users
         FROM users`
      )
      .first<Record<string, number>>(),
    db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE last_seen_at >= ? AND status = 'active'")
      .bind(sevenDaysAgo)
      .first<{ count: number }>(),
    db
      .prepare(
        `SELECT
           COALESCE(SUM(generation_count), 0) AS generations,
           COALESCE(SUM(refine_count), 0) AS refinements,
           COALESCE(SUM(voice_analysis_count), 0) AS voice_analyses
         FROM daily_usage WHERE date_utc = ?`
      )
      .bind(dateUtc)
      .first<Record<string, number>>(),
    db
      .prepare(
        `SELECT COUNT(*) AS failed_requests
         FROM usage_requests
         WHERE admitted_date_utc = ? AND status = 'failed'`
      )
      .bind(dateUtc)
      .first<{ failed_requests: number }>(),
  ]);

  return c.json({
    dateUtc,
    accounts: {
      total: usersAgg?.total_users ?? 0,
      activeStatus: usersAgg?.active_status ?? 0,
      suspended: usersAgg?.suspended_users ?? 0,
      free: usersAgg?.free_users ?? 0,
      creator: usersAgg?.pro_users ?? 0,
      active7d: active7d?.count ?? 0,
    },
    todayUsage: {
      generations: todayUsage?.generations ?? 0,
      refinements: todayUsage?.refinements ?? 0,
      voiceAnalyses: todayUsage?.voice_analyses ?? 0,
      failedRequests: todayFailures?.failed_requests ?? 0,
    },
  });
});

adminRoute.get("/api/admin/observability", async (c) => {
  const rawHours = Number.parseInt(c.req.query("hours") || "24", 10);
  const windowHours = rawHours === 168 ? 168 : 24;
  const probeGroq = c.req.query("probeGroq") === "1";
  const payload = await getAdminObservability(c.env, windowHours, probeGroq);
  const replyFeedback = await getReplyFeedbackReport(c.env.DB, Math.floor(Date.now() / 1000) - windowHours * 3600)
    .catch(() => null);
  return c.json({ ...payload, replyFeedback });
});

adminRoute.get("/api/admin/users", async (c) => {
  const db = c.env.DB;
  const search = (c.req.query("q") || "").trim();
  const status = (c.req.query("status") || "").trim();
  const plan = (c.req.query("plan") || "").trim();
  const limit = Math.min(100, Math.max(1, Number.parseInt(c.req.query("limit") || "25", 10) || 25));
  const offset = Math.max(0, Number.parseInt(c.req.query("offset") || "0", 10) || 0);

  const where: string[] = [];
  const params: unknown[] = [];

  if (search) {
    where.push("(id LIKE ? OR email LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status === "active" || status === "suspended" || status === "deleted") {
    where.push("status = ?");
    params.push(status);
  }
  if (plan === "free" || plan === "pro") {
    where.push("plan = ?");
    params.push(plan);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const rows = await db
    .prepare(
      `SELECT id, email, plan, status, last_seen_at, created_at, updated_at
       FROM users ${whereSql}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(...params, limit, offset)
    .all();

  const totalRow = await db
    .prepare(`SELECT COUNT(*) AS total FROM users ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>();

  return c.json({
    users: rows.results ?? [],
    total: totalRow?.total ?? 0,
    limit,
    offset,
  });
});

adminRoute.get("/api/admin/users/:id", async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");

  let user: any = await db
    .prepare(
      `SELECT id, email, plan, status, last_seen_at, deleted_at, ext_token_version, ext_token_min_iat, created_at, updated_at
       FROM users WHERE id = ?`
    )
    .bind(targetUserId)
    .first();

  if (!user) {
    return c.json({ error: "User not found" }, 404);
  }

  // Backfill email from Clerk if missing in D1
  if (!user.email && c.env.CLERK_SECRET_KEY && !targetUserId.startsWith("guest_")) {
    try {
      const clerk = createClerkClient({ secretKey: c.env.CLERK_SECRET_KEY });
      const clerkUser = await clerk.users.getUser(targetUserId);
      const primaryEmail =
        clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
        clerkUser.emailAddresses[0]?.emailAddress ||
        null;
      if (primaryEmail) {
        await db.prepare("UPDATE users SET email = ? WHERE id = ?").bind(primaryEmail, targetUserId).run();
        user = { ...user, email: primaryEmail };
      }
    } catch {
      // Non-fatal if user doesn't exist in Clerk (e.g. test user)
    }
  }

  const [entitlements, recentUsage, grants, notes] = await Promise.all([
    resolveEntitlements(db, targetUserId, Date.now(), c.env),
    db
      .prepare(
        `SELECT date_utc, generation_count, refine_count, voice_analysis_count
         FROM daily_usage WHERE user_id = ?
         ORDER BY date_utc DESC LIMIT 14`
      )
      .bind(targetUserId)
      .all(),
    db
      .prepare(
        `SELECT id, plan_key, starts_at, expires_at, revoked_at, reason, created_by, created_at
         FROM user_access_grants WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 20`
      )
      .bind(targetUserId)
      .all(),
    db
      .prepare(
        `SELECT id, author_user_id, note, created_at
         FROM admin_notes WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 20`
      )
      .bind(targetUserId)
      .all(),
  ]);

  return c.json({
    user,
    entitlements,
    recentUsage: recentUsage.results ?? [],
    grants: grants.results ?? [],
    notes: notes.results ?? [],
  });
});

adminRoute.post("/api/admin/users/sync-clerk", async (c) => {
  const db = c.env.DB;
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;

  if (!c.env.CLERK_SECRET_KEY) {
    return c.json({ error: "CLERK_SECRET_KEY is not configured" }, 503);
  }

  const clerk = createClerkClient({ secretKey: c.env.CLERK_SECRET_KEY });
  const list = await clerk.users.getUserList({ limit: 100 });
  let synced = 0;

  for (const cu of list.data) {
    const email =
      cu.emailAddresses.find((e) => e.id === cu.primaryEmailAddressId)?.emailAddress ||
      cu.emailAddresses[0]?.emailAddress ||
      null;
    await db
      .prepare(
        `INSERT INTO users (id, email, plan, status, created_at, updated_at)
         VALUES (?, ?, 'free', 'active', ?, unixepoch())
         ON CONFLICT(id) DO UPDATE SET
           email = COALESCE(excluded.email, users.email),
           updated_at = unixepoch()
         WHERE users.status != 'deleted'`
      )
      .bind(cu.id, email, Math.floor((cu.createdAt || Date.now()) / 1000))
      .run();
    synced++;
  }

  await db
    .prepare(
      `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
       VALUES (?, ?, NULL, 'sync_clerk_users', 'Owner triggered Clerk user sync', NULL, ?, ?)`
    )
    .bind(auditId(), actorUserId, JSON.stringify({ synced }), requestId)
    .run();

  return c.json({ success: true, synced });
});

const limitsSchema = z.object({
  generationDailyLimit: z.number().int().min(0).max(100000).nullable(),
  refineDailyLimit: z.number().int().min(0).max(500000).nullable(),
  voiceAnalysisDailyLimit: z.number().int().min(0).max(10000).nullable(),
  expiresAt: z.number().int().nullable().optional(),
  reason: z.string().max(500).optional().transform((v) => (v && v.trim().length >= 3 ? v.trim() : "Owner limit update")),
});

adminRoute.put("/api/admin/users/:id/limits", zValidator("json", limitsSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const body = c.req.valid("json");

  const before = await db
    .prepare("SELECT * FROM user_limit_overrides WHERE user_id = ?")
    .bind(targetUserId)
    .first();

  await db.batch([
    db
      .prepare(
        `INSERT INTO user_limit_overrides (
           user_id, generation_daily_limit, refine_daily_limit, voice_analysis_daily_limit,
           expires_at, version, updated_by, reason, updated_at
         ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, unixepoch())
         ON CONFLICT(user_id) DO UPDATE SET
           generation_daily_limit = excluded.generation_daily_limit,
           refine_daily_limit = excluded.refine_daily_limit,
           voice_analysis_daily_limit = excluded.voice_analysis_daily_limit,
           expires_at = excluded.expires_at,
           version = user_limit_overrides.version + 1,
           updated_by = excluded.updated_by,
           reason = excluded.reason,
           updated_at = unixepoch()`
      )
      .bind(
        targetUserId,
        body.generationDailyLimit,
        body.refineDailyLimit,
        body.voiceAnalysisDailyLimit,
        body.expiresAt ?? null,
        actorUserId,
        body.reason
      ),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'update_user_limits', ?, ?, ?, ?)`
      )
      .bind(
        auditId(),
        actorUserId,
        targetUserId,
        body.reason,
        before ? JSON.stringify(before) : null,
        JSON.stringify(body),
        requestId
      ),
  ]);

  const entitlements = await resolveEntitlements(db, targetUserId, Date.now(), c.env);
  return c.json({ success: true, entitlements });
});

const grantSchema = z.object({
  planKey: z.enum(["pro"]),
  expiresAt: z.number().int().nullable().optional(),
  reason: z.string().max(500).optional().transform((v) => (v && v.trim().length >= 3 ? v.trim() : "Owner complimentary grant")),
});

adminRoute.post("/api/admin/users/:id/grants", zValidator("json", grantSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const body = c.req.valid("json");
  const grantId = `grn_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;

  await db.batch([
    db
      .prepare(
        `INSERT INTO user_access_grants (id, user_id, plan_key, starts_at, expires_at, created_by, reason)
         VALUES (?, ?, ?, unixepoch(), ?, ?, ?)`
      )
      .bind(grantId, targetUserId, body.planKey, body.expiresAt ?? null, actorUserId, body.reason),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'grant_access', ?, NULL, ?, ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, body.reason, JSON.stringify({ grantId, ...body }), requestId),
  ]);

  const entitlements = await resolveEntitlements(db, targetUserId, Date.now(), c.env);
  return c.json({ success: true, grantId, entitlements });
});

const reasonSchema = z.object({
  reason: z.string().max(500).optional().transform((v) => (v && v.trim().length >= 3 ? v.trim() : "Owner admin action")),
});

adminRoute.post("/api/admin/users/:id/grants/:grantId/revoke", zValidator("json", reasonSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const grantId = c.req.param("grantId");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const { reason } = c.req.valid("json");

  await db.batch([
    db
      .prepare(
        `UPDATE user_access_grants
         SET revoked_at = unixepoch(), revoked_by = ?, revoke_reason = ?
         WHERE id = ? AND user_id = ? AND revoked_at IS NULL`
      )
      .bind(actorUserId, reason, grantId, targetUserId),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'revoke_grant', ?, ?, NULL, ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, reason, JSON.stringify({ grantId }), requestId),
  ]);

  const entitlements = await resolveEntitlements(db, targetUserId, Date.now(), c.env);
  return c.json({ success: true, entitlements });
});

const adjustmentSchema = z.object({
  operation: z.enum(["generation", "refine", "voice_analysis"]),
  amount: z.number().int().min(1).max(10000),
  reason: z.string().max(500).optional().transform((v) => (v && v.trim().length >= 3 ? v.trim() : "Owner daily bonus")),
});

adminRoute.post("/api/admin/users/:id/quota-adjustments", zValidator("json", adjustmentSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const idempotencyKey = c.req.header("Idempotency-Key") || `adj_${crypto.randomUUID()}`;
  const body = c.req.valid("json");
  const { dateUtc } = getUtcDateAndReset();
  const adjId = `adj_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;

  await db.batch([
    db
      .prepare(
        `INSERT INTO quota_adjustments (id, user_id, operation, amount, date_utc, idempotency_key, created_by, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(adjId, targetUserId, body.operation, body.amount, dateUtc, idempotencyKey, actorUserId, body.reason),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'add_quota_bonus', ?, NULL, ?, ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, body.reason, JSON.stringify({ adjId, dateUtc, ...body }), requestId),
  ]);

  const entitlements = await resolveEntitlements(db, targetUserId, Date.now(), c.env);
  return c.json({ success: true, adjustmentId: adjId, entitlements });
});

adminRoute.post("/api/admin/users/:id/suspend", zValidator("json", reasonSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const { reason } = c.req.valid("json");

  await db.batch([
    db.prepare("UPDATE users SET status = 'suspended', updated_at = unixepoch() WHERE id = ?").bind(targetUserId),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'suspend_user', ?, NULL, '{"status":"suspended"}', ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, reason, requestId),
  ]);

  return c.json({ success: true, status: "suspended" });
});

adminRoute.post("/api/admin/users/:id/reactivate", zValidator("json", reasonSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const { reason } = c.req.valid("json");

  await db.batch([
    db.prepare("UPDATE users SET status = 'active', updated_at = unixepoch() WHERE id = ?").bind(targetUserId),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'reactivate_user', ?, NULL, '{"status":"active"}', ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, reason, requestId),
  ]);

  return c.json({ success: true, status: "active" });
});

adminRoute.post("/api/admin/users/:id/revoke-extension-sessions", zValidator("json", reasonSchema), async (c) => {
  const db = c.env.DB;
  const targetUserId = c.req.param("id");
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const { reason } = c.req.valid("json");
  const nowSec = Math.floor(Date.now() / 1000);

  await db.batch([
    db
      .prepare(
        `UPDATE users
         SET ext_token_version = ext_token_version + 1,
             ext_token_min_iat = ?,
             updated_at = unixepoch()
         WHERE id = ?`
      )
      .bind(nowSec, targetUserId),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, ?, 'revoke_extension_sessions', ?, NULL, ?, ?)`
      )
      .bind(auditId(), actorUserId, targetUserId, reason, JSON.stringify({ extTokenMinIat: nowSec }), requestId),
  ]);

  return c.json({ success: true, extTokenMinIat: nowSec });
});

adminRoute.get("/api/admin/audit", async (c) => {
  const db = c.env.DB;
  const limit = Math.min(100, Math.max(1, Number.parseInt(c.req.query("limit") || "50", 10) || 50));
  const offset = Math.max(0, Number.parseInt(c.req.query("offset") || "0", 10) || 0);

  const rows = await db
    .prepare(
      `SELECT id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id, created_at
       FROM admin_audit_log
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(limit, offset)
    .all();

  return c.json({
    entries: rows.results ?? [],
    limit,
    offset,
  });
});

adminRoute.get("/api/admin/billing", async (c) => {
  const db = c.env.DB;
  let subscriptions: unknown[] = [];
  let webhookEvents: unknown[] = [];

  try {
    const subRows = await db
      .prepare(
        `SELECT s.subscription_id AS id, s.user_id, u.email,
                s.subscription_id AS provider_subscription_id,
                s.customer_id AS provider_customer_id,
                s.status, s.current_period_end,
                s.cancel_at_next_billing_date AS cancel_at_period_end,
                s.synced_at AS updated_at
         FROM subscriptions s
         LEFT JOIN users u ON u.id = s.user_id
         ORDER BY s.synced_at DESC
         LIMIT 50`
      )
      .all();
    subscriptions = subRows.results ?? [];
  } catch {
    // subscriptions table may not exist in minimal local DBs
  }

  try {
    const evtRows = await db
      .prepare(
        `SELECT id, source, event_id, event_type, status, attempts, last_error, received_at, processed_at
         FROM webhook_events
         ORDER BY received_at DESC
         LIMIT 50`
      )
      .all();
    webhookEvents = evtRows.results ?? [];
  } catch {
    // webhook_events table may not exist in minimal local DBs
  }

  return c.json({
    billingEnabled: isCheckoutAvailable(c.env),
    subscriptions,
    webhookEvents,
  });
});

adminRoute.get("/api/admin/plans", async (c) => {
  const db = c.env.DB;
  const rows = await db
    .prepare(
      `SELECT id, version, plan_key, public_name, generation_daily_limit, refine_daily_limit,
              voice_analysis_daily_limit, allow_voice_studio, allow_refinements, effective_from, published_by, created_at
       FROM plan_policies
       ORDER BY plan_key ASC, version DESC`
    )
    .all();

  return c.json({ policies: rows.results ?? [] });
});

const policySchema = z.object({
  generationDailyLimit: z.number().int().min(0).max(100000),
  refineDailyLimit: z.number().int().min(0).max(500000),
  voiceAnalysisDailyLimit: z.number().int().min(0).max(10000),
  allowVoiceStudio: z.boolean().default(true),
  allowRefinements: z.boolean().default(true),
  reason: z.string().max(500).optional().transform((v) => (v && v.trim().length >= 3 ? v.trim() : "Owner policy update")),
});

adminRoute.post("/api/admin/plans/:plan/policies", zValidator("json", policySchema), async (c) => {
  const db = c.env.DB;
  const planKey = c.req.param("plan");
  if (planKey !== "free" && planKey !== "pro") {
    return c.json({ error: "Invalid plan key" }, 400);
  }
  const actorUserId = c.get("userId");
  const requestId = c.get("requestId") || null;
  const body = c.req.valid("json");

  const latest = await db
    .prepare("SELECT MAX(version) AS max_ver FROM plan_policies WHERE plan_key = ?")
    .bind(planKey)
    .first<{ max_ver: number | null }>();

  const nextVersion = (latest?.max_ver ?? 0) + 1;
  const policyId = `pol_${planKey}_v${nextVersion}`;
  const publicName = planKey === "pro" ? "Creator" : "Free";

  await db.batch([
    db
      .prepare(
        `INSERT INTO plan_policies (
           id, version, plan_key, public_name,
           generation_daily_limit, refine_daily_limit, voice_analysis_daily_limit,
           allow_voice_studio, allow_refinements, effective_from, published_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, unixepoch(), ?)`
      )
      .bind(
        policyId,
        nextVersion,
        planKey,
        publicName,
        body.generationDailyLimit,
        body.refineDailyLimit,
        body.voiceAnalysisDailyLimit,
        body.allowVoiceStudio ? 1 : 0,
        body.allowRefinements ? 1 : 0,
        actorUserId
      ),
    db
      .prepare(
        `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
         VALUES (?, ?, NULL, 'publish_plan_policy', ?, NULL, ?, ?)`
      )
      .bind(auditId(), actorUserId, body.reason, JSON.stringify({ planKey, nextVersion, ...body }), requestId),
  ]);

  return c.json({ success: true, policyId, version: nextVersion });
});
