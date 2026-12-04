import { Hono } from "hono";
import DodoPayments from "dodopayments";
import type { Bindings, Variables } from "../types";

export const dodoWebhookRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();
const allowedEvents = new Set([
  "subscription.active", "subscription.updated", "subscription.past_due", "subscription.on_hold",
  "subscription.paused", "subscription.unpaused", "subscription.renewed", "subscription.plan_changed", "subscription.update_payment_method",
  "subscription.cancelled", "subscription.failed", "subscription.expired",
]);

dodoWebhookRoute.post("/api/webhooks/dodo", async (c) => {
  const key = c.env.DODO_PAYMENTS_WEBHOOK_KEY;
  if (!key || !c.env.DODO_BUSINESS_ID || !c.env.DODO_PAYMENTS_ENVIRONMENT) return c.json({ error: "Webhook is not configured" }, 503);
  const raw = await c.req.text();
  if (raw.length > 256 * 1024) return c.json({ error: "Payload too large" }, 413);
  const headers = {
    "webhook-id": c.req.header("webhook-id") || "",
    "webhook-signature": c.req.header("webhook-signature") || "",
    "webhook-timestamp": c.req.header("webhook-timestamp") || "",
  };
  let event: any;
  try {
    const verifier = new DodoPayments({ bearerToken: c.env.DODO_PAYMENTS_API_KEY || "webhook-verification-only", environment: c.env.DODO_PAYMENTS_ENVIRONMENT });
    event = verifier.webhooks.unwrap(raw, { headers, key });
  } catch { return c.json({ error: "Invalid webhook signature" }, 401); }
  const db = c.env.DB;
  if (!db) return c.json({ error: "Database unavailable" }, 503);
  const businessId = event.business_id;
  const eventId = headers["webhook-id"];
  if (!eventId) return c.json({ error: "Missing webhook ID" }, 400);
  if (!allowedEvents.has(event.type)) {
    return c.json({ received: true, ignored: true });
  }
  const payload = JSON.stringify(event);
  const saved = await db.prepare(`INSERT OR IGNORE INTO webhook_events(id,source,event_id,event_type,status,environment,business_id,resource_id,payload_json)
    VALUES(?, 'dodo', ?, ?, ?, ?, ?, ?, ?)`)
    .bind(eventId,eventId,event.type,businessId === c.env.DODO_BUSINESS_ID ? "received" : "ignored",c.env.DODO_PAYMENTS_ENVIRONMENT,String(businessId || ""),event.data?.subscription_id || null,payload).run();
  if (businessId !== c.env.DODO_BUSINESS_ID) return c.json({ received: true, ignored: true });
  const changes = saved.meta?.changes ?? 0;
  if (!changes) {
    const existing = await db.prepare(`SELECT status FROM webhook_events WHERE source='dodo' AND event_id=?`).bind(eventId).first<{status:string}>();
    if (existing?.status === "processed" || existing?.status === "ignored") return c.json({ received: true, duplicate: true });
    // Redelivery of a failed/received item can safely enqueue it again.
  }
  if (c.env.BILLING_EVENTS) {
    await c.env.BILLING_EVENTS.send({ webhookEventId: eventId });
  }
  // The D1 inbox is the durable acceptance boundary. When a queue binding is
  // unavailable the five-minute scheduled drainer will process this row.
  return c.json({ received: true }, 202);
});

export async function processDodoWebhookEvent(env: Bindings, eventId: string) {
  const db = env.DB;
  const leaseToken = crypto.randomUUID();
  const claim = await db.prepare(`UPDATE webhook_events SET status='processing',lease_until=unixepoch()+120,lease_token=?
    WHERE source='dodo' AND event_id=? AND status NOT IN ('processed','ignored')
      AND next_attempt_at<=unixepoch() AND lease_until<unixepoch()`)
    .bind(leaseToken,eventId).run();
  if ((claim.meta?.changes ?? 0) !== 1) return;
  const row = await db.prepare(`SELECT payload_json FROM webhook_events WHERE source='dodo' AND event_id=? AND lease_token=?`)
    .bind(eventId,leaseToken).first<{payload_json:string|null}>();
  if (!row?.payload_json) throw new Error("Webhook payload is missing");
  const markIgnored = async (reason: string) => {
    await db.prepare(`UPDATE webhook_events SET status='ignored',processed_at=unixepoch(),last_error=?,lease_until=0,lease_token=NULL
      WHERE source='dodo' AND event_id=? AND lease_token=?`).bind(reason,eventId,leaseToken).run();
  };
  const event = JSON.parse(row.payload_json);
  const businessId = event.business_id;
  if (businessId !== env.DODO_BUSINESS_ID) {
    await markIgnored('business_mismatch');
    return;
  }
  const data = event.data;
  if (!data?.subscription_id || data.brand_id !== env.DODO_BRAND_ID || data.product_id !== env.DODO_CREATOR_PRODUCT_ID) {
    await markIgnored('catalog_mismatch');
    return;
  }
  const customerId = data.customer?.customer_id || data.customer_id;
  if (typeof customerId !== "string" || !customerId) throw new Error("Subscription customer ID is missing");
  const metadataUserId = data.metadata?.onereply_user_id;
  let mapped = await db.prepare(`SELECT user_id FROM billing_customers WHERE environment=? AND business_id=? AND customer_id=?`)
    .bind(env.DODO_PAYMENTS_ENVIRONMENT,businessId,customerId).first<{user_id:string}>();
  if (!mapped && typeof metadataUserId === "string" && /^user_[A-Za-z0-9_-]+$/.test(metadataUserId)) {
    const attemptId = data.metadata?.onereply_checkout_attempt_id;
    const attempt = typeof attemptId === "string" ? await db.prepare(`SELECT user_id FROM checkout_attempts WHERE id=? AND environment=? AND business_id=?`)
      .bind(attemptId,env.DODO_PAYMENTS_ENVIRONMENT,businessId).first<{user_id:string}>() : null;
    // A checkout can be initiated by a local API process while its webhook is
    // delivered to the deployed test Worker (separate D1 databases). The Dodo
    // signature, fixed business/brand/product scope, server-authored metadata,
    // and existing Clerk user together are the ownership proof in that case.
    // If a matching attempt does exist, still reject any metadata/user conflict.
    if (attempt && attempt.user_id !== metadataUserId) throw new Error("Checkout attempt owner does not match subscription metadata");
    const userExists = await db.prepare(`SELECT id FROM users WHERE id=?`).bind(metadataUserId).first<{id:string}>();
    if (!userExists) throw new Error("Checkout user is unavailable");
    await db.prepare(`INSERT OR IGNORE INTO billing_customers(user_id,environment,business_id,customer_id) VALUES(?,?,?,?)`)
      .bind(metadataUserId,env.DODO_PAYMENTS_ENVIRONMENT,businessId,customerId).run();
    mapped = await db.prepare(`SELECT user_id FROM billing_customers WHERE environment=? AND business_id=? AND customer_id=?`)
      .bind(env.DODO_PAYMENTS_ENVIRONMENT,businessId,customerId).first<{user_id:string}>();
  }
  if (!mapped || !data?.subscription_id || !customerId) throw new Error("Subscription customer mapping is not ready");
  const owner = await db.prepare("SELECT status FROM users WHERE id=?").bind(mapped.user_id).first<{status:string}>();
  if (owner?.status === "deleted") {
    if (!env.DODO_PAYMENTS_API_KEY || !env.DODO_PAYMENTS_ENVIRONMENT) throw new Error("Deleted account billing cleanup is unavailable");
    const client = new DodoPayments({bearerToken:env.DODO_PAYMENTS_API_KEY,environment:env.DODO_PAYMENTS_ENVIRONMENT,timeout:15000,maxRetries:0});
    if (!["cancelled","expired","failed"].includes(data.status)) {
      await client.subscriptions.update(data.subscription_id,{status:"cancelled"});
    }
    await db.batch([
      db.prepare(`UPDATE checkout_attempts SET status='succeeded',updated_at=unixepoch() WHERE id=? AND user_id=?`).bind(data.metadata?.onereply_checkout_attempt_id || "",mapped.user_id),
      db.prepare(`INSERT INTO account_deletions(user_id) VALUES(?) ON CONFLICT(user_id) DO UPDATE SET status='pending',next_attempt_at=0,completed_at=NULL`).bind(mapped.user_id),
      db.prepare(`UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error=NULL,lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`).bind(eventId,leaseToken),
    ]);
    return;
  }
  const existing = await db.prepare(`SELECT user_id, customer_id, product_id, provider_updated_at FROM subscriptions WHERE environment=? AND business_id=? AND subscription_id=?`)
    .bind(env.DODO_PAYMENTS_ENVIRONMENT,businessId,data.subscription_id).first<{user_id:string;customer_id:string;product_id:string;provider_updated_at:string|null}>();
  if (existing && (existing.user_id !== mapped.user_id || existing.customer_id !== customerId || existing.product_id !== data.product_id)) {
    throw new Error("Subscription ownership/catalog mismatch");
  }
  const eventTime = Date.parse(event.timestamp || "");
  const providerTime = Number.isFinite(eventTime) ? eventTime : Date.now();
  if (existing?.provider_updated_at && (Date.parse(existing.provider_updated_at) || 0) > providerTime) {
    await db.prepare(`UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error='stale_event_ignored',lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`).bind(eventId,leaseToken).run();
    return;
  }
  await db.batch([
    db.prepare(`INSERT INTO subscriptions(environment,business_id,subscription_id,user_id,customer_id,product_id,status,cancel_at_next_billing_date,current_period_start,current_period_end,past_due_ends_at,last_event_id,provider_updated_at,synced_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,unixepoch())
      ON CONFLICT(environment,business_id,subscription_id) DO UPDATE SET
        status=excluded.status,cancel_at_next_billing_date=excluded.cancel_at_next_billing_date,
        current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,
        past_due_ends_at=excluded.past_due_ends_at,last_event_id=excluded.last_event_id,
        provider_updated_at=excluded.provider_updated_at,synced_at=unixepoch()
      WHERE subscriptions.user_id=excluded.user_id AND subscriptions.customer_id=excluded.customer_id AND subscriptions.product_id=excluded.product_id
        AND (subscriptions.provider_updated_at IS NULL OR excluded.provider_updated_at >= subscriptions.provider_updated_at)`)
      .bind(env.DODO_PAYMENTS_ENVIRONMENT,businessId,data.subscription_id,mapped.user_id,customerId,data.product_id,data.status,data.cancel_at_next_billing_date?1:0,data.previous_billing_date || null,data.next_billing_date || null,data.past_due_ends_at || null,eventId,event.timestamp || null),
    db.prepare(`UPDATE checkout_attempts SET status='succeeded',updated_at=unixepoch() WHERE id=? AND user_id=? AND environment=? AND business_id=?`)
      .bind(data.metadata?.onereply_checkout_attempt_id || "",mapped.user_id,env.DODO_PAYMENTS_ENVIRONMENT,businessId),
    db.prepare(`UPDATE webhook_events SET status='processed',processed_at=unixepoch(),last_error=NULL,lease_until=0,lease_token=NULL WHERE source='dodo' AND event_id=? AND lease_token=?`).bind(eventId,leaseToken),
  ]);
}
