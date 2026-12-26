import { logStructured } from "./observability";

export type BillingEventSource = "checkout" | "portal" | "webhook" | "admin" | "system";
export type BillingEventStatus = "info" | "succeeded" | "failed" | "ignored" | "blocked";

export interface RecordBillingEventInput {
  db?: D1Database;
  level?: "info" | "warn" | "error";
  userId?: string | null;
  eventType: string;
  source: BillingEventSource;
  status: BillingEventStatus;
  environment?: string | null;
  subscriptionId?: string | null;
  customerId?: string | null;
  attemptId?: string | null;
  webhookEventId?: string | null;
  message?: string | null;
  metadata?: Record<string, unknown> | null;
  requestId?: string | null;
}

export interface ActivePaidSubscriptionInfo {
  subscription_id: string;
  customer_id: string;
  product_id: string;
  status: string;
  cancel_at_next_billing_date: number;
  current_period_start: string | null;
  current_period_end: string | null;
  past_due_ends_at: string | null;
  environment: string;
  business_id: string;
}

export async function recordBillingEvent(input: RecordBillingEventInput): Promise<void> {
  const id = `bil_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const level =
    input.level ??
    (input.status === "failed" ? "error" : input.status === "blocked" || input.status === "ignored" ? "warn" : "info");

  logStructured(level, `billing_${input.eventType.replace(/[^a-zA-Z0-9_]+/g, "_")}`, {
    billingEventId: id,
    eventType: input.eventType,
    source: input.source,
    status: input.status,
    environment: input.environment ?? null,
    userId: input.userId ?? null,
    subscriptionId: input.subscriptionId ?? null,
    customerId: input.customerId ?? null,
    attemptId: input.attemptId ?? null,
    webhookEventId: input.webhookEventId ?? null,
    message: input.message ?? null,
    requestId: input.requestId ?? null,
  });

  if (!input.db) return;

  try {
    await input.db
      .prepare(
        `INSERT INTO billing_events (
          id, user_id, event_type, source, status, environment,
          subscription_id, customer_id, attempt_id, webhook_event_id,
          message, metadata_json, request_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.userId ?? null,
        input.eventType,
        input.source,
        input.status,
        input.environment ?? null,
        input.subscriptionId ?? null,
        input.customerId ?? null,
        input.attemptId ?? null,
        input.webhookEventId ?? null,
        input.message ?? null,
        input.metadata ? JSON.stringify(input.metadata) : null,
        input.requestId ?? null
      )
      .run();
  } catch {
    // Best-effort durable audit write so minimal test D1 mocks never crash billing flows.
  }
}

/**
 * Returns the user's active or not-yet-completed paid subscription, if any.
 * A paid subscription is considered still active/uncompleted if:
 * - status is active, on_hold, or paused (and period hasn't passed when period_end is set)
 * - status is past_due and grace window hasn't elapsed (or is unset)
 * - status is cancelled/expired but current_period_end is still in the future
 */
export async function getActivePaidSubscription(
  db: D1Database,
  userId: string,
  nowMs: number = Date.now()
): Promise<ActivePaidSubscriptionInfo | null> {
  const nowIso = new Date(nowMs).toISOString();
  try {
    const row = await db
      .prepare(
        `SELECT subscription_id, customer_id, product_id, status,
                cancel_at_next_billing_date, current_period_start,
                current_period_end, past_due_ends_at, environment, business_id
         FROM subscriptions
         WHERE user_id = ?
           AND (
             (status IN ('active', 'on_hold', 'paused') AND (current_period_end IS NULL OR julianday(current_period_end) > julianday(?)))
             OR (status = 'past_due' AND (past_due_ends_at IS NULL OR julianday(past_due_ends_at) > julianday(?)))
             OR (status IN ('cancelled', 'expired') AND current_period_end IS NOT NULL AND julianday(current_period_end) > julianday(?))
           )
         ORDER BY synced_at DESC
         LIMIT 1`
      )
      .bind(userId, nowIso, nowIso, nowIso)
      .first<ActivePaidSubscriptionInfo>();
    return row ?? null;
  } catch {
    return null;
  }
}
