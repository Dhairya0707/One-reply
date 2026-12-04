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
});
