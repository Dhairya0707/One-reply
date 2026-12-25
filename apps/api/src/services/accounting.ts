import type { OperationType, Variables } from "../types.js";

function columnPair(operation: OperationType): { countCol: string; reservedCol: string } {
  if (operation === "refine") {
    return { countCol: "refine_count", reservedCol: "refine_reserved" };
  }
  if (operation === "voice_analysis") {
    return { countCol: "voice_analysis_count", reservedCol: "voice_analysis_reserved" };
  }
  return { countCol: "generation_count", reservedCol: "generation_reserved" };
}

export interface ReserveQuotaInput {
  requestId: string;
  userId: string;
  operation: OperationType;
  dateUtc: string;
  policyVersion: number;
  effectiveLimit: number;
  reservationTtlSec?: number;
  backendTraceId?: string | null;
}

export type ReserveQuotaResult =
  | { admitted: true; duplicate: false; status: "reserved" }
  | { admitted: false; duplicate: true; status: string }
  | { admitted: false; duplicate: false; reason: "quota_exceeded" };

export async function reserveQuota(
  db: D1Database,
  input: ReserveQuotaInput
): Promise<ReserveQuotaResult> {
  const existing = await db
    .prepare("SELECT status FROM usage_requests WHERE request_id = ?")
    .bind(input.requestId)
    .first<{ status: string }>();

  if (existing) {
    return { admitted: false, duplicate: true, status: existing.status };
  }

  const { countCol, reservedCol } = columnPair(input.operation);
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = nowSec + (input.reservationTtlSec ?? 120);

  // D1 batches are transactional: reservation and request ownership commit together.
  try {
    const results = await db.batch([
      db.prepare("INSERT OR IGNORE INTO daily_usage (user_id, date_utc) VALUES (?, ?)")
        .bind(input.userId, input.dateUtc),
      db.prepare(`UPDATE daily_usage SET ${reservedCol} = ${reservedCol} + 1
        WHERE user_id = ? AND date_utc = ? AND (${countCol} + ${reservedCol}) < ?`)
        .bind(input.userId, input.dateUtc, input.effectiveLimit),
      db.prepare(`INSERT INTO usage_requests (
        request_id,user_id,operation,admitted_date_utc,policy_version,status,
        reservation_expires_at,backend_trace_id,created_at
      ) SELECT ?,?,?,?,?,'reserved',?,?,? WHERE changes() = 1`)
        .bind(input.requestId,input.userId,input.operation,input.dateUtc,input.policyVersion,
          expiresAt,input.backendTraceId ?? null,nowSec),
    ]);
    if ((results[2]?.meta?.changes ?? 0) === 0) {
      return { admitted: false, duplicate: false, reason: "quota_exceeded" };
    }
  } catch (error) {
    // A concurrent admission with the same ID rolls back this entire batch.
    const duplicate = await db.prepare("SELECT status FROM usage_requests WHERE request_id = ?")
      .bind(input.requestId).first<{status:string}>();
    if (duplicate) return { admitted:false, duplicate:true, status:duplicate.status };
    throw error;
  }

  return { admitted: true, duplicate: false, status: "reserved" };
}

export async function settleQuotaSuccess(
  db: D1Database,
  requestId: string,
  userId: string,
  operation: OperationType,
  dateUtc: string,
  langfuseTraceId?: string | null,
  outputFeature?: "generate" | "refine" | "enhance",
  memoryExposure?: "applied" | "comparison" | null
): Promise<void> {
  const { countCol, reservedCol } = columnPair(operation);
  const nowSec = Math.floor(Date.now() / 1000);

  await db.batch([
    db.prepare(`UPDATE daily_usage SET ${countCol} = ${countCol} + 1,
        ${reservedCol} = MAX(0, ${reservedCol} - 1)
      WHERE user_id = ? AND date_utc = ? AND EXISTS (
        SELECT 1 FROM usage_requests WHERE request_id = ? AND user_id = ?
          AND operation = ? AND admitted_date_utc = ? AND status = 'reserved')`)
      .bind(userId,dateUtc,requestId,userId,operation,dateUtc),
    db.prepare(`UPDATE usage_requests SET status='succeeded',settled_at=?,
        langfuse_trace_id=COALESCE(?,langfuse_trace_id),output_feature=?,memory_exposure=?
      WHERE request_id=? AND user_id=? AND operation=? AND admitted_date_utc=? AND status='reserved'`)
      .bind(nowSec,langfuseTraceId ?? null,outputFeature ?? null,memoryExposure ?? null,requestId,userId,operation,dateUtc),
  ]);
}

export async function releaseQuotaFailure(
  db: D1Database,
  requestId: string,
  userId: string,
  operation: OperationType,
  dateUtc: string,
  failureCategory: string
): Promise<void> {
  const { reservedCol } = columnPair(operation);
  const nowSec = Math.floor(Date.now() / 1000);

  await db.batch([
    db.prepare(`UPDATE daily_usage SET ${reservedCol}=MAX(0,${reservedCol}-1)
      WHERE user_id=? AND date_utc=? AND EXISTS (
        SELECT 1 FROM usage_requests WHERE request_id=? AND user_id=?
          AND operation=? AND admitted_date_utc=? AND status='reserved')`)
      .bind(userId,dateUtc,requestId,userId,operation,dateUtc),
    db.prepare(`UPDATE usage_requests SET status='failed',failure_category=?,settled_at=?
      WHERE request_id=? AND user_id=? AND operation=? AND admitted_date_utc=? AND status='reserved'`)
      .bind(failureCategory,nowSec,requestId,userId,operation,dateUtc),
  ]);
}

export interface AiAttemptRecord {
  id: string;
  requestId: string;
  provider: "groq" | "nvidia" | "gemini";
  model: string;
  attemptOrder: number;
  outcome: "succeeded" | "failed" | "timeout";
  latencyMs: number;
  inputTokens?: number | null;
  outputTokens?: number | null;
  totalTokens?: number | null;
  estimatedCostUsd?: number | null;
  pricingVersion?: string | null;
  promptVersion?: string | null;
  observationId?: string | null;
}

export async function recordAiAttempt(db: D1Database, attempt: AiAttemptRecord): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO ai_attempts (
          id, request_id, provider, model, attempt_order, outcome, latency_ms,
          input_tokens, output_tokens, total_tokens, estimated_cost_usd,
          pricing_version, prompt_version, observation_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        attempt.id,
        attempt.requestId,
        attempt.provider,
        attempt.model,
        attempt.attemptOrder,
        attempt.outcome,
        attempt.latencyMs,
        attempt.inputTokens ?? null,
        attempt.outputTokens ?? null,
        attempt.totalTokens ?? null,
        attempt.estimatedCostUsd ?? null,
        attempt.pricingVersion ?? null,
        attempt.promptVersion ?? null,
        attempt.observationId ?? null
      )
      .run();
  } catch {
    // Best-effort attempt logging must not break request settlement
  }
}

export async function recordAiAttempts(
  db: D1Database | undefined,
  requestId: string,
  promptVersion: string,
  attempts: Array<{
    observationId: string;
    attemptOrder: number;
    provider: "groq" | "nvidia" | "gemini";
    model: string;
    outcome: "succeeded" | "failed" | "timeout";
    latencyMs: number;
    inputTokens?: number | null;
    outputTokens?: number | null;
    totalTokens?: number | null;
  }>
): Promise<void> {
  if (!db || !attempts.length) return;
  for (const attempt of attempts) {
    await recordAiAttempt(db, {
      id: crypto.randomUUID(),
      requestId,
      provider: attempt.provider,
      model: attempt.model,
      attemptOrder: attempt.attemptOrder,
      outcome: attempt.outcome,
      latencyMs: attempt.latencyMs,
      inputTokens: attempt.inputTokens ?? null,
      outputTokens: attempt.outputTokens ?? null,
      totalTokens: attempt.totalTokens ?? null,
      promptVersion,
      observationId: attempt.observationId,
    });
  }
}

// Quota settlement stays on the request path. Provider telemetry can finish
// after the response in Workers, while local callers can still await writes.
export async function logAiAttempts(
  ctx: Variables["executionCtx"],
  ...args: Parameters<typeof recordAiAttempts>
) {
  const work = recordAiAttempts(...args);
  if (ctx) ctx.waitUntil(work);
  else await work;
}
