import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { signExtensionToken, verifyExtensionToken } from "../src/middleware/auth.ts";

// Helper to create a valid unexpired test Clerk JWT for testing
function createTestClerkToken(userId = "user_test_12345", email = "test@onereply.app") {
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: userId,
    email,
    exp: now + 3600,
    nbf: now - 10,
    iss: "https://clerk.onereply.app",
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${b64(header)}.${b64(payload)}.mock_signature`;
}

class MockD1Database {
  constructor() {
    this.users = new Map();
    this.dailyUsage = new Map();
  }

  prepare(query) {
    const db = this;
    return {
      bind(...params) {
        return {
          async first() {
            if (query.includes("SELECT plan FROM users")) {
              const u = db.users.get(params[0]);
              return u ? { plan: u.plan } : null;
            }
            if (query.includes("SELECT created_at FROM users")) {
              return { created_at: Math.floor(Date.now() / 1000) };
            }
            if (query.includes("SELECT generation_count")) {
              return { generation_count: 5, refine_count: 2 };
            }
            return null;
          },
          async run() {
            if (query.includes("INSERT INTO users")) {
              db.users.set(params[0], { id: params[0], email: params[1], plan: "free" });
            }
            return { success: true };
          },
        };
      },
    };
  }
}

const mockEnv = {
  DB: new MockD1Database(),
  ENVIRONMENT: "test",
  CLERK_SECRET_KEY: "test_secret_key_for_hmac_123",
  FREE_DAILY_LIMIT: "20",
  PRO_DAILY_LIMIT: "500",
};

describe("OneReply Extension Long-Lived Token & Auth Suite", () => {
  it("signExtensionToken should produce valid verifiable HMAC token", async () => {
    const secret = "test_secret_123";
    const token = await signExtensionToken(
      { sub: "user_longlived_456", email: "long@onereply.app", plan: "free" },
      secret,
      86400
    );

    assert.ok(token.startsWith("onereply_ext_"));
    const verified = await verifyExtensionToken(token, secret);
    assert.ok(verified);
    assert.equal(verified.sub, "user_longlived_456");
    assert.equal(verified.email, "long@onereply.app");
    assert.equal(verified.plan, "free");
  });

  it("verifyExtensionToken should reject tampered token", async () => {
    const secret = "test_secret_123";
    const token = await signExtensionToken(
      { sub: "user_legit", email: "legit@onereply.app" },
      secret,
      86400
    );

    const tampered = token + "corrupted";
    const verified = await verifyExtensionToken(tampered, secret).catch(() => null);
    assert.equal(verified, null);
  });

  it("POST /api/auth/extension-token should exchange Clerk JWT for 90-day extension token", async () => {
    const clerkToken = createTestClerkToken("user_alex_999", "alex@onereply.app");
    const res = await app.request(
      "/api/auth/extension-token",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${clerkToken}`,
          "Content-Type": "application/json",
        },
      },
      mockEnv
    );

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.token.startsWith("onereply_ext_"));
    assert.equal(data.user.id, "user_alex_999");
    assert.equal(data.user.email, "alex@onereply.app");
    assert.equal(data.expiresIn, 90 * 24 * 60 * 60);
  });

  it("GET /api/me should authenticate successfully with 90-day extension token", async () => {
    const secret = mockEnv.CLERK_SECRET_KEY;
    const extToken = await signExtensionToken(
      { sub: "user_extension_user_1", email: "extuser@onereply.app", plan: "free" },
      secret,
      90 * 24 * 60 * 60
    );

    const res = await app.request(
      "/api/me",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${extToken}` },
      },
      mockEnv
    );

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.id, "user_extension_user_1");
    assert.equal(data.email, "extuser@onereply.app");
    assert.equal(data.isGuest, false);
  });

  it("GET /api/usage should return atomic quota for user with extension token", async () => {
    const secret = mockEnv.CLERK_SECRET_KEY;
    const extToken = await signExtensionToken(
      { sub: "user_extension_user_1", email: "extuser@onereply.app", plan: "free" },
      secret,
      90 * 24 * 60 * 60
    );

    const res = await app.request(
      "/api/usage",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${extToken}` },
      },
      mockEnv
    );

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.isGuest, false);
    assert.equal(data.userEmail, "extuser@onereply.app");
    assert.equal(data.limit, 20);
    assert.equal(data.generationCount, 5);
  });
});
