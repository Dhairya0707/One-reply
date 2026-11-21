import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";

// Helper to create a valid unexpired test Clerk JWT for testing
function createTestClerkToken(userId = "user_test_12345", email = "test@onereply.app") {
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: userId,
    email,
    exp: now + 3600, // 1 hour in future
    nbf: now - 10,
    iss: "https://clerk.onereply.app",
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${b64(header)}.${b64(payload)}.mock_signature`;
}

// Mock D1 Database in-memory execution for unit tests
class MockD1Database {
  constructor() {
    this.users = new Map();
    this.preferences = new Map();
    this.voiceProfiles = new Map();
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
            if (query.includes("SELECT * FROM user_preferences")) {
              return db.preferences.get(params[0]) || null;
            }
            if (query.includes("SELECT profile_markdown")) {
              return db.voiceProfiles.get(params[0]) || null;
            }
            if (query.includes("SELECT generation_count")) {
              const key = `${params[0]}_${params[1]}`;
              return db.dailyUsage.get(key) || { generation_count: 0, refine_count: 0 };
            }
            return null;
          },
          async run() {
            if (query.includes("INSERT INTO users")) {
              db.users.set(params[0], { id: params[0], email: params[1], plan: "free" });
            }
            if (query.includes("INSERT INTO user_preferences")) {
              db.preferences.set(params[0], {
                user_id: params[0],
                tone: params[1],
                style: params[2],
                length: params[3],
                allow_emoji: params[4],
                tactic: params[5],
                pitch: params[6],
                spin: params[7],
                algo_mode: params[8],
                human_tone: params[9],
                context_aware: params[10],
              });
            }
            if (query.includes("INSERT INTO daily_usage")) {
              const key = `${params[0]}_${params[1]}`;
              const prev = db.dailyUsage.get(key) || { generation_count: 0, refine_count: 0 };
              if (query.includes("generation_count + 1")) {
                prev.generation_count++;
              }
              if (query.includes("refine_count + 1")) {
                prev.refine_count++;
              }
              db.dailyUsage.set(key, prev);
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
  GROQ_API_KEYS: "gsk_mock_key_1,gsk_mock_key_2",
  NVIDIA_API_KEY: "nvapi_mock_key",
  FREE_DAILY_LIMIT: "20",
  PRO_DAILY_LIMIT: "500",
};

describe("OneReply Cloudflare Workers API — Comprehensive Test Suite", () => {
  it("GET /health should return 200 with service status & provider pool info", async () => {
    const res = await app.request("/health", { method: "GET" }, mockEnv);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
    assert.equal(data.service, "onereply-api");
    assert.equal(data.providers.groq.configured, true);
    assert.equal(data.providers.groq.keyCount, 2);
    assert.equal(data.providers.nvidia.configured, true);
  });

  it("GET /api/me should reject unauthenticated requests with 401", async () => {
    const res = await app.request("/api/me", { method: "GET" }, mockEnv);
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.ok(data.error.includes("Unauthorized"));
  });

  it("GET /api/me should return authenticated user info with valid Clerk JWT", async () => {
    const token = createTestClerkToken("user_alex_123", "alex@onereply.app");
    const res = await app.request(
      "/api/me",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      },
      mockEnv
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.id, "user_alex_123");
    assert.equal(data.email, "alex@onereply.app");
    assert.equal(data.plan, "free");
  });

  it("PUT /api/preferences should validate and save user preferences", async () => {
    const token = createTestClerkToken("user_alex_123");
    const payload = {
      tone: "Sharp",
      style: "Expert",
      length: "Short",
      allowEmoji: false,
      tactic: "value_first",
      pitch: "off",
      spin: "steady",
      algoMode: true,
      humanTone: true,
      contextAware: true,
    };

    const putRes = await app.request(
      "/api/preferences",
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      mockEnv
    );
    assert.equal(putRes.status, 200);

    const getRes = await app.request(
      "/api/preferences",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      },
      mockEnv
    );
    assert.equal(getRes.status, 200);
    const data = await getRes.json();
    assert.equal(data.tone, "Sharp");
    assert.equal(data.style, "Expert");
    assert.equal(data.allowEmoji, false);
    assert.equal(data.algoMode, true);
  });

  it("GET /api/usage should return atomic daily quota and remaining count", async () => {
    const token = createTestClerkToken("user_alex_123");
    const res = await app.request(
      "/api/usage",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      },
      mockEnv
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.plan, "free");
    assert.equal(data.limit, 20);
    assert.equal(data.remaining, 20);
    assert.ok(data.resetAt.endsWith("Z"));
  });

  it("POST /api/generate should reject invalid request payload with 400", async () => {
    const token = createTestClerkToken("user_alex_123");
    const res = await app.request(
      "/api/generate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // missing 'post'
          take: "Invalid payload without post text",
        }),
      },
      mockEnv
    );
    assert.equal(res.status, 400);
  });
});
