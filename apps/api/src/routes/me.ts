import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { requestAccountDeletion, processAccountDeletion } from "../services/deletion";

export const meRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

meRoute.get("/api/me/export", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const [user, preferences, voiceProfile, usage, memorySettings, memories, replyFeedback] = db ? await Promise.all([
    db.prepare(`SELECT id, email, plan, created_at, updated_at FROM users WHERE id = ?`).bind(userId).first(),
    db.prepare(`SELECT tone, style, length, allow_emoji, use_my_voice, tactic, pitch, spin, algo_mode, human_tone, context_aware, auto_start, reply_mode, updated_at FROM user_preferences WHERE user_id = ?`).bind(userId).first(),
    db.prepare(`SELECT profile_markdown, custom_guidance, updated_at FROM voice_profiles WHERE user_id = ?`).bind(userId).first(),
    db.prepare(`SELECT date_utc, generation_count, refine_count, voice_analysis_count FROM daily_usage WHERE user_id = ? ORDER BY date_utc`).bind(userId).all(),
    db.prepare("SELECT enabled, learn_from_notes FROM reply_memory_settings WHERE user_id = ?").bind(userId).first<{ enabled: number; learn_from_notes?: number }>(),
    db.prepare("SELECT id, preference, source, updated_at FROM reply_memory_preferences WHERE user_id = ? ORDER BY updated_at DESC").bind(userId).all(),
    db.prepare(`SELECT f.output_id, r.output_feature, f.rating, f.reasons, f.comment, f.created_at, f.updated_at
      FROM reply_feedback f JOIN usage_requests r ON r.request_id = f.output_id
      WHERE r.user_id = ? ORDER BY f.created_at`).bind(userId).all<{ reasons: string }>(),
  ]) : [null, null, null, { results: [] }, null, { results: [] }, { results: [] }];
  const billingRecords = db ? await db.prepare(`SELECT environment,subscription_id,product_id,status,cancel_at_next_billing_date,current_period_start,current_period_end,past_due_ends_at FROM subscriptions WHERE user_id=?`).bind(userId).all() : {results:[]};
  const deletion = db ? await db.prepare(`SELECT status,created_at,completed_at FROM account_deletions WHERE user_id=?`).bind(userId).first() : null;
  c.header("Cache-Control", "no-store");
  c.header("Content-Disposition", `attachment; filename="onereply-data-${new Date().toISOString().slice(0, 10)}.json"`);
  return c.json({
    exportedAt: new Date().toISOString(),
    account: { user, clerkEmail: c.get("userEmail") || null },
    preferences,
    voiceProfile,
    usage: usage.results || [],
    billing: billingRecords.results,
    deletion,
    replyMemory: {
      enabled: memorySettings?.enabled === 1,
      learnFromNotes: memorySettings?.learn_from_notes === 1,
      preferences: memories.results,
    },
    replyFeedback: replyFeedback.results.map(row => ({ ...row, reasons: JSON.parse(row.reasons) })),
  });
});

meRoute.get("/api/me", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const userEmail = c.get("userEmail");
  const userPlan = c.get("userPlan") || "free";
  const db = c.env.DB;

  let createdAt = Math.floor(Date.now() / 1000);
  if (db) {
    const row: any = await db
      .prepare(`SELECT created_at FROM users WHERE id = ?`)
      .bind(userId)
      .first();

    if (row?.created_at) {
      createdAt = row.created_at;
    }
  }

  const isGuest = userId.startsWith("guest_") || userId === "user_dev_guest";

  return c.json({
    id: isGuest ? "guest" : userId,
    email: userEmail || null,
    plan: userPlan,
    isGuest,
    createdAt: new Date(createdAt * 1000).toISOString(),
  });
});

meRoute.delete("/api/me", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!db || !c.env.CLERK_SECRET_KEY) {
    return c.json({ error: "Account deletion is temporarily unavailable. Contact support." }, 503);
  }

  await requestAccountDeletion(c.env, userId);
  const task = processAccountDeletion(c.env, userId);
  const execution = c.get("executionCtx");
  if (execution) execution.waitUntil(task);
  else await task;
  return c.json({ success: true, status: "pending", message: "Account access has been revoked. Billing and identity cleanup will continue automatically." }, 202);
});
