import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { processDodoWebhookEvent } from "../src/routes/dodoWebhook.ts";
import { Webhook } from "standardwebhooks";

class BillingD1 {
  constructor() { this.rows = new Map(); }
  prepare(sql) {
    const db = this;
    return { bind(...args) { return {
      async run() {
        if (sql.includes("INSERT OR IGNORE INTO webhook_events")) {
          const [id, eventId, eventType, status, environment, businessId, resourceId, payload] = args;
          if (db.rows.has(eventId)) return { meta: { changes: 0 } };
          db.rows.set(eventId, { id, event_id: eventId, event_type: eventType, status, environment, business_id: businessId, resource_id: resourceId, payload_json: payload });
          return { meta: { changes: 1 } };
        }
        return { meta: { changes: 1 } };
      },
      async first() {
        if (sql.includes("SELECT status FROM webhook_events")) return db.rows.get(args[0]) || null;
        return null;
      },
    }; } };
  }
  batch() { return Promise.resolve([]); }
}

const env = {
  DB: new BillingD1(), ENVIRONMENT: "test", DODO_PAYMENTS_ENVIRONMENT: "test_mode",
  DODO_PAYMENTS_WEBHOOK_KEY: "whsec_test", DODO_PAYMENTS_API_KEY: "dodo_test_fake",
  DODO_BUSINESS_ID: "bus_test", DODO_BRAND_ID: "brnd_test", DODO_CREATOR_PRODUCT_ID: "pdt_test",
  DODO_BILLING_ENABLED: "false",
};

describe("Dodo billing ingress", () => {
  it("rejects unsigned webhook deliveries", async () => {
    const response = await app.request("/api/webhooks/dodo", { method: "POST", body: "{}" }, env);
    assert.equal(response.status, 401);
  });

  it("verifies a signed subscription event, stores it, and enqueues projection", async () => {
    const secret = `whsec_${Buffer.from("one-reply-test-webhook-signing-key").toString("base64")}`;
    const event = {
      type: "subscription.active",
      business_id: "bus_test",
      timestamp: new Date().toISOString(),
      data: { payload_type: "Subscription", subscription_id: "sub_signed_test" },
    };
    const payload = JSON.stringify(event);
    const id = "evt_signed_test";
    const timestamp = new Date();
    const signer = new Webhook(secret);
    const queueMessages = [];
    const testEnv = {
      ...env,
      DB: new BillingD1(),
      DODO_PAYMENTS_WEBHOOK_KEY: secret,
      BILLING_EVENTS: { async send(message) { queueMessages.push(message); } },
    };
    const response = await app.request("/api/webhooks/dodo", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "webhook-id": id,
        "webhook-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
        "webhook-signature": signer.sign(id, timestamp, payload),
      },
      body: payload,
    }, testEnv);

    assert.equal(response.status, 202);
    assert.deepEqual(queueMessages, [{ webhookEventId: id }]);
    assert.equal(testEnv.DB.rows.get(id)?.status, "received");
  });

  it("does not allow checkout without verified Clerk auth", async () => {
    const response = await app.request("/api/billing/checkout", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idempotencyKey: crypto.randomUUID() }),
    }, env);
    assert.equal(response.status, 401);
  });

  it("rejects browser-forged and extension JWTs from billing routes", async () => {
    const response = await app.request("/api/billing/subscription", {
      method: "GET", headers: { Authorization: "Bearer onereply_ext_invalid" },
    }, { ...env, CLERK_SECRET_KEY: "sk_test_placeholder" });
    assert.equal(response.status, 401);
  });
});

class ProjectionD1 {
  constructor(event) {
    this.event = event;
    this.statements = [];
    this.customerOwner = null;
  }
  prepare(sql) {
    const db = this;
    return { bind(...args) { return {
      sql,
      async first() {
        if (sql.includes("SELECT payload_json FROM webhook_events")) {
          return { payload_json: JSON.stringify(db.event) };
        }
        if (sql.includes("SELECT user_id FROM billing_customers")) return db.customerOwner;
        if (sql.includes("SELECT user_id FROM checkout_attempts")) return null;
        if (sql.includes("SELECT id FROM users")) return { id: args[0] };
        if (sql.includes("SELECT user_id, customer_id, product_id FROM subscriptions")) return null;
        return null;
      },
      async run() {
        db.statements.push({ sql, args });
        if (sql.includes("UPDATE webhook_events SET status='processing'")) return { meta: { changes: 1 } };
        if (sql.includes("INSERT OR IGNORE INTO billing_customers")) {
          db.customerOwner = { user_id: args[0] };
          return { meta: { changes: 1 } };
        }
        return { meta: { changes: 1 } };
      },
    }; } };
  }
  async batch(statements) {
    this.statements.push(...statements.map((statement) => ({ sql: statement.sql || "" })));
    return [];
  }
}

describe("Dodo subscription projection", () => {
  it("maps a signed subscription from server-authored metadata when the checkout attempt lives in another D1", async () => {
    const event = {
      type: "subscription.active",
      business_id: "bus_test",
      timestamp: "2026-12-03T15:16:02.000Z",
      data: {
        payload_type: "Subscription",
        subscription_id: "sub_test",
        status: "active",
        brand_id: "brnd_test",
        product_id: "pdt_test",
        customer: { customer_id: "cus_test" },
        metadata: {
          onereply_user_id: "user_test",
          onereply_checkout_attempt_id: "attempt_from_local_d1",
        },
      },
    };
    const testEnv = {
      ...env,
      DB: new ProjectionD1(event),
    };

    await processDodoWebhookEvent(testEnv, "evt_test");

    assert.ok(testEnv.DB.customerOwner, "the Dodo customer should be linked to the verified Clerk user");
    assert.ok(testEnv.DB.statements.some(({ sql }) => sql.includes("INSERT INTO subscriptions")), "the subscription should be projected");
    assert.ok(
      testEnv.DB.statements.some(({ sql }) => sql.includes("UPDATE checkout_attempts SET status=?")),
      "the matching attempt update should be harmless when no local row exists"
    );
  });

  it("does not project an event when another worker already holds its lease", async () => {
    const event = { business_id: "bus_test", data: {} };
    const testEnv = { ...env, DB: new ProjectionD1(event) };
    testEnv.DB.prepare = (sql) => ({ bind() { return {
      async run() { return { meta: { changes: 0 } }; },
      async first() { return null; },
    }; } });

    await processDodoWebhookEvent(testEnv, "evt_claimed");
    assert.equal(testEnv.DB.statements.length, 0);
  });
});


describe("Complimentary grant & paid subscription edge cases + payment audit trail", () => {
  it("supersedes an active complimentary grant when a paid Creator subscription activates via webhook", async () => {
    const event = {
      type: "subscription.active",
      business_id: "bus_test",
      timestamp: "2026-12-26T10:00:00.000Z",
      data: {
        payload_type: "Subscription",
        subscription_id: "sub_paid_upgrade",
        status: "active",
        brand_id: "brnd_test",
        product_id: "pdt_test",
        next_billing_date: "2027-01-26T10:00:00.000Z",
        customer: { customer_id: "cus_grant_user" },
        metadata: {
          onereply_user_id: "user_with_grant",
          onereply_checkout_attempt_id: "attempt_upgrade_1",
        },
      },
    };
    const db = new ProjectionD1(event);
    const origPrepare = db.prepare.bind(db);
    db.prepare = (sql) => {
      const base = origPrepare(sql);
      return {
        bind(...args) {
          const stmt = base.bind(...args);
          return {
            ...stmt,
            async all() {
              if (sql.includes("FROM user_access_grants")) {
                return { results: [{ id: "grn_active_123" }] };
              }
              return { results: [] };
            },
          };
        },
      };
    };

    const testEnv = { ...env, DB: db };
    await processDodoWebhookEvent(testEnv, "evt_upgrade_from_grant");

    assert.ok(
      db.statements.some(({ sql }) => sql.includes("UPDATE user_access_grants") && sql.includes("system:dodo_webhook")),
      "active complimentary grant should be revoked/superseded when paid subscription activates"
    );
    assert.ok(
      db.statements.some(({ sql }) => sql.includes("INSERT INTO admin_audit_log") && sql.includes("supersede_grant_by_subscription")),
      "superseded grant should be recorded in admin_audit_log"
    );
    assert.ok(
      db.statements.some(({ sql }) => sql.includes("INSERT INTO billing_events")),
      "billing audit events should be recorded"
    );
  });

  it("records payment.succeeded webhooks into webhook_events and billing_events", async () => {
    const event = {
      type: "payment.succeeded",
      business_id: "bus_test",
      timestamp: "2026-12-26T10:05:00.000Z",
      data: {
        payload_type: "Payment",
        payment_id: "pay_123",
        subscription_id: "sub_paid_upgrade",
        total_amount: 499,
        currency: "USD",
        customer: { customer_id: "cus_grant_user" },
        metadata: { onereply_user_id: "user_with_grant" },
      },
    };
    const db = new ProjectionD1(event);
    const testEnv = { ...env, DB: db };

    await processDodoWebhookEvent(testEnv, "evt_payment_ok");

    assert.ok(
      db.statements.some(({ sql }) => sql.includes("UPDATE webhook_events SET status='processed'")),
      "payment webhook should be marked processed"
    );
    assert.ok(
      db.statements.some(({ sql }) => sql.includes("INSERT INTO billing_events")),
      "payment webhook should be audited in billing_events"
    );
  });

  it("blocks admin complimentary grant with 409 while user has an active or uncompleted paid subscription", async () => {
    const { signAdminToken } = await import("../src/services/adminToken.ts");
    const secret = "test_admin_secret_at_least_32_characters_long";
    const { token } = await signAdminToken("admin", secret, 3600);

    const billingEvents = [];
    const mockDb = {
      prepare(sql) {
        return {
          bind(...args) {
            return {
              async first() {
                if (sql.includes("SELECT id, plan, status FROM users")) {
                  return { id: "user_paid", plan: "free", status: "active" };
                }
                if (sql.includes("FROM subscriptions")) {
                  return {
                    subscription_id: "sub_live_1",
                    customer_id: "cus_1",
                    product_id: "pdt_test",
                    status: "cancelled",
                    cancel_at_next_billing_date: 1,
                    current_period_start: "2026-12-01T00:00:00Z",
                    current_period_end: "2027-01-01T00:00:00Z",
                    past_due_ends_at: null,
                    environment: "test_mode",
                    business_id: "bus_test",
                  };
                }
                return null;
              },
              async run() {
                if (sql.includes("INSERT INTO billing_events")) {
                  billingEvents.push(args);
                }
                return { meta: { changes: 1 } };
              },
            };
          },
        };
      },
    };

    const res = await app.request(
      "/api/admin/users/user_paid/grants",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey: "pro",
          expiresAt: Math.floor(Date.now() / 1000) + 7 * 86400,
          reason: "Bonus week",
        }),
      },
      {
        ...env,
        DB: mockDb,
        ADMIN_USERNAME: "admin",
        ADMIN_PASSWORD: "super_secret_password_123",
        ADMIN_TOKEN_SECRET: secret,
      }
    );

    assert.equal(res.status, 409);
    const json = await res.json();
    assert.match(json.error, /Wait until the paid plan completes/i);
    assert.equal(billingEvents.length, 1, "blocked grant attempt should be logged in billing_events");
  });

  it("allows admin complimentary grant after a previous paid subscription has completed", async () => {
    const { signAdminToken } = await import("../src/services/adminToken.ts");
    const { SqliteD1 } = await import("./helpers/sqlite-d1.mjs");
    const db = new SqliteD1();
    const secret = "test_admin_secret_at_least_32_characters_long";
    const { token } = await signAdminToken("admin", secret, 3600);

    await db.prepare("INSERT INTO users (id, email, plan, status) VALUES (?, ?, 'free', 'active')")
      .bind("user_expired_paid", "past@example.com")
      .run();
    await db
      .prepare(
        `INSERT INTO subscriptions (environment, business_id, subscription_id, user_id, customer_id, product_id, status, current_period_end)
         VALUES ('test_mode', 'bus_test', 'sub_old_1', 'user_expired_paid', 'cus_old_1', 'pdt_test', 'cancelled', '2026-01-01T00:00:00Z')`
      )
      .run();

    const res = await app.request(
      "/api/admin/users/user_expired_paid/grants",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey: "pro",
          expiresAt: Math.floor(Date.now() / 1000) + 14 * 86400,
          reason: "Win-back complimentary grant",
        }),
      },
      {
        ...env,
        DB: db,
        ADMIN_USERNAME: "admin",
        ADMIN_PASSWORD: "super_secret_password_123",
        ADMIN_TOKEN_SECRET: secret,
      }
    );

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.entitlements.accessSource, "complimentary_grant");
  });
});


describe("Failed payment & abandoned checkout recovery", () => {
  it("marks checkout_attempts as failed when payment.failed arrives so the user can retry immediately", async () => {
    const event = {
      type: "payment.failed",
      business_id: "bus_test",
      timestamp: "2026-12-26T10:15:00.000Z",
      data: {
        payload_type: "Payment",
        payment_id: "pay_declined_1",
        total_amount: 499,
        currency: "USD",
        error_code: "card_declined",
        error_message: "Insufficient funds",
        customer: { customer_id: "cus_retry_user" },
        metadata: {
          onereply_user_id: "user_retry",
          onereply_checkout_attempt_id: "attempt_declined_1",
        },
      },
    };
    const db = new ProjectionD1(event);
    await processDodoWebhookEvent({ ...env, DB: db }, "evt_pay_failed");

    assert.ok(
      db.statements.some(({ sql }) => sql.includes("UPDATE checkout_attempts") && sql.includes("status='failed'")),
      "payment.failed webhook should mark the pending checkout attempt as failed"
    );
  });
});
