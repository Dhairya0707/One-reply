import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAssistantMessageOutput,
  buildOpenAiChatMessagesInput,
  emitLangfuseMetadata,
  emitLangfuseScore,
} from "../src/services/observability.ts";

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
        ENVIRONMENT: "production",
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
      assert.ok(!postedBody.includes("langfuse.trace.input"));
      assert.ok(!postedBody.includes("langfuse.trace.output"));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("emits Langfuse v4 root I/O, typed steps, OpenAI chat messages + multimodal parts, model params, and levels", async () => {
    const originalFetch = globalThis.fetch;
    let postedJson = null;
    globalThis.fetch = async (_url, init) => {
      postedJson = JSON.parse(String(init?.body || "{}"));
      return new Response(null, { status: 202 });
    };

    try {
      let backgroundTask;
      const attemptInput = buildOpenAiChatMessagesInput({
        prompt: "A".repeat(20000),
        imageUrl: "https://pbs.twimg.com/media/test.jpg",
      });
      emitLangfuseMetadata({
        LANGFUSE_PUBLIC_KEY: "cmxm37gqb003zad0jdtv36ywh",
        LANGFUSE_SECRET_KEY: "sk-lf-test",
        LANGFUSE_LOG_CONTENT: "true",
      }, (task) => { backgroundTask = task; }, {
        traceId: "trace-video-1",
        requestId: "req-video-1",
        operation: "generation",
        provider: "groq",
        model: "qwen/qwen3.8-27b",
        outcome: "succeeded",
        latencyMs: 900,
        sessionId: "x_2131975538143298013",
        promptVersion: "generate-v5",
        tags: ["video", "groq", "fallback"],
        fallbackUsed: true,
        input: { post: "test", imageUrl: "https://pbs.twimg.com/media/test.jpg" },
        output: { text: "nice rainbow" },
        steps: [{
          name: "resolve-x-video",
          type: "tool",
          startedAtMs: 1700000000000,
          endedAtMs: 1700000000180,
          outcome: "succeeded",
          input: { hasClientVideoUrl: false },
          output: { videoResolved: true, source: "syndication" },
          attributes: { videoResolved: true, source: "syndication" },
        }],
        attempts: [
          {
            observationId: "obs_attempt_1",
            attemptOrder: 1,
            provider: "nvidia",
            model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
            outcome: "failed",
            latencyMs: 500,
            startedAtMs: 1700000000180,
            endedAtMs: 1700000000680,
            statusCode: 503,
            errorMessage: "NVIDIA HTTP 503",
            modelParameters: { temperature: 0.7, max_tokens: 2048 },
            input: attemptInput,
          },
          {
            observationId: "obs_attempt_2",
            attemptOrder: 2,
            provider: "groq",
            model: "qwen/qwen3.8-27b",
            outcome: "succeeded",
            latencyMs: 220,
            startedAtMs: 1700000000680,
            endedAtMs: 1700000000900,
            inputTokens: 410,
            outputTokens: 60,
            totalTokens: 470,
            reasoningTokens: 15,
            modelParameters: { temperature: 0.7, max_tokens: 1000, reasoning_effort: "low" },
            input: attemptInput,
            output: buildAssistantMessageOutput("nice rainbow", "short thinking"),
          },
        ],
      });
      await backgroundTask;

      const spans = postedJson.resourceSpans[0].scopeSpans[0].spans;
      assert.equal(spans.length, 4);
      assert.equal(spans[0].name, "onereply.generation");
      assert.equal(spans[1].name, "resolve-x-video");
      assert.equal(spans[2].name, "generate-response");
      assert.equal(spans[2].status.code, 2);
      assert.equal(spans[3].name, "generate-response");
      assert.equal(spans[3].spanId, "obs_attempt_2");

      const rootAttrs = Object.fromEntries(spans[0].attributes.map((a) => [a.key, a.value]));
      assert.ok(rootAttrs["langfuse.observation.input"]?.stringValue);
      assert.ok(rootAttrs["langfuse.observation.output"]?.stringValue);
      assert.equal(rootAttrs["langfuse.version"]?.stringValue, "generate-v5");
      assert.equal(rootAttrs["langfuse.session.id"]?.stringValue, "x_2131975538143298013");

      const stepAttrs = Object.fromEntries(spans[1].attributes.map((a) => [a.key, a.value]));
      assert.equal(stepAttrs["langfuse.observation.type"]?.stringValue, "tool");

      const failedAttrs = Object.fromEntries(spans[2].attributes.map((a) => [a.key, a.value]));
      assert.equal(failedAttrs["langfuse.observation.level"]?.stringValue, "ERROR");
      assert.equal(failedAttrs["langfuse.observation.status_message"]?.stringValue, "NVIDIA HTTP 503");

      const genAttrs = Object.fromEntries(spans[3].attributes.map((a) => [a.key, a.value]));
      assert.equal(genAttrs["langfuse.observation.level"]?.stringValue, "DEFAULT");
      assert.ok(genAttrs["langfuse.observation.model.parameters"]?.stringValue.includes("reasoning_effort"));
      // Truncated oversized prompt must remain valid JSON for Langfuse message formatting
      const parsedGenInput = JSON.parse(genAttrs["langfuse.observation.input"].stringValue);
      assert.equal(parsedGenInput[0].role, "user");
      assert.equal(parsedGenInput[0].content[1].type, "image_url");
      const parsedGenOutput = JSON.parse(genAttrs["langfuse.observation.output"].stringValue);
      assert.equal(parsedGenOutput.role, "assistant");
      assert.equal(parsedGenOutput.content, "nice rainbow");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("emitLangfuseScore enforces privacy boundary on feedback comments", async () => {
    const originalFetch = globalThis.fetch;
    const bodies = [];
    globalThis.fetch = async (_url, init) => {
      bodies.push(JSON.parse(String(init?.body || "{}")));
      return new Response(null, { status: 202 });
    };

    try {
      let t1;
      emitLangfuseScore({
        LANGFUSE_PUBLIC_KEY: "public-test",
        LANGFUSE_SECRET_KEY: "secret-test",
      }, (task) => { t1 = task; }, {
        scoreId: "feedback_1",
        traceId: "trace-1",
        name: "user_feedback",
        value: 0,
        comment: "PRIVATE_FEEDBACK_NOTE",
        metadata: { rating: "down", reasons: "missed_context" },
      });
      await t1;
      assert.equal(bodies[0].comment, undefined);
      assert.equal(bodies[0].value, 0);

      let t2;
      emitLangfuseScore({
        LANGFUSE_PUBLIC_KEY: "public-test",
        LANGFUSE_SECRET_KEY: "secret-test",
        LANGFUSE_LOG_CONTENT: "true",
      }, (task) => { t2 = task; }, {
        scoreId: "feedback_2",
        traceId: "trace-2",
        name: "user_feedback",
        value: 1,
        comment: "Nailed the video joke",
        metadata: { rating: "up", reasons: "none" },
      });
      await t2;
      assert.equal(bodies[1].comment, "Nailed the video joke");
      assert.equal(bodies[1].value, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
