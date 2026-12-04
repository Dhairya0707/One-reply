import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { emitLangfuseMetadata } from "../src/services/observability.ts";

describe("Langfuse privacy boundary", () => {
  it("sends operational metadata without user content or identifiers", async () => {
    const originalFetch = globalThis.fetch;
    let postedBody = "";
    globalThis.fetch = async (_url, init) => {
      postedBody = String(init?.body || "");
      return new Response(null, { status: 202 });
    };

    try {
      let backgroundTask;
      emitLangfuseMetadata({
        LANGFUSE_PUBLIC_KEY: "public-test",
        LANGFUSE_SECRET_KEY: "secret-test",
      }, (task) => { backgroundTask = task; }, {
        traceId: "trace-id",
        requestId: "request-id",
        operation: "generation",
        provider: "groq",
        model: "test-model",
        outcome: "succeeded",
        latencyMs: 25,
        inputTokens: 10,
        outputTokens: 5,
        totalTokens: 15,
        input: "PRIVATE_POST_CONTENT",
        output: "PRIVATE_GENERATED_REPLY",
        userId: "private-user-id",
      });
      await backgroundTask;

      assert.ok(postedBody.includes("request-id"));
      assert.ok(postedBody.includes("test-model"));
      assert.ok(!postedBody.includes("PRIVATE_POST_CONTENT"));
      assert.ok(!postedBody.includes("PRIVATE_GENERATED_REPLY"));
      assert.ok(!postedBody.includes("private-user-id"));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("includes input, output, userId, and rich metadata when LANGFUSE_LOG_CONTENT is true", async () => {
    const originalFetch = globalThis.fetch;
    let postedBody = "";
    globalThis.fetch = async (_url, init) => {
      postedBody = String(init?.body || "");
      return new Response(null, { status: 202 });
    };

    try {
      let backgroundTask;
      emitLangfuseMetadata({
        LANGFUSE_PUBLIC_KEY: "public-test",
        LANGFUSE_SECRET_KEY: "secret-test",
        LANGFUSE_LOG_CONTENT: "true",
      }, (task) => { backgroundTask = task; }, {
        traceId: "trace-id",
        requestId: "request-id",
        operation: "generation",
        provider: "groq",
        model: "qwen/qwen3.8-27b",
        outcome: "succeeded",
        latencyMs: 120,
        inputTokens: 100,
        outputTokens: 25,
        totalTokens: 125,
        plan: "pro",
        fallbackUsed: false,
        metadata: { tone: "casual", tactic: "question" },
        input: { post: "SAMPLE_POST_BODY" },
        output: { text: "SAMPLE_REPLY_BODY" },
        userId: "user_123",
      });
      await backgroundTask;

      assert.ok(postedBody.includes("SAMPLE_POST_BODY"));
      assert.ok(postedBody.includes("SAMPLE_REPLY_BODY"));
      assert.ok(postedBody.includes("user_123"));
      assert.ok(postedBody.includes("gen_ai.usage.input_tokens"));
      assert.ok(postedBody.includes("fallbackUsed"));
      assert.ok(postedBody.includes("question"));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
