import { Hono } from "hono";
import type { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { getUtcDateAndReset, resolveEntitlements } from "../services/entitlements";
import { isLiveWebSearchEnabled } from "../services/web-search";

export const usageRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

usageRoute.get("/api/usage", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan");
  const db = c.env.DB;

  if (!db) {
    if (c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
      return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
    }
    const { dateUtc, resetAt } = getUtcDateAndReset();
    const limit = userPlan === "pro" ? 500 : 20;
    const liveWebSearch = isLiveWebSearchEnabled(c.env);
    return c.json({
      dateUtc,
      generationCount: 0,
      refineCount: 0,
      voiceAnalysisCount: 0,
      limit,
      remaining: limit,
      plan: userPlan,
      isPro: userPlan === "pro",
      publicPlanName: userPlan === "pro" ? "Creator" : "Free",
      accessSource: "legacy_plan",
      status: "active",
      features: {
        voiceStudio: true,
        refinements: true,
        liveWebSearch,
      },
      resetAt,
    });
  }

  const entitlements = await resolveEntitlements(db, userId, Date.now(), c.env);
  const gen = entitlements.limits.generation;
  const ref = entitlements.limits.refine;
  const voice = entitlements.limits.voice_analysis;
  const liveWebSearch = isLiveWebSearchEnabled(c.env);

  return c.json({
    isGuest: userId.startsWith("guest_") || userId === "user_dev_guest",
    userEmail: c.get("userEmail") || null,
    dateUtc: entitlements.dateUtc,
    generationCount: gen.used,
    refineCount: ref.used,
    voiceAnalysisCount: voice.used,
    limit: gen.effectiveLimit,
    remaining: gen.remaining,
    plan: entitlements.effectivePlan,
    isPro: entitlements.effectivePlan === "pro",
    publicPlanName: entitlements.publicPlanName,
    accessSource: entitlements.accessSource,
    activeGrant: entitlements.activeGrant,
    status: entitlements.status,
    features: {
      ...entitlements.features,
      liveWebSearch,
    },
    limits: entitlements.limits,
    resetAt: entitlements.resetAt,
  });
});
