import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { createClerkClient } from "@clerk/backend";

export const meRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

meRoute.get("/api/me/export", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const [user, preferences, voiceProfile, usage] = db ? await Promise.all([
    db.prepare(`SELECT id, email, plan, created_at, updated_at FROM users WHERE id = ?`).bind(userId).first(),
    db.prepare(`SELECT tone, style, length, allow_emoji, use_my_voice, tactic, pitch, spin, algo_mode, human_tone, context_aware, updated_at FROM user_preferences WHERE user_id = ?`).bind(userId).first(),
    db.prepare(`SELECT profile_markdown, custom_guidance, updated_at FROM voice_profiles WHERE user_id = ?`).bind(userId).first(),
    db.prepare(`SELECT date_utc, generation_count, refine_count FROM daily_usage WHERE user_id = ? ORDER BY date_utc`).bind(userId).all(),
  ]) : [null, null, null, { results: [] }];
  c.header("Content-Disposition", `attachment; filename="onereply-data-${new Date().toISOString().slice(0, 10)}.json"`);
  return c.json({ exportedAt: new Date().toISOString(), account: { user, clerkEmail: c.get("userEmail") || null }, preferences, voiceProfile, usage: usage.results || [] });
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

  // Delete saved OneReply data explicitly, then remove the Clerk identity.
  await db.batch([
    db.prepare(`DELETE FROM user_preferences WHERE user_id = ?`).bind(userId),
    db.prepare(`DELETE FROM voice_profiles WHERE user_id = ?`).bind(userId),
    db.prepare(`DELETE FROM daily_usage WHERE user_id = ?`).bind(userId),
    db.prepare(`DELETE FROM users WHERE id = ?`).bind(userId),
  ]);
  await createClerkClient({ secretKey: c.env.CLERK_SECRET_KEY }).users.deleteUser(userId);

  return c.json({
    success: true,
    message: "OneReply data and the associated Clerk account were deleted. Extension-local data may need to be removed separately if the extension is not connected.",
  });
});
