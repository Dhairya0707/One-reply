import { HTTPException } from "hono/http-exception";
import type { Bindings, OperationType } from "../types.js";

export type PlanKey = "free" | "pro";
export type AccountStatus = "active" | "suspended" | "deleted";

export interface OperationQuota {
  baseLimit: number;
  overrideLimit: number | null;
  bonus: number;
  effectiveLimit: number;
  used: number;
  reserved: number;
  remaining: number;
  disabled: boolean;
}

export interface ActiveGrantInfo {
  id: string;
  planKey: PlanKey;
  startsAt: number;
  expiresAt: number | null;
  reason: string;
}

export interface ResolvedEntitlements {
  userId: string;
  status: AccountStatus;
  basePlan: PlanKey;
  effectivePlan: PlanKey;
  publicPlanName: string;
  accessSource: "subscription" | "legacy_plan" | "complimentary_grant" | "suspended" | "deleted";
  policyVersion: number;
  dateUtc: string;
  resetAt: string;
  features: {
    voiceStudio: boolean;
    refinements: boolean;
  };
  limits: {
    generation: OperationQuota;
    refine: OperationQuota;
    voice_analysis: OperationQuota;
  };
  activeGrant: ActiveGrantInfo | null;
}

export function getUtcDateAndReset(nowMs: number = Date.now()): {
  dateUtc: string;
  resetAt: string;
  nowSec: number;
} {
  const d = new Date(nowMs);
  const dateUtc = d.toISOString().slice(0, 10);
  const nextMidnight = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0));
  return {
    dateUtc,
    resetAt: nextMidnight.toISOString().replace(".000Z", "Z"),
    nowSec: Math.floor(nowMs / 1000),
  };
}

function defaultLimitsForPlan(plan: PlanKey, env?: Partial<Bindings>) {
  const freeGen = Math.max(0, Number.parseInt(env?.FREE_DAILY_LIMIT || "20", 10) || 20);
  const proGen = Math.max(0, Number.parseInt(env?.PRO_DAILY_LIMIT || "500", 10) || 500);
  if (plan === "pro") {
    return {
      publicName: "Creator",
      generation: proGen,
      refine: proGen * 5,
      voice_analysis: 25,
      allowVoiceStudio: true,
      allowRefinements: true,
      version: 1,
    };
  }
  return {
    publicName: "Free",
    generation: freeGen,
    refine: freeGen * 5,
    voice_analysis: 5,
    allowVoiceStudio: true,
    allowRefinements: true,
    version: 1,
  };
}

export async function resolveEntitlements(
  db: D1Database,
  userId: string,
  nowMs: number = Date.now(),
  env?: Partial<Bindings>
): Promise<ResolvedEntitlements> {
  const { dateUtc, resetAt, nowSec } = getUtcDateAndReset(nowMs);
  const strict = env?.ENVIRONMENT !== "development" && env?.ENVIRONMENT !== "test";
  const unavailable = () => { throw new HTTPException(503, { message: "Account access is temporarily unavailable" }); };
  const scope = [env?.DODO_PAYMENTS_ENVIRONMENT, env?.DODO_BUSINESS_ID, env?.DODO_CREATOR_PRODUCT_ID];
  const hasScope = scope.some(Boolean);
  if ((hasScope || env?.DODO_BILLING_ENABLED === "true") && !scope.every(Boolean)) unavailable();

  const nowIso = new Date(nowMs).toISOString();

  // Run independent per-user D1 reads in parallel to avoid sequential round-trips.
  const [userRow, subscribed, activeGrant, overrides, bonuses, usageRow] = await Promise.all([
    db
      .prepare("SELECT id, plan, status FROM users WHERE id = ?")
      .bind(userId)
      .first<{ id: string; plan: string; status?: string }>(),
    (async () => {
      if (!hasScope) return false;
      try {
        const paid = await db.prepare(`SELECT 1 AS present FROM subscriptions WHERE user_id=?
          AND environment=? AND business_id=? AND product_id=?
          AND ((status='active' AND (current_period_end IS NULL OR julianday(current_period_end) > julianday(?)))
            OR (status IN ('cancelled','expired') AND current_period_end IS NOT NULL AND julianday(current_period_end) > julianday(?))
            OR (status='past_due' AND past_due_ends_at IS NOT NULL AND julianday(past_due_ends_at) > julianday(?)))
          LIMIT 1`)
          .bind(userId, env!.DODO_PAYMENTS_ENVIRONMENT!, env!.DODO_BUSINESS_ID!, env!.DODO_CREATOR_PRODUCT_ID!, nowIso, nowIso, nowIso)
          .first<{ present: number }>();
        return !!paid;
      } catch {
        if (strict) unavailable();
        // Pre-billing test database compatibility. Production migration must be applied before billing is enabled.
        return false;
      }
    })(),
    (async (): Promise<ActiveGrantInfo | null> => {
      try {
        const grantRow = await db
          .prepare(
            `SELECT id, plan_key, starts_at, expires_at, reason
             FROM user_access_grants
             WHERE user_id = ?
               AND revoked_at IS NULL
               AND starts_at <= ?
               AND (expires_at IS NULL OR expires_at > ?)
             ORDER BY CASE WHEN plan_key = 'pro' THEN 1 ELSE 0 END DESC, created_at DESC
             LIMIT 1`
          )
          .bind(userId, nowSec, nowSec)
          .first<{
            id: string;
            plan_key: string;
            starts_at: number;
            expires_at: number | null;
            reason: string;
          }>();
        if (!grantRow) return null;
        return {
          id: grantRow.id,
          planKey: grantRow.plan_key === "pro" ? "pro" : "free",
          startsAt: grantRow.starts_at,
          expiresAt: grantRow.expires_at,
          reason: grantRow.reason,
        };
      } catch {
        if (strict) unavailable();
        // Table may not exist in minimal unit-test mocks
        return null;
      }
    })(),
    (async () => {
      try {
        return await db
          .prepare(
            `SELECT generation_daily_limit, refine_daily_limit, voice_analysis_daily_limit
             FROM user_limit_overrides
             WHERE user_id = ? AND (expires_at IS NULL OR expires_at > ?)`
          )
          .bind(userId, nowSec)
          .first<{
            generation_daily_limit: number | null;
            refine_daily_limit: number | null;
            voice_analysis_daily_limit: number | null;
          }>();
      } catch {
        if (strict) unavailable();
        // Ignore in minimal mocks
        return null;
      }
    })(),
    (async () => {
      const totals: Record<OperationType, number> = {
        generation: 0,
        refine: 0,
        voice_analysis: 0,
      };
      try {
        const adjRows = await db
          .prepare(
            `SELECT operation, COALESCE(SUM(amount), 0) AS total
             FROM quota_adjustments
             WHERE user_id = ?
               AND date_utc = ?
               AND reversed_at IS NULL
               AND (expires_at IS NULL OR expires_at > ?)
             GROUP BY operation`
          )
          .bind(userId, dateUtc, nowSec)
          .all<{ operation: string; total: number }>();
        for (const row of adjRows.results ?? []) {
          if (row.operation === "generation" || row.operation === "refine" || row.operation === "voice_analysis") {
            totals[row.operation] = Math.max(0, Number(row.total) || 0);
          }
        }
      } catch {
        if (strict) unavailable();
        // Ignore in minimal mocks
      }
      return totals;
    })(),
    db
      .prepare(
        `SELECT generation_count, refine_count, voice_analysis_count,
                generation_reserved, refine_reserved, voice_analysis_reserved
         FROM daily_usage
         WHERE user_id = ? AND date_utc = ?`
      )
      .bind(userId, dateUtc)
      .first<{
        generation_count?: number;
        refine_count?: number;
        voice_analysis_count?: number;
        generation_reserved?: number;
        refine_reserved?: number;
        voice_analysis_reserved?: number;
      }>(),
  ]);

  const status: AccountStatus =
    userRow?.status === "suspended"
      ? "suspended"
      : userRow?.status === "deleted"
        ? "deleted"
        : "active";

  const basePlan: PlanKey = userRow?.plan === "pro" || subscribed ? "pro" : "free";

  let effectivePlan: PlanKey = basePlan;
  let accessSource: ResolvedEntitlements["accessSource"] = subscribed ? "subscription" : "legacy_plan";

  if (activeGrant && activeGrant.planKey === "pro" && basePlan !== "pro") {
    effectivePlan = "pro";
    accessSource = "complimentary_grant";
  }
  if (subscribed) accessSource = "subscription";

  if (status === "suspended") accessSource = "suspended";
  if (status === "deleted") accessSource = "deleted";

  // Load published plan policy
  let policy = defaultLimitsForPlan(effectivePlan, env);
  try {
    const policyRow = await db
      .prepare(
        `SELECT version, public_name, generation_daily_limit, refine_daily_limit,
                voice_analysis_daily_limit, allow_voice_studio, allow_refinements
         FROM plan_policies
         WHERE plan_key = ? AND effective_from <= ?
         ORDER BY effective_from DESC, version DESC
         LIMIT 1`
      )
      .bind(effectivePlan, nowSec)
      .first<{
        version: number;
        public_name: string;
        generation_daily_limit: number;
        refine_daily_limit: number;
        voice_analysis_daily_limit: number;
        allow_voice_studio: number;
        allow_refinements: number;
      }>();

    if (policyRow) {
      policy = {
        publicName: policyRow.public_name,
        generation: policyRow.generation_daily_limit,
        refine: policyRow.refine_daily_limit,
        voice_analysis: policyRow.voice_analysis_daily_limit,
        allowVoiceStudio: policyRow.allow_voice_studio === 1,
        allowRefinements: policyRow.allow_refinements === 1,
        version: policyRow.version,
      };
    }
  } catch {
    if (strict) unavailable();
    // Fallback to defaults in minimal unit-test mocks
  }

  const buildOpQuota = (
    baseLimit: number,
    overrideLimit: number | null | undefined,
    bonus: number,
    used: number,
    reserved: number
  ): OperationQuota => {
    const normalizedOverride =
      overrideLimit === null || overrideLimit === undefined ? null : Math.max(0, overrideLimit);
    const effectiveBase = normalizedOverride !== null ? normalizedOverride : baseLimit;
    const disabled = status !== "active" || effectiveBase === 0;
    const effectiveLimit = disabled ? 0 : effectiveBase + bonus;
    const remaining = disabled ? 0 : Math.max(0, effectiveLimit - used - reserved);
    return {
      baseLimit,
      overrideLimit: normalizedOverride,
      bonus: disabled ? 0 : bonus,
      effectiveLimit,
      used,
      reserved,
      remaining,
      disabled,
    };
  };

  return {
    userId,
    status,
    basePlan,
    effectivePlan,
    publicPlanName: policy.publicName,
    accessSource,
    policyVersion: policy.version,
    dateUtc,
    resetAt,
    features: {
      voiceStudio: status === "active" && policy.allowVoiceStudio,
      refinements: status === "active" && policy.allowRefinements,
    },
    limits: {
      generation: buildOpQuota(
        policy.generation,
        overrides?.generation_daily_limit,
        bonuses.generation,
        usageRow?.generation_count ?? 0,
        usageRow?.generation_reserved ?? 0
      ),
      refine: buildOpQuota(
        policy.refine,
        overrides?.refine_daily_limit,
        bonuses.refine,
        usageRow?.refine_count ?? 0,
        usageRow?.refine_reserved ?? 0
      ),
      voice_analysis: buildOpQuota(
        policy.voice_analysis,
        overrides?.voice_analysis_daily_limit,
        bonuses.voice_analysis,
        usageRow?.voice_analysis_count ?? 0,
        usageRow?.voice_analysis_reserved ?? 0
      ),
    },
    activeGrant,
  };
}
