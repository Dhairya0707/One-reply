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
    assert.ok(testEnv.DB.statements.some(({ sql }) => sql.includes("UPDATE checkout_attempts SET status='succeeded'")), "the matching attempt update should be harmless when no local row exists");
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
