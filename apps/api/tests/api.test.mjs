import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { SqliteD1 } from "./helpers/sqlite-d1.mjs";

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

const mockEnv = {
  DB: new SqliteD1(),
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
      useMyVoice: false,
      tactic: "value_first",
      pitch: "off",
      spin: "steady",
      algoMode: true,
      humanTone: true,
      contextAware: true,
      autoStart: true,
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
    assert.equal(data.useMyVoice, false);
    assert.equal(data.algoMode, true);
    assert.equal(data.autoStart, true);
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

  it("POST /api/voice/analyze uses NVIDIA Super VL and includes thought-style notes", async () => {
    const token = createTestClerkToken("user_voice_primary");
    const originalFetch = globalThis.fetch;
    let requestBody;
    globalThis.fetch = async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return new Response(JSON.stringify({
        model: requestBody.model,
        choices: [{ message: { content: "### Voice\n- Evidence-led", reasoning_content: "" } }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
      const res = await app.request("/api/voice/analyze", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ posts: ["A post"], replies: ["A reply"], notes: "I challenge unsupported claims." }),
      }, mockEnv);
      assert.equal(res.status, 200);
      assert.equal(requestBody.model, "nvidia/nemotron-3.5-super-vl-120b-a12b");
      assert.match(requestBody.messages[0].content[0].text, /I challenge unsupported claims/);
      assert.match(requestBody.messages[0].content[0].text, /thinking habits/);
      assert.equal((await res.json()).profile, "### Voice\n- Evidence-led");
    } finally { globalThis.fetch = originalFetch; }
  });

  it("Voice synthesis includes only enabled preferences from the requesting account when selected", async () => {
    const originalFetch = globalThis.fetch;
    const request = (user, path, method, body) => app.request(path, {
      method, headers: { Authorization: `Bearer ${createTestClerkToken(user)}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }, mockEnv);
    let prompt = "";
    globalThis.fetch = async (_url, options) => {
      prompt = JSON.parse(options.body).messages[0].content[0].text;
      return Response.json({ choices: [{ message: { content: "### Writing Voice\n- Short and direct" } }] });
    };
    try {
      for (const [user, enabled, includeReplyMemory, preference, expected] of [
        ["voice_memory_selected", true, true, "Favor restrained humor.", 1],
        ["voice_memory_disabled", false, true, "Prefer vivid examples.", 0],
        ["voice_memory_unselected", true, false, "Prefer rhetorical questions.", 0],
      ]) {
        assert.equal((await request(user, "/api/reply-memory", "PUT", { enabled })).status, 200);
        assert.equal((await request(user, "/api/reply-memory/preferences", "POST", { preference })).status, 201);
        const response = await request(user, "/api/voice/analyze", "POST", { posts: ["A sample"], includeReplyMemory });
        assert.equal(response.status, 200);
        assert.equal((await response.json()).replyMemoryCount, expected);
        assert.equal(prompt.includes(preference), Boolean(expected));
        if (user !== "voice_memory_selected") assert.doesNotMatch(prompt, /Favor restrained humor/);
      }
    } finally { globalThis.fetch = originalFetch; }
  });

  it("POST /api/voice/analyze falls back from Super VL to Lightning", async () => {
    const token = createTestClerkToken("user_voice_fallback");
    const originalFetch = globalThis.fetch;
    const models = [];
    globalThis.fetch = async (_url, options) => {
      const body = JSON.parse(options.body);
      models.push(body.model);
      if (models.length === 1) return new Response("unavailable", { status: 503 });
      return new Response(JSON.stringify({
        model: body.model,
        choices: [{ message: { content: "### Fallback profile" } }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
      const res = await app.request("/api/voice/analyze", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ replies: ["A useful reply"] }),
      }, mockEnv);
      assert.equal(res.status, 200);
      assert.deepEqual(models, [
        "nvidia/nemotron-3.5-super-vl-120b-a12b",
        "nvidia/nemotron-3.5-lightning-30b-a3b",
      ]);
      assert.equal((await res.json()).profile, "### Fallback profile");
    } finally { globalThis.fetch = originalFetch; }
  });

  it("POST /api/voice/analyze enforces the agreed 40 post and 50 reply caps", async () => {
    const token = createTestClerkToken("user_voice_caps");
    const res = await app.request("/api/voice/analyze", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ posts: Array(41).fill("post"), replies: Array(50).fill("reply") }),
    }, mockEnv);
    assert.equal(res.status, 400);
  });
});

describe("Voice Studio recovery", () => {
  const batch = {
    posts: Array.from({ length: 40 }, (_, i) => "post-" + i + " text".repeat(900)),
    replies: Array.from({ length: 50 }, (_, i) => "reply-" + i + " text".repeat(900)),
    notes: "Preserve this preference.",
  };
  async function run(user, provider) {
    const original = globalThis.fetch;
    const db = new SqliteD1();
    globalThis.fetch = async (url, options) => {
      assert.match(String(url), /^https:\/\/integrate\.api\.nvidia\.com\//);
      return provider(JSON.parse(options.body));
    };
    try {
      const response = await app.request("/api/voice/analyze", {
        method: "POST",
        headers: { Authorization: "Bearer " + createTestClerkToken(user), "Content-Type": "application/json" },
        body: JSON.stringify(batch),
      }, { ...mockEnv, DB: db });
      const row = await db.prepare("SELECT voice_analysis_count, voice_analysis_reserved FROM daily_usage WHERE user_id=?").bind(user).first();
      return { status: response.status, data: await response.json(), usage: [row.voice_analysis_count, row.voice_analysis_reserved] };
    } finally { globalThis.fetch = original; }
  }
  it("retains all 90 samples, retries incomplete outputs and charges exactly once", async () => {
    const attempts = [];
    const result = await run("voice_recovery", body => {
      attempts.push(body);
      const n = attempts.length;
      return Response.json({ choices: [{ finish_reason: n === 2 ? "length" : "stop",
        message: { content: n === 1 ? "  " : n === 2 ? "incomplete" : "### Writing Voice\n- Short sentences." } }] });
    });
    assert.equal(result.status, 200);
    assert.equal(new Set(attempts.map(a => a.model)).size, 3);
    for (const [i, body] of attempts.entries()) {
      assert.equal(body.reasoning_budget, 0);
      const prompt = body.messages[0].content[0].text;
      assert.ok(prompt.length < (i ? 16000 : 32000));
      assert.match(prompt, /40\. post-39/);
      assert.match(prompt, /50\. reply-49/);
      assert.match(prompt, /Preserve this preference/);
    }
    assert.match(result.data.profile, /Short sentences/);
    assert.deepEqual(result.usage, [1, 0]);
  });
  it("releases quota and protects provider details after all attempts fail", async () => {
    const result = await run("voice_unavailable", () => new Response("private diagnostic", { status: 503 }));
    assert.equal(result.status, 503);
    assert.equal(result.data.code, "VOICE_SYNTHESIS_UNAVAILABLE");
    assert.doesNotMatch(result.data.error, /private diagnostic/);
    assert.deepEqual(result.usage, [0, 0]);
  });
});
