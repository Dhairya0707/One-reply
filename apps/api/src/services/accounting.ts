import type { OperationType } from "../types.js";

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

  const stmts = [
    db
      .prepare("INSERT OR IGNORE INTO daily_usage (user_id, date_utc) VALUES (?, ?)")
      .bind(input.userId, input.dateUtc),
    db
      .prepare(
        `UPDATE daily_usage
         SET ${reservedCol} = ${reservedCol} + 1
         WHERE user_id = ? AND date_utc = ?
           AND (${countCol} + ${reservedCol}) < ?`
      )
      .bind(input.userId, input.dateUtc, input.effectiveLimit),
  ];

  if (typeof db.batch === "function") {
    const batchResults = await db.batch(stmts);
    const updateChanges = batchResults[1]?.meta?.changes ?? 0;
    if (updateChanges === 0) {
      return { admitted: false, duplicate: false, reason: "quota_exceeded" };
    }
  } else {
    // Minimal unit-test mock fallback
    await stmts[0].run();
    await stmts[1].run();
  }

  try {
    const requestInsert = await db
      .prepare(
        `INSERT INTO usage_requests (
          request_id, user_id, operation, admitted_date_utc, policy_version,
          status, reservation_expires_at, backend_trace_id, created_at
        ) VALUES (?, ?, ?, ?, ?, 'reserved', ?, ?, ?)`
      )
      .bind(
        input.requestId,
        input.userId,
        input.operation,
        input.dateUtc,
        input.policyVersion,
        expiresAt,
        input.backendTraceId ?? null,
        nowSec
      )
      .run();
    if ((requestInsert.meta?.changes ?? 0) === 0) {
      await db.prepare(
        `UPDATE daily_usage SET ${reservedCol} = MAX(0, ${reservedCol} - 1)
         WHERE user_id = ? AND date_utc = ?`
      ).bind(input.userId, input.dateUtc).run();
      const existing = await db.prepare("SELECT status FROM usage_requests WHERE request_id = ?")
        .bind(input.requestId).first<{ status: string }>();
      return { admitted: false, duplicate: true, status: existing?.status || "unknown" };
    }
  } catch (err) {
    // Roll back reservation if inserting usage_requests failed
    await db
      .prepare(
        `UPDATE daily_usage
         SET ${reservedCol} = MAX(0, ${reservedCol} - 1)
         WHERE user_id = ? AND date_utc = ?`
      )
      .bind(input.userId, input.dateUtc)
      .run();
    throw err;
  }

  return { admitted: true, duplicate: false, status: "reserved" };
}

export async function settleQuotaSuccess(
  db: D1Database,
  requestId: string,
  userId: string,
  operation: OperationType,
  dateUtc: string,
  langfuseTraceId?: string | null
): Promise<void> {
  const { countCol, reservedCol } = columnPair(operation);
  const nowSec = Math.floor(Date.now() / 1000);

  const statements = [
    db.prepare(
      `UPDATE usage_requests
       SET status = 'succeeded',
           settled_at = ?,
           langfuse_trace_id = COALESCE(?, langfuse_trace_id)
       WHERE request_id = ? AND status = 'reserved'`
    )
    .bind(nowSec, langfuseTraceId ?? null, requestId),
    db.prepare(
        `UPDATE daily_usage
         SET ${countCol} = ${countCol} + 1,
             ${reservedCol} = MAX(0, ${reservedCol} - 1)
         WHERE user_id = ? AND date_utc = ?`
      ).bind(userId, dateUtc),
  ];
  if (typeof db.batch === "function") await db.batch(statements);
  else for (const statement of statements) await statement.run();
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

  const statements = [
    db.prepare(
      `UPDATE usage_requests
       SET status = 'failed',
           failure_category = ?,
           settled_at = ?
       WHERE request_id = ? AND status = 'reserved'`
    )
    .bind(failureCategory, nowSec, requestId),
    db.prepare(
        `UPDATE daily_usage
         SET ${reservedCol} = MAX(0, ${reservedCol} - 1)
         WHERE user_id = ? AND date_utc = ?`
      ).bind(userId, dateUtc),
  ];
  if (typeof db.batch === "function") await db.batch(statements);
  else for (const statement of statements) await statement.run();
}

export interface AiAttemptRecord {
  id: string;
  requestId: string;
  provider: "groq" | "nvidia";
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
