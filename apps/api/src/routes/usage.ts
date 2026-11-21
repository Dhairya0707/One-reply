import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";

export const usageRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

usageRoute.get("/api/usage", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const db = c.env.DB;

  const freeLimit = parseInt(c.env.FREE_DAILY_LIMIT || "20", 10);
  const proLimit = parseInt(c.env.PRO_DAILY_LIMIT || "500", 10);
  const dailyAllowance = userPlan === "pro" ? proLimit : freeLimit;

  const todayUtc = new Date().toISOString().slice(0, 10);

  let generationCount = 0;
  let refineCount = 0;

  if (db) {
    const row: any = await db
      .prepare(`SELECT generation_count, refine_count FROM daily_usage WHERE user_id = ? AND date_utc = ?`)
      .bind(userId, todayUtc)
      .first();

    if (row) {
      generationCount = row.generation_count || 0;
      refineCount = row.refine_count || 0;
    }
  }

  const remaining = Math.max(0, dailyAllowance - generationCount);
  const userEmail = c.get("userEmail");
  const isGuest = userId.startsWith("guest_") || userId === "user_dev_guest";

  return c.json({
    dateUtc: todayUtc,
    plan: userPlan,
    limit: dailyAllowance,
    generationCount,
    refineCount,
    remaining,
    isGuest,
    userEmail: isGuest ? null : (userEmail || null),
    userId: isGuest ? "guest" : userId,
    resetAt: `${todayUtc}T23:59:59Z`,
  });
});
