import { Hono } from "hono";
import { z } from "zod";
import DodoPayments from "dodopayments";
import type { Bindings, Variables } from "../types";
import { billingAuth } from "../middleware/billingAuth";
import { resolveEntitlements } from "../services/entitlements";
import { createClerkClient } from "@clerk/backend";

export const billingRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

export function isCheckoutAvailable(env: Bindings): boolean {
  return env.DODO_BILLING_ENABLED === "true"
    && env.DODO_CHECKOUT_APPROVED === "true"
    && Boolean(env.DODO_PAYMENTS_API_KEY && env.DODO_CREATOR_PRODUCT_ID && env.DODO_BUSINESS_ID && env.DODO_BRAND_ID);
}

function config(c: { env: Bindings }, purchase = false) {
  if (purchase && !isCheckoutAvailable(c.env)) throw new Error("Creator checkout is not approved or fully configured");
  if (!c.env.DODO_PAYMENTS_API_KEY || !c.env.DODO_CREATOR_PRODUCT_ID || !c.env.DODO_BUSINESS_ID || !c.env.DODO_BRAND_ID) {
    throw new Error("Dodo billing configuration is incomplete");
  }
  const environment = c.env.DODO_PAYMENTS_ENVIRONMENT || "test_mode";
  if (environment === "live_mode" && c.env.ENVIRONMENT !== "production") throw new Error("Live Dodo billing is blocked outside production");
  return { environment, businessId: c.env.DODO_BUSINESS_ID, brandId: c.env.DODO_BRAND_ID, productId: c.env.DODO_CREATOR_PRODUCT_ID,
    client: new DodoPayments({ bearerToken: c.env.DODO_PAYMENTS_API_KEY, environment, timeout: 15000, maxRetries: 0 }) };
}

billingRoute.use("/api/billing/*", billingAuth);

billingRoute.get("/api/billing/subscription", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  let entitlements;
  let subscription;
  try {
    [entitlements, subscription] = await Promise.all([
      resolveEntitlements(db, userId, Date.now(), c.env),
      db.prepare(`SELECT status, cancel_at_next_billing_date, current_period_start, current_period_end, past_due_ends_at, synced_at
        FROM subscriptions WHERE user_id = ? AND environment=? AND business_id=? AND product_id=? ORDER BY synced_at DESC LIMIT 1`)
          .bind(userId,c.env.DODO_PAYMENTS_ENVIRONMENT || "",c.env.DODO_BUSINESS_ID || "",c.env.DODO_CREATOR_PRODUCT_ID || "").first(),
    ]);
  } catch {
    return c.json({ error: "Billing status is temporarily unavailable", requestId: c.get("requestId") }, 503);
  }
  const usableSubscription = subscription && ["active", "past_due", "cancelled", "expired"].includes(String(subscription.status)) ? subscription : null;
  return c.json({ entitlements, subscription: usableSubscription ?? null, checkoutEnabled: isCheckoutAvailable(c.env) });
});

const checkoutSchema = z.object({ idempotencyKey: z.string().uuid() });
billingRoute.post("/api/billing/checkout", async (c) => {
  const parsed = checkoutSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "A valid idempotencyKey is required" }, 400);
  if (c.get("userStatus") === "suspended") return c.json({ error: "Account is suspended" }, 403);
  let cfg;
  try { cfg = config(c, true); } catch (error) { return c.json({ error: (error as Error).message }, 503); }
  const userId = c.get("userId"); const db = c.env.DB;
  const key = parsed.data.idempotencyKey;
  const purchaseKey = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${userId}:${key}`));
  const attemptId = Array.from(new Uint8Array(purchaseKey), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const clerkUser = await createClerkClient({ secretKey: c.env.CLERK_SECRET_KEY! }).users.getUser(userId);
  const primaryEmail = clerkUser.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId);
  const email = primaryEmail?.verification?.status === "verified" ? primaryEmail.emailAddress : null;
  if (!email) return c.json({ error: "A verified email address is required for billing" }, 400);
  const displayName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || email;
  const prior = await db.prepare(`SELECT id, checkout_url, status FROM checkout_attempts
    WHERE user_id = ? AND id = ? AND environment=? AND business_id=? AND product_id=?`)
    .bind(userId,attemptId,cfg.environment,cfg.businessId,cfg.productId).first<{ id: string; checkout_url: string | null; status: string }>();
  if (prior?.checkout_url && prior.status === "pending") return c.json({ attemptId: prior.id, checkoutUrl: prior.checkout_url });
  if (prior) return c.json({ error: "This checkout attempt is still being reconciled. Refresh billing status before retrying.", attemptId: prior.id }, 202);
  const active = await db.prepare(`SELECT subscription_id FROM subscriptions WHERE user_id = ? AND environment=? AND business_id=? AND product_id=? AND status IN ('active','past_due','on_hold','paused') AND (current_period_end IS NULL OR current_period_end > datetime('now')) LIMIT 1`)
    .bind(userId,cfg.environment,cfg.businessId,cfg.productId).first();
  if (active) return c.json({ error: "A subscription already exists. Manage billing instead." }, 409);
  const unresolved = await db.prepare(`SELECT id,status,checkout_url FROM checkout_attempts
    WHERE user_id=? AND environment=? AND business_id=? AND product_id=? AND status IN ('creating','pending','unknown')
    ORDER BY created_at DESC LIMIT 1`)
    .bind(userId,cfg.environment,cfg.businessId,cfg.productId).first<{id:string;status:string;checkout_url:string|null}>();
  if (unresolved?.status === "pending" && unresolved.checkout_url) return c.json({ attemptId: unresolved.id, checkoutUrl: unresolved.checkout_url });
  if (unresolved) return c.json({ error: "A previous checkout is still being reconciled. Refresh billing status before trying again.", attemptId: unresolved.id }, 202);
  const now = Math.floor(Date.now() / 1000);
  const claim = await db.prepare(`INSERT OR IGNORE INTO checkout_attempts (id,user_id,environment,business_id,product_id,status,created_at,updated_at)
    SELECT ?,?,?,?,?,'creating',?,? WHERE NOT EXISTS (
      SELECT 1 FROM checkout_attempts WHERE user_id=? AND environment=? AND business_id=? AND product_id=?
        AND status IN ('creating','pending','unknown'))`).bind(attemptId,userId,cfg.environment,cfg.businessId,cfg.productId,now,now,userId,cfg.environment,cfg.businessId,cfg.productId).run();
  if (!claim.meta?.changes) {
    const existing = await db.prepare("SELECT status,checkout_url FROM checkout_attempts WHERE id=? AND user_id=?").bind(attemptId,userId).first<{status:string;checkout_url:string|null}>();
    if (existing?.checkout_url && existing.status === "pending") return c.json({ attemptId, checkoutUrl: existing.checkout_url });
    return c.json({ error: "This checkout attempt is already being reconciled. Refresh billing status before retrying.", attemptId }, 202);
  }
  try {
    const existingCustomer = await db.prepare(`SELECT customer_id FROM billing_customers WHERE user_id=? AND environment=? AND business_id=?`)
      .bind(userId,cfg.environment,cfg.businessId).first<{customer_id:string}>();
    const result = await cfg.client.checkoutSessions.create({
      product_cart: [{ product_id: cfg.productId, quantity: 1 }],
      metadata: { onereply_user_id: userId, onereply_checkout_attempt_id: attemptId },
      return_url: `${c.env.WEB_APP_ORIGIN || "http://localhost:3000"}/dashboard?tab=billing&checkout=${encodeURIComponent(attemptId)}`,
      customer: { email, name: displayName, ...(existingCustomer ? { customer_id: existingCustomer.customer_id } : {}) },
      feature_flags: { allow_currency_selection: false, always_create_new_customer: !existingCustomer },
      cancel_url: `${c.env.WEB_APP_ORIGIN || "http://localhost:3000"}/dashboard?tab=billing&checkout=cancelled`,
    });
    const checkoutUrl = result.checkout_url;
    if (!checkoutUrl) throw new Error("Checkout URL missing");
    await db.prepare(`UPDATE checkout_attempts SET checkout_url=?,session_id=?,status='pending',updated_at=? WHERE id=? AND user_id=? AND status='creating'`)
      .bind(checkoutUrl,result.session_id,Math.floor(Date.now() / 1000),attemptId,userId).run();
    return c.json({ attemptId, checkoutUrl }, 201);
  } catch (err: any) {
    console.error("Dodo checkout failed", { requestId: c.get("requestId"), status: typeof err?.status === "number" ? err.status : null });
    await db.prepare(`UPDATE checkout_attempts SET status='unknown',updated_at=? WHERE id=? AND user_id=?`).bind(Math.floor(Date.now() / 1000),attemptId,userId).run();
    return c.json({ error: "Checkout result is being reconciled. Do not start another checkout yet.", attemptId }, 202);
  }
});

billingRoute.get("/api/billing/checkout/:attemptId", async (c) => {
  const row = await c.env.DB.prepare(`SELECT id,status,expires_at FROM checkout_attempts WHERE id=? AND user_id=?`)
    .bind(c.req.param("attemptId"),c.get("userId")).first();
  if (!row) return c.json({ error: "Checkout attempt not found" }, 404);
  return c.json(row);
});

billingRoute.post("/api/billing/portal", async (c) => {
  let cfg;
  try { cfg = config(c); } catch (error) { return c.json({ error: (error as Error).message }, 503); }
  const mapping = await c.env.DB.prepare(`SELECT customer_id FROM billing_customers WHERE user_id=? AND environment=? AND business_id=?`)
    .bind(c.get("userId"),cfg.environment,cfg.businessId).first<{customer_id:string}>();
  if (!mapping) return c.json({ error: "No billing account is linked yet" }, 404);
  try {
    const session = await cfg.client.customers.customerPortal.create(mapping.customer_id, {
      return_url: `${c.env.WEB_APP_ORIGIN || "http://localhost:3000"}/dashboard?tab=billing`, send_email: false,
    });
    c.header("Cache-Control", "no-store"); c.header("Referrer-Policy", "no-referrer");
    return c.json({ url: session.link });
  } catch { return c.json({ error: "Billing portal is temporarily unavailable" }, 502); }
});
