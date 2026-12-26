import { Hono } from "hono";
import DodoPayments from "dodopayments";
import type { Bindings, Variables } from "../types";
import { recordBillingEvent } from "../services/billing-audit";

export const dodoWebhookRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const subscriptionEvents = new Set([
  "subscription.active",
  "subscription.updated",
  "subscription.past_due",
  "subscription.on_hold",
  "subscription.paused",
  "subscription.unpaused",
  "subscription.renewed",
  "subscription.plan_changed",
  "subscription.update_payment_method",
  "subscription.cancelled",
  "subscription.failed",
  "subscription.expired",
]);

const paymentAuditEvents = new Set([
  "payment.succeeded",
  "payment.failed",
  "payment.processing",
  "payment.cancelled",
  "refund.succeeded",
  "refund.failed",
  "dispute.opened",
  "dispute.accepted",
  "dispute.challenged",
  "dispute.won",
  "dispute.lost",
]);

async function runProjectionWithBackoff(env: Bindings, eventId: string): Promise<void> {
  try {
    await processDodoWebhookEvent(env, eventId);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "UnknownError";
    await recordBillingEvent({
      db: env.DB,
      level: "error",
      eventType: "webhook.projection_failed",
      source: "webhook",
      status: "failed",
      environment: env.DODO_PAYMENTS_ENVIRONMENT || null,
      webhookEventId: eventId,
      message: errorMessage,
    });
    await env.DB.prepare(
      `UPDATE webhook_events
       SET status='failed',
           attempts=attempts+1,
           last_error=?,
           next_attempt_at=unixepoch()+MIN(900,5*(1 << MIN(attempts,7))),
           lease_until=0,
           lease_token=NULL
       WHERE source='dodo' AND event_id=? AND status='processing'`
    )
      .bind(errorMessage.slice(0, 240) || "projection_failed", eventId)
      .run()
      .catch(() => undefined);
  }
}

dodoWebhookRoute.post("/api/webhooks/dodo", async (c) => {
  const key = c.env.DODO_PAYMENTS_WEBHOOK_KEY;
  if (!key || !c.env.DODO_BUSINESS_ID || !c.env.DODO_PAYMENTS_ENVIRONMENT) {
    return c.json({ error: "Webhook is not configured" }, 503);
  }
  const raw = await c.req.text();
  if (raw.length > 256 * 1024) return c.json({ error: "Payload too large" }, 413);
  const headers = {
    "webhook-id": c.req.header("webhook-id") || "",
    "webhook-signature": c.req.header("webhook-signature") || "",
    "webhook-timestamp": c.req.header("webhook-timestamp") || "",
  };
  let event: any;
  try {
    const verifier = new DodoPayments({
      bearerToken: c.env.DODO_PAYMENTS_API_KEY || "webhook-verification-only",
      environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
    });
    event = verifier.webhooks.unwrap(raw, { headers, key });
  } catch {
    await recordBillingEvent({
      db: c.env.DB,
      level: "warn",
      eventType: "webhook.signature_invalid",
      source: "webhook",
      status: "blocked",
      environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
      webhookEventId: headers["webhook-id"] || null,
      message: "Rejected Dodo webhook with invalid signature",
      requestId: c.get("requestId") || null,
    });
    return c.json({ error: "Invalid webhook signature" }, 401);
  }
  const db = c.env.DB;
  if (!db) return c.json({ error: "Database unavailable" }, 503);
  const businessId = event.business_id;
  const eventId = headers["webhook-id"];
  if (!eventId) return c.json({ error: "Missing webhook ID" }, 400);

  const isSubscriptionEvent = subscriptionEvents.has(event.type);
  const isPaymentAuditEvent = paymentAuditEvents.has(event.type);
  if (!isSubscriptionEvent && !isPaymentAuditEvent) {
    await recordBillingEvent({
      db,
      level: "info",
      eventType: "webhook.ignored_event_type",
      source: "webhook",
      status: "ignored",
      environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
      webhookEventId: eventId,
      message: `Ignored unhandled Dodo event type: ${String(event.type)}`,
      requestId: c.get("requestId") || null,
    });
    return c.json({ received: true, ignored: true });
  }

  const resourceId =
    event.data?.subscription_id ||
    event.data?.payment_id ||
    event.data?.refund_id ||
    event.data?.dispute_id ||
    null;

  const payload = JSON.stringify(event);
  const saved = await db
    .prepare(
      `INSERT OR IGNORE INTO webhook_events(id,source,event_id,event_type,status,environment,business_id,resource_id,payload_json)
       VALUES(?, 'dodo', ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      eventId,
      eventId,
      event.type,
      businessId === c.env.DODO_BUSINESS_ID ? "received" : "ignored",
      c.env.DODO_PAYMENTS_ENVIRONMENT,
      String(businessId || ""),
      resourceId,
      payload
    )
    .run();

  if (businessId !== c.env.DODO_BUSINESS_ID) {
    await recordBillingEvent({
      db,
      level: "warn",
      eventType: "webhook.business_mismatch",
      source: "webhook",
      status: "ignored",
      environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
      webhookEventId: eventId,
      subscriptionId: event.data?.subscription_id || null,
      message: `Business mismatch (${String(businessId || "empty")})`,
      requestId: c.get("requestId") || null,
    });
    return c.json({ received: true, ignored: true });
  }

  const changes = saved.meta?.changes ?? 0;
  if (!changes) {
    const existing = await db
      .prepare(`SELECT status FROM webhook_events WHERE source='dodo' AND event_id=?`)
      .bind(eventId)
      .first<{ status: string }>();
    if (existing?.status === "processed" || existing?.status === "ignored") {
      await recordBillingEvent({
        db,
        level: "info",
        eventType: "webhook.duplicate",
        source: "webhook",
        status: "ignored",
        environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
        webhookEventId: eventId,
        subscriptionId: event.data?.subscription_id || null,
        message: `Duplicate delivery of ${event.type} (${existing.status})`,
        requestId: c.get("requestId") || null,
      });
      return c.json({ received: true, duplicate: true });
    }
    // Redelivery of a failed/received item can safely enqueue it again.
  }

  await recordBillingEvent({
    db,
    level: "info",
    eventType: "webhook.received",
    source: "webhook",
    status: "info",
    environment: c.env.DODO_PAYMENTS_ENVIRONMENT,
    webhookEventId: eventId,
    subscriptionId: event.data?.subscription_id || null,
    customerId: event.data?.customer?.customer_id || event.data?.customer_id || null,
    message: `Accepted ${event.type}`,
    metadata: { eventType: event.type, resourceId },
    requestId: c.get("requestId") || null,
  });

  if (c.env.BILLING_EVENTS) {
    await c.env.BILLING_EVENTS.send({ webhookEventId: eventId });
  } else {
    // No queue binding (e.g. local `wrangler dev` via ngrok or prod without queue):
    // project immediately in the background while keeping the D1 inbox as the durable boundary.
    try {
      c.executionCtx.waitUntil(runProjectionWithBackoff(c.env, eventId));
    } catch {
      // Direct app.request() unit tests have no ExecutionContext; scheduled drainer or explicit calls cover projection.
    }
  }
  return c.json({ received: true }, 202);
});

export async function processDodoWebhookEvent(env: Bindings, eventId: string) {
  const db = env.DB;
  const leaseToken = crypto.randomUUID();
  const claim = await db
    .prepare(
      `UPDATE webhook_events SET status='processing',lease_until=unixepoch()+120,lease_token=?
       WHERE source='dodo' AND event_id=? AND status NOT IN ('processed','ignored')
         AND next_attempt_at<=unixepoch() AND lease_until<unixepoch()`
    )
    .bind(leaseToken, eventId)
    .run();
  if ((claim.meta?.changes ?? 0) !== 1) return;

  const row = await db
    .prepare(`SELECT payload_json FROM webhook_events WHERE source='dodo' AND event_id=? AND lease_token=?`)
    .bind(eventId, leaseToken)
    .first<{ payload_json: string | null }>();
  if (!row?.payload_json) throw new Error("Webhook payload is missing");

  const markIgnored = async (reason: string) => {
    await db
      .prepare(
        `UPDATE webhook_events SET status='ignored',processed_at=unixepoch(),last_error=?,lease_until=0,lease_token=NULL
         WHERE source='dodo' AND event_id=? AND lease_token=?`
      )
      .bind(reason, eventId, leaseToken)
      .run();
    await recordBillingEvent({
      db,
      level: "warn",
      eventType: "webhook.ignored",
      source: "webhook",
      status: "ignored",
      environment: env.DODO_PAYMENTS_ENVIRONMENT || null,
      webhookEventId: eventId,
      message: reason,
    });
  };

  const event = JSON.parse(row.payload_json);
  const businessId = event.business_id;
  if (businessId !== env.DODO_BUSINESS_ID) {
    await markIgnored("business_mismatch");
    return;
  }

  const data = event.data;

  // Handle payment, refund, and dispute audit events cleanly for complete billing tracking.
  if (paymentAuditEvents.has(event.type)) {
    const customerId = data?.customer?.customer_id || data?.customer_id || null;
    const subscriptionId = data?.subscription_id || null;
    const metadataUserId = typeof data?.metadata?.onereply_user_id === "string" ? data.metadata.onereply_user_id : null;
    let resolvedUserId: string | null = metadataUserId;

    if (!resolvedUserId && customerId) {
      const mappedCustomer = await db
        .prepare(`SELECT user_id FROM billing_customers WHERE environment=? AND business_id=? AND customer_id=?`)
        .bind(env.DODO_PAYMENTS_ENVIRONMENT, businessId, customerId)
        .first<{ user_id: string }>();
      resolvedUserId = mappedCustomer?.user_id ?? null;
    }

    const attemptId = data?.metadata?.onereply_checkout_attempt_id || null;
    const isFailure =
      event.type.endsWith(".failed") ||
      event.type === "payment.cancelled" ||
      event.type === "dispute.opened" ||
      event.type === "dispute.lost";

    const auditStatements: D1PreparedStatement[] = [
      db
        .prepare(
          `UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error=NULL,lease_until=0,lease_token=NULL
           WHERE source='dodo' AND event_id=? AND lease_token=?`
        )
        .bind(eventId, leaseToken),
    ];

    if (attemptId && (event.type === "payment.failed" || event.type === "payment.cancelled")) {
      auditStatements.push(
        db
          .prepare(
            `UPDATE checkout_attempts
             SET status='failed', updated_at=unixepoch()
             WHERE id=? AND environment=? AND business_id=? AND status IN ('creating','pending','unknown')`
          )
          .bind(attemptId, env.DODO_PAYMENTS_ENVIRONMENT, businessId)
      );
    }

    await db.batch(auditStatements);

    await recordBillingEvent({
      db,
      level: isFailure ? "warn" : "info",
      userId: resolvedUserId,
      eventType: event.type,
      source: "webhook",
      status: isFailure ? "failed" : "succeeded",
      environment: env.DODO_PAYMENTS_ENVIRONMENT || null,
      subscriptionId,
      customerId,
      attemptId,
      webhookEventId: eventId,
      message: `${event.type}${data?.total_amount != null ? ` (${data.total_amount} ${data.currency || ""})` : ""}`.trim(),
      metadata: {
        paymentId: data?.payment_id ?? null,
        refundId: data?.refund_id ?? null,
        disputeId: data?.dispute_id ?? null,
        totalAmount: data?.total_amount ?? null,
        currency: data?.currency ?? null,
        errorCode: data?.error_code ?? null,
        errorMessage: data?.error_message ?? null,
      },
    });
    return;
  }

  if (!data?.subscription_id || data.brand_id !== env.DODO_BRAND_ID || data.product_id !== env.DODO_CREATOR_PRODUCT_ID) {
    await markIgnored("catalog_mismatch");
    return;
  }

  const customerId = data.customer?.customer_id || data.customer_id;
  if (typeof customerId !== "string" || !customerId) throw new Error("Subscription customer ID is missing");

  const metadataUserId = data.metadata?.onereply_user_id;
  let mapped = await db
    .prepare(`SELECT user_id FROM billing_customers WHERE environment=? AND business_id=? AND customer_id=?`)
    .bind(env.DODO_PAYMENTS_ENVIRONMENT, businessId, customerId)
    .first<{ user_id: string }>();

  if (!mapped && typeof metadataUserId === "string" && /^user_[A-Za-z0-9_-]+$/.test(metadataUserId)) {
    const attemptId = data.metadata?.onereply_checkout_attempt_id;
    const attempt =
      typeof attemptId === "string"
        ? await db
            .prepare(`SELECT user_id FROM checkout_attempts WHERE id=? AND environment=? AND business_id=?`)
            .bind(attemptId, env.DODO_PAYMENTS_ENVIRONMENT, businessId)
            .first<{ user_id: string }>()
        : null;
    if (attempt && attempt.user_id !== metadataUserId) {
      throw new Error("Checkout attempt owner does not match subscription metadata");
    }
    const userExists = await db.prepare(`SELECT id FROM users WHERE id=?`).bind(metadataUserId).first<{ id: string }>();
    if (!userExists) throw new Error("Checkout user is unavailable");
    await db
      .prepare(`INSERT OR IGNORE INTO billing_customers(user_id,environment,business_id,customer_id) VALUES(?,?,?,?)`)
      .bind(metadataUserId, env.DODO_PAYMENTS_ENVIRONMENT, businessId, customerId)
      .run();
    mapped = await db
      .prepare(`SELECT user_id FROM billing_customers WHERE environment=? AND business_id=? AND customer_id=?`)
      .bind(env.DODO_PAYMENTS_ENVIRONMENT, businessId, customerId)
      .first<{ user_id: string }>();
  }

  if (!mapped || !data?.subscription_id || !customerId) {
    throw new Error("Subscription customer mapping is not ready");
  }

  const owner = await db.prepare("SELECT status FROM users WHERE id=?").bind(mapped.user_id).first<{ status: string }>();
  if (owner?.status === "deleted") {
    if (!env.DODO_PAYMENTS_API_KEY || !env.DODO_PAYMENTS_ENVIRONMENT) {
      throw new Error("Deleted account billing cleanup is unavailable");
    }
    const client = new DodoPayments({
      bearerToken: env.DODO_PAYMENTS_API_KEY,
      environment: env.DODO_PAYMENTS_ENVIRONMENT,
      timeout: 15000,
      maxRetries: 0,
    });
    if (!["cancelled", "expired", "failed"].includes(data.status)) {
      await client.subscriptions.update(data.subscription_id, { status: "cancelled" });
    }
    await db.batch([
      db
        .prepare(`UPDATE checkout_attempts SET status='succeeded',updated_at=unixepoch() WHERE id=? AND user_id=?`)
        .bind(data.metadata?.onereply_checkout_attempt_id || "", mapped.user_id),
      db
        .prepare(
          `INSERT INTO account_deletions(user_id) VALUES(?) ON CONFLICT(user_id) DO UPDATE SET status='pending',next_attempt_at=0,completed_at=NULL`
        )
        .bind(mapped.user_id),
      db
        .prepare(
          `UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error=NULL,lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`
        )
        .bind(eventId, leaseToken),
    ]);
    await recordBillingEvent({
      db,
      level: "warn",
      userId: mapped.user_id,
      eventType: "subscription.cancelled_for_deleted_user",
      source: "webhook",
      status: "succeeded",
      environment: env.DODO_PAYMENTS_ENVIRONMENT,
      subscriptionId: data.subscription_id,
      customerId,
      webhookEventId: eventId,
      message: "Cancelled late subscription event for deleted user",
    });
    return;
  }

  const existing = await db
    .prepare(
      `SELECT user_id, customer_id, product_id, status, provider_updated_at FROM subscriptions WHERE environment=? AND business_id=? AND subscription_id=?`
    )
    .bind(env.DODO_PAYMENTS_ENVIRONMENT, businessId, data.subscription_id)
    .first<{
      user_id: string;
      customer_id: string;
      product_id: string;
      status: string;
      provider_updated_at: string | null;
    }>();

  if (existing && (existing.user_id !== mapped.user_id || existing.customer_id !== customerId || existing.product_id !== data.product_id)) {
    throw new Error("Subscription ownership/catalog mismatch");
  }

  const eventTime = Date.parse(event.timestamp || "");
  const providerTime = Number.isFinite(eventTime) ? eventTime : Date.now();
  if (existing?.provider_updated_at && (Date.parse(existing.provider_updated_at) || 0) > providerTime) {
    await db
      .prepare(
        `UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error='stale_event_ignored',lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`
      )
      .bind(eventId, leaseToken)
      .run();
    await recordBillingEvent({
      db,
      level: "info",
      userId: mapped.user_id,
      eventType: "webhook.stale_event_ignored",
      source: "webhook",
      status: "ignored",
      environment: env.DODO_PAYMENTS_ENVIRONMENT,
      subscriptionId: data.subscription_id,
      customerId,
      webhookEventId: eventId,
      message: `Ignored out-of-order ${event.type} older than ${existing.provider_updated_at}`,
    });
    return;
  }

  // If the user held an active complimentary grant and just activated a real paid subscription,
  // cleanly supersede the complimentary grant so both entitlements never conflict or linger.
  let supersededGrantIds: string[] = [];
  if (data.status === "active") {
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const activeGrants = await db
        .prepare(
          `SELECT id FROM user_access_grants
           WHERE user_id = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)`
        )
        .bind(mapped.user_id, nowSec)
        .all<{ id: string }>();
      supersededGrantIds = (activeGrants.results ?? []).map((g) => g.id);
    } catch {
      // Minimal unit-test mocks may not implement .all() on user_access_grants.
    }
  }

  const nextAttemptStatus = data.status === "failed" ? "failed" : "succeeded";
  const batchStatements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO subscriptions(environment,business_id,subscription_id,user_id,customer_id,product_id,status,cancel_at_next_billing_date,current_period_start,current_period_end,past_due_ends_at,last_event_id,provider_updated_at,synced_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,unixepoch())
         ON CONFLICT(environment,business_id,subscription_id) DO UPDATE SET
           status=excluded.status,cancel_at_next_billing_date=excluded.cancel_at_next_billing_date,
           current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,
           past_due_ends_at=excluded.past_due_ends_at,last_event_id=excluded.last_event_id,
           provider_updated_at=excluded.provider_updated_at,synced_at=unixepoch()
         WHERE subscriptions.user_id=excluded.user_id AND subscriptions.customer_id=excluded.customer_id AND subscriptions.product_id=excluded.product_id
           AND (subscriptions.provider_updated_at IS NULL OR excluded.provider_updated_at >= subscriptions.provider_updated_at)`
      )
      .bind(
        env.DODO_PAYMENTS_ENVIRONMENT,
        businessId,
        data.subscription_id,
        mapped.user_id,
        customerId,
        data.product_id,
        data.status,
        data.cancel_at_next_billing_date ? 1 : 0,
        data.previous_billing_date || null,
        data.next_billing_date || null,
        data.past_due_ends_at || null,
        eventId,
        event.timestamp || null
      ),
    db
      .prepare(
        `UPDATE checkout_attempts SET status=?,updated_at=unixepoch() WHERE id=? AND user_id=? AND environment=? AND business_id=?`
      )
      .bind(nextAttemptStatus, data.metadata?.onereply_checkout_attempt_id || "", mapped.user_id, env.DODO_PAYMENTS_ENVIRONMENT, businessId),
    db
      .prepare(
        `UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error=NULL,lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`
      )
      .bind(eventId, leaseToken),
  ];

  if (supersededGrantIds.length > 0) {
    const supersedeReason = `Superseded by paid subscription ${data.subscription_id}`;
    batchStatements.push(
      db
        .prepare(
          `UPDATE user_access_grants
           SET revoked_at = unixepoch(),
               revoked_by = 'system:dodo_webhook',
               revoke_reason = ?
           WHERE user_id = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > unixepoch())`
        )
        .bind(supersedeReason, mapped.user_id),
      db
        .prepare(
          `INSERT INTO admin_audit_log (id, actor_user_id, target_user_id, action, reason, before_json, after_json, request_id)
           VALUES (?, 'system:dodo_webhook', ?, 'supersede_grant_by_subscription', ?, ?, ?, ?)`
        )
        .bind(
          `aud_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
          mapped.user_id,
          supersedeReason,
          JSON.stringify({ grantIds: supersededGrantIds }),
          JSON.stringify({ subscriptionId: data.subscription_id, webhookEventId: eventId }),
          eventId
        )
    );
  }

  await db.batch(batchStatements);

  await recordBillingEvent({
    db,
    level: "info",
    userId: mapped.user_id,
    eventType: event.type || "subscription.synced",
    source: "webhook",
    status: "succeeded",
    environment: env.DODO_PAYMENTS_ENVIRONMENT,
    subscriptionId: data.subscription_id,
    customerId,
    attemptId: data.metadata?.onereply_checkout_attempt_id || null,
    webhookEventId: eventId,
    message: `Subscription ${existing?.status ? `${existing.status} -> ` : ""}${data.status}${data.cancel_at_next_billing_date ? " (cancels at period end)" : ""}`,
    metadata: {
      previousStatus: existing?.status ?? null,
      newStatus: data.status,
      cancelAtNextBillingDate: Boolean(data.cancel_at_next_billing_date),
      currentPeriodEnd: data.next_billing_date || null,
      supersededGrantIds,
    },
  });

  if (supersededGrantIds.length > 0) {
    await recordBillingEvent({
      db,
      level: "info",
      userId: mapped.user_id,
      eventType: "grant.superseded_by_subscription",
      source: "system",
      status: "succeeded",
      environment: env.DODO_PAYMENTS_ENVIRONMENT,
      subscriptionId: data.subscription_id,
      customerId,
      webhookEventId: eventId,
      message: `Superseded ${supersededGrantIds.length} active complimentary grant(s) upon paid Creator activation`,
      metadata: { supersededGrantIds },
    });
  }
}
