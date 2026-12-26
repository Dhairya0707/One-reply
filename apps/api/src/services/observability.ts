import type { Bindings } from "../types.js";

export function generateRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

export function extractTraceId(traceparent: string | undefined): string | null {
  if (!traceparent) return null;
  const parts = traceparent.trim().split("-");
  if (parts.length !== 4) return null;
  const traceId = parts[1];
  return /^[0-9a-f]{32}$/i.test(traceId) ? traceId.toLowerCase() : null;
}

export function logStructured(
  level: "info" | "warn" | "error",
  event: string,
  fields: Record<string, string | number | boolean | null | undefined>
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    ...fields,
  };
  if (level === "error") {
    console.error(JSON.stringify(payload));
  } else if (level === "warn") {
    console.warn(JSON.stringify(payload));
  } else {
    console.log(JSON.stringify(payload));
  }
}

export type LangfuseObservationType =
  | "span"
  | "generation"
  | "event"
  | "embedding"
  | "agent"
  | "tool"
  | "chain"
  | "retriever"
  | "guardrail"
  | "evaluator";

export interface TelemetryAttempt {
  observationId: string;
  attemptOrder: number;
  provider: "groq" | "nvidia" | "gemini";
  model: string;
  outcome: "succeeded" | "failed" | "timeout";
  latencyMs: number;
  startedAtMs: number;
  endedAtMs: number;
  statusCode?: number;
  errorMessage?: string;
  inputTokens?: number | null;
  outputTokens?: number | null;
  totalTokens?: number | null;
  reasoningTokens?: number | null;
  observationName?: string;
  modelParameters?: Record<string, string | number | boolean | null | undefined>;
  input?: unknown;
  output?: unknown;
}

export interface TelemetrySpanStep {
  name: string;
  type?: LangfuseObservationType;
  startedAtMs: number;
  endedAtMs: number;
  outcome?: "succeeded" | "failed";
  errorMessage?: string;
  input?: unknown;
  output?: unknown;
  attributes?: Record<string, string | number | boolean | null | undefined>;
}

export interface LangfuseAiMetadata {
  traceId: string;
  requestId: string;
  operation: "generation" | "refine" | "enhance" | "voice_analysis";
  provider: string;
  model: string;
  outcome: "succeeded" | "failed" | "timeout";
  latencyMs: number;
  startedAtMs?: number;
  endedAtMs?: number;
  inputTokens?: number | null;
  outputTokens?: number | null;
  totalTokens?: number | null;
  environment?: string;
  release?: string;
  userId?: string;
  plan?: string;
  sessionId?: string;
  promptVersion?: string;
  tags?: string[];
  fallbackUsed?: boolean;
  errorMessage?: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
  input?: unknown;
  output?: unknown;
  attempts?: TelemetryAttempt[];
  steps?: TelemetrySpanStep[];
}

export interface LangfuseScorePayload {
  scoreId: string;
  traceId: string;
  name: string;
  value: number;
  comment?: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
}

export function truncateTelemetryText(value: string, maxChars = 8000): string {
  if (value.length <= maxChars) return value;
  return `${value.slice(0, maxChars)}…[truncated]`;
}

/**
 * Truncates long string leaves inside objects/arrays BEFORE JSON serialization
 * so Langfuse always receives valid JSON (needed for OpenAI message formatting).
 */
function sanitizeValueForJson(value: unknown, maxLeafChars = 6000, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return truncateTelemetryText(value, maxLeafChars);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (depth >= 5) return "[nested]";
  if (Array.isArray(value)) {
    return value.slice(0, 24).map((item) => sanitizeValueForJson(item, maxLeafChars, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = sanitizeValueForJson(v, maxLeafChars, depth + 1);
    }
    return out;
  }
  return String(value);
}

function serializeTelemetryPayload(value: unknown, maxChars = 16000): string {
  if (typeof value === "string") return truncateTelemetryText(value, maxChars);

  for (const leafLimit of [8000, 3000, 1200, 400]) {
    const raw = JSON.stringify(sanitizeValueForJson(value, leafLimit));
    if (raw.length <= maxChars) return raw;
  }

  return JSON.stringify({
    truncated: true,
    preview: truncateTelemetryText(JSON.stringify(sanitizeValueForJson(value, 200)), Math.max(256, maxChars - 64)),
  });
}

function toUnixNanoString(ms: number): string {
  const safeMs = Number.isFinite(ms) && ms > 0 ? Math.trunc(ms) : Date.now();
  return (BigInt(safeMs) * 1_000_000n).toString();
}

function createSpanId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

export function buildOpenAiChatMessagesInput({
  prompt,
  imageUrl,
  imageUrls,
  videoUrl,
}: {
  prompt: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  videoUrl?: string | null;
}): Array<{ role: "user"; content: string | Array<Record<string, unknown>> }> {
  const safeVideo = videoUrl && /^(https:\/\/|data:video\/)/i.test(videoUrl) ? videoUrl : null;
  const uniqueImages: string[] = [];
  if (!safeVideo) {
    for (const url of [imageUrl, ...(imageUrls || [])]) {
      if (typeof url === "string" && url && !uniqueImages.includes(url)) {
        uniqueImages.push(url);
        if (uniqueImages.length >= 4) break;
      }
    }
  }

  if (!safeVideo && uniqueImages.length === 0) {
    return [{ role: "user", content: prompt }];
  }

  const content: Array<Record<string, unknown>> = [];
  if (safeVideo) {
    content.push({ type: "video_url", video_url: { url: safeVideo } });
  }
  content.push({ type: "text", text: prompt });
  for (const url of uniqueImages) {
    content.push({ type: "image_url", image_url: { url } });
  }
  return [{ role: "user", content }];
}

export function buildAssistantMessageOutput(
  text: string,
  reasoning?: string | null
): { role: "assistant"; content: string; reasoning_content?: string } {
  return {
    role: "assistant",
    content: text,
    ...(reasoning?.trim() ? { reasoning_content: reasoning.trim() } : {}),
  };
}

export function buildReplyMemoryStep({
  startedAtMs,
  endedAtMs,
  exposure,
  block,
  hasContext,
  logContent,
}: {
  startedAtMs: number;
  endedAtMs: number;
  exposure: "applied" | "comparison" | null;
  block: string;
  hasContext: boolean;
  logContent: boolean;
}): TelemetrySpanStep | null {
  if (!exposure && !block) return null;
  return {
    name: "select-reply-memory",
    type: "retriever",
    startedAtMs,
    endedAtMs,
    outcome: "succeeded",
    input: { hasContext },
    output: {
      exposure: exposure ?? "none",
      applied: exposure === "applied" && Boolean(block),
      preferenceCount: block ? Math.max(0, block.split("\n").length - 1) : 0,
      ...(logContent && block ? { block } : {}),
    },
    attributes: {
      exposure: exposure ?? "none",
      applied: exposure === "applied" && Boolean(block),
    },
  };
}

export function buildVideoResolveStep({
  startedAtMs,
  endedAtMs,
  postId,
  clientVideoUrl,
  resolvedVideoUrl,
  durationSec,
  logContent,
}: {
  startedAtMs: number;
  endedAtMs: number;
  postId?: string | null;
  clientVideoUrl?: string | null;
  resolvedVideoUrl?: string | null;
  durationSec?: number | null;
  logContent: boolean;
}): TelemetrySpanStep {
  const source = clientVideoUrl ? "client" : (resolvedVideoUrl ? "syndication" : "none");
  return {
    name: "resolve-x-video",
    type: "tool",
    startedAtMs,
    endedAtMs,
    outcome: resolvedVideoUrl ? "succeeded" : "failed",
    errorMessage: resolvedVideoUrl ? undefined : "No resolvable video asset",
    input: {
      hasClientVideoUrl: Boolean(clientVideoUrl),
      ...(logContent && postId ? { postId } : {}),
    },
    output: {
      videoResolved: Boolean(resolvedVideoUrl),
      source,
      durationSec: durationSec ?? null,
      ...(logContent && resolvedVideoUrl ? { videoUrl: resolvedVideoUrl } : {}),
    },
    attributes: {
      videoResolved: Boolean(resolvedVideoUrl),
      source,
      videoDurationSec: durationSec ?? undefined,
    },
  };
}

export function buildLiveWebSearchStep({
  webSearch,
  logContent,
}: {
  webSearch: {
    startedAtMs: number;
    endedAtMs: number;
    outcome: string;
    provider: string;
    fetchedLink: boolean;
    cacheHit: boolean;
    results: Array<unknown>;
    query?: string;
  };
  logContent: boolean;
}): TelemetrySpanStep {
  return {
    name: "live-web-search",
    type: "retriever",
    startedAtMs: webSearch.startedAtMs,
    endedAtMs: webSearch.endedAtMs,
    outcome: webSearch.outcome === "succeeded" ? "succeeded" : "failed",
    input: logContent && webSearch.query ? { query: webSearch.query } : undefined,
    output: {
      provider: webSearch.provider,
      fetchedLink: webSearch.fetchedLink,
      cacheHit: webSearch.cacheHit,
      resultCount: webSearch.results.length,
    },
    attributes: {
      provider: webSearch.provider,
      fetchedLink: webSearch.fetchedLink,
      cacheHit: webSearch.cacheHit,
      resultCount: webSearch.results.length,
      ...(logContent && webSearch.query ? { query: webSearch.query } : {}),
    },
  };
}

type OtlpAttr = {
  key: string;
  value: { stringValue?: string; intValue?: number; doubleValue?: number; boolValue?: boolean; arrayValue?: { values: Array<{ stringValue: string }> } };
};

function stripEnvQuotes(value?: string): string {
  return String(value || "").trim().replace(/^["']|["']$/g, "");
}

export function emitLangfuseMetadata(
  env: Partial<Bindings>,
  waitUntil: ((p: Promise<unknown>) => void) | undefined,
  meta: LangfuseAiMetadata
): void {
  const publicKey = stripEnvQuotes(env.LANGFUSE_PUBLIC_KEY);
  const secretKey = stripEnvQuotes(env.LANGFUSE_SECRET_KEY);
  if (!publicKey || !secretKey) return;
  const baseUrl = (stripEnvQuotes(env.LANGFUSE_BASE_URL) || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${publicKey}:${secretKey}`);
  const logContent = canLogContent(env);
  const nowMs = Date.now();
  const rootStartMs = meta.startedAtMs ?? Math.max(0, nowMs - Math.max(0, meta.latencyMs));
  const rootEndMs = Math.max(rootStartMs, meta.endedAtMs ?? nowMs);

  const extraMetaEntries = Object.entries(meta.metadata || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => [`langfuse.trace.metadata.${k}`, String(v)] as const);

  // Langfuse v4 recommends propagating trace-wide context onto every observation
  // so evaluators, filters, and cost breakdowns work at both root and child levels.
  const common: Record<string, string> = {
    "langfuse.trace.name": `onereply.${meta.operation}`,
    "langfuse.trace.metadata.requestId": meta.requestId,
    "langfuse.trace.metadata.provider": meta.provider,
    "langfuse.trace.metadata.outcome": meta.outcome,
    "langfuse.environment": meta.environment || "production",
    ...(meta.release ? { "langfuse.release": meta.release } : {}),
    ...(meta.promptVersion ? { "langfuse.version": meta.promptVersion } : {}),
    ...(meta.plan ? { "langfuse.trace.metadata.plan": meta.plan } : {}),
    ...(meta.promptVersion ? { "langfuse.trace.metadata.promptVersion": meta.promptVersion } : {}),
    ...(typeof meta.fallbackUsed === "boolean"
      ? { "langfuse.trace.metadata.fallbackUsed": String(meta.fallbackUsed) }
      : {}),
    ...(logContent && meta.userId ? { "langfuse.user.id": meta.userId } : {}),
    ...(logContent && meta.sessionId ? { "langfuse.session.id": meta.sessionId } : {}),
    ...(logContent && meta.errorMessage
      ? { "langfuse.trace.metadata.errorMessage": meta.errorMessage.slice(0, 500) }
      : {}),
    ...Object.fromEntries(extraMetaEntries),
  };

  const serializedRootInput =
    logContent && meta.input !== undefined ? serializeTelemetryPayload(meta.input) : null;
  const serializedRootOutput =
    logContent && meta.output !== undefined ? serializeTelemetryPayload(meta.output) : null;

  const rootId = createSpanId();
  const buildObservation = (
    id: string,
    name: string,
    type: LangfuseObservationType,
    startMs: number,
    endMs: number,
    outcome: "succeeded" | "failed" | "timeout",
    errMsg?: string
  ) => {
    const level = outcome === "succeeded" ? "DEFAULT" : "ERROR";
    const statusMessage = outcome === "succeeded"
      ? undefined
      : (logContent && errMsg ? truncateTelemetryText(errMsg, 500) : outcome);

    const attributes: OtlpAttr[] = [
      { key: "langfuse.observation.type", value: { stringValue: type } },
      { key: "langfuse.observation.level", value: { stringValue: level } },
      ...(statusMessage
        ? [{ key: "langfuse.observation.status_message", value: { stringValue: statusMessage } }]
        : []),
      ...Object.entries(common).map(([key, value]) => ({
        key,
        value: { stringValue: String(value) },
      })),
    ];

    return {
      traceId: meta.traceId,
      spanId: id,
      parentSpanId: id === rootId ? undefined : rootId,
      name,
      kind: 1,
      startTimeUnixNano: toUnixNanoString(startMs),
      endTimeUnixNano: toUnixNanoString(Math.max(startMs, endMs)),
      attributes,
      ...(outcome === "succeeded"
        ? {}
        : {
            status: { code: 2, message: statusMessage || outcome },
          }),
    };
  };

  const cleanTags = (meta.tags || []).filter(Boolean);
  const rootBase = buildObservation(
    rootId,
    `onereply.${meta.operation}`,
    "span",
    rootStartMs,
    rootEndMs,
    meta.outcome,
    meta.errorMessage
  );

  // Per Langfuse v4 OTEL migration guide: place overall request/response on the
  // root observation (`langfuse.observation.input` / `langfuse.observation.output`)
  // instead of the deprecated `langfuse.trace.input` / `langfuse.trace.output`.
  const rootSpan = {
    ...rootBase,
    attributes: [
      ...rootBase.attributes,
      ...(cleanTags.length > 0
        ? [{
            key: "langfuse.trace.tags",
            value: { arrayValue: { values: cleanTags.map((t) => ({ stringValue: t })) } },
          }]
        : []),
      ...(serializedRootInput !== null
        ? [{ key: "langfuse.observation.input", value: { stringValue: serializedRootInput } }]
        : []),
      ...(serializedRootOutput !== null
        ? [{ key: "langfuse.observation.output", value: { stringValue: serializedRootOutput } }]
        : []),
    ],
  };

  const stepSpans = (meta.steps || []).map((step) => {
    const base = buildObservation(
      createSpanId(),
      step.name,
      step.type || "span",
      step.startedAtMs,
      step.endedAtMs,
      step.outcome || "succeeded",
      step.errorMessage
    );
    const stepAttrs: OtlpAttr[] = Object.entries(step.attributes || {})
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => ({
        key: `langfuse.observation.metadata.${k}`,
        value: { stringValue: String(v) },
      }));

    if (logContent && step.input !== undefined) {
      stepAttrs.push({
        key: "langfuse.observation.input",
        value: { stringValue: serializeTelemetryPayload(step.input, 4000) },
      });
    }
    if (logContent && step.output !== undefined) {
      stepAttrs.push({
        key: "langfuse.observation.output",
        value: { stringValue: serializeTelemetryPayload(step.output, 6000) },
      });
    }

    return {
      ...base,
      attributes: [...base.attributes, ...stepAttrs],
    };
  });

  const attemptsToEmit: TelemetryAttempt[] =
    meta.attempts && meta.attempts.length > 0
      ? meta.attempts
      : [{
          observationId: createSpanId(),
          attemptOrder: 1,
          provider: meta.provider === "gemini" || meta.provider === "nvidia" ? meta.provider : "groq",
          model: meta.model,
          outcome: meta.outcome,
          latencyMs: meta.latencyMs,
          startedAtMs: rootStartMs,
          endedAtMs: rootEndMs,
          errorMessage: meta.errorMessage,
          inputTokens: meta.inputTokens,
          outputTokens: meta.outputTokens,
          totalTokens: meta.totalTokens,
        }];

  const generationSpans = attemptsToEmit.map((attempt) => {
    const genBase = buildObservation(
      attempt.observationId || createSpanId(),
      attempt.observationName || "generate-response",
      "generation",
      attempt.startedAtMs,
      attempt.endedAtMs,
      attempt.outcome,
      attempt.errorMessage
    );

    const hasUsage =
      attempt.inputTokens != null ||
      attempt.outputTokens != null ||
      attempt.totalTokens != null ||
      attempt.reasoningTokens != null;
    const inputTokens = attempt.inputTokens ?? 0;
    const outputTokens = attempt.outputTokens ?? 0;
    const totalTokens = attempt.totalTokens ?? inputTokens + outputTokens;

    const cleanParams = Object.fromEntries(
      Object.entries(attempt.modelParameters || {}).filter(([, v]) => v !== undefined && v !== null)
    );

    const attrs: OtlpAttr[] = [
      { key: "gen_ai.operation.name", value: { stringValue: "chat" } },
      { key: "gen_ai.system", value: { stringValue: attempt.provider } },
      { key: "langfuse.observation.model.name", value: { stringValue: attempt.model } },
      { key: "gen_ai.request.model", value: { stringValue: attempt.model } },
      { key: "gen_ai.response.model", value: { stringValue: attempt.model } },
      { key: "langfuse.observation.metadata.provider", value: { stringValue: attempt.provider } },
      { key: "langfuse.observation.metadata.attemptOrder", value: { stringValue: String(attempt.attemptOrder) } },
      { key: "langfuse.observation.metadata.fallbackAttempt", value: { stringValue: String(attempt.attemptOrder > 1) } },
      ...(attempt.statusCode
        ? [{ key: "langfuse.observation.metadata.httpStatus", value: { stringValue: String(attempt.statusCode) } }]
        : []),
    ];

    if (Object.keys(cleanParams).length > 0) {
      attrs.push({
        key: "langfuse.observation.model.parameters",
        value: { stringValue: JSON.stringify(cleanParams) },
      });
      if (typeof cleanParams.temperature === "number") {
        attrs.push({ key: "gen_ai.request.temperature", value: { doubleValue: cleanParams.temperature } });
      }
      if (typeof cleanParams.max_tokens === "number") {
        attrs.push({ key: "gen_ai.request.max_tokens", value: { intValue: Math.trunc(cleanParams.max_tokens) } });
      }
      if (typeof cleanParams.top_p === "number") {
        attrs.push({ key: "gen_ai.request.top_p", value: { doubleValue: cleanParams.top_p } });
      }
    }

    if (logContent) {
      const attemptInput = attempt.input !== undefined ? serializeTelemetryPayload(attempt.input) : serializedRootInput;
      if (attemptInput !== null) {
        attrs.push({ key: "langfuse.observation.input", value: { stringValue: attemptInput } });
      }

      if (attempt.outcome === "succeeded") {
        const attemptOutput = attempt.output !== undefined
          ? serializeTelemetryPayload(attempt.output)
          : serializedRootOutput;
        if (attemptOutput !== null) {
          attrs.push({ key: "langfuse.observation.output", value: { stringValue: attemptOutput } });
        }
      } else if (attempt.errorMessage) {
        attrs.push({
          key: "langfuse.observation.output",
          value: {
            stringValue: serializeTelemetryPayload({
              error: attempt.errorMessage,
              ...(attempt.statusCode ? { statusCode: attempt.statusCode } : {}),
            }, 2000),
          },
        });
      }
    }

    if (hasUsage) {
      const usageDetails: Record<string, number> = {
        input: inputTokens,
        output: outputTokens,
        total: totalTokens,
      };
      if (typeof attempt.reasoningTokens === "number" && attempt.reasoningTokens >= 0) {
        usageDetails.reasoning = attempt.reasoningTokens;
      }

      attrs.push(
        { key: "gen_ai.usage.input_tokens", value: { intValue: inputTokens } },
        { key: "gen_ai.usage.output_tokens", value: { intValue: outputTokens } },
        {
          key: "langfuse.observation.usage_details",
          value: { stringValue: JSON.stringify(usageDetails) },
        }
      );
    }

    return {
      ...genBase,
      attributes: [...genBase.attributes, ...attrs],
    };
  });

  const traces = {
    resourceSpans: [{
      resource: {
        attributes: [
          { key: "service.name", value: { stringValue: "onereply-api" } },
          { key: "deployment.environment", value: { stringValue: meta.environment || "production" } },
          ...(meta.release
            ? [{ key: "service.version", value: { stringValue: meta.release } }]
            : []),
        ],
      },
      scopeSpans: [{
        scope: { name: "onereply-api", version: meta.release || meta.promptVersion || "unknown" },
        spans: [rootSpan, ...stepSpans, ...generationSpans],
      }],
    }],
  };

  const task = fetch(`${baseUrl}/api/public/otel/v1/traces`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
      "x-langfuse-ingestion-version": "4",
    },
    body: JSON.stringify(traces),
    signal: AbortSignal.timeout(4000),
  })
    .then((res) => {
      if (!res.ok) {
        logStructured("warn", "langfuse_ingest_rejected", {
          requestId: meta.requestId,
          traceId: meta.traceId,
          status: res.status,
          operation: meta.operation,
        });
      }
    })
    .catch((err) => {
      logStructured("warn", "langfuse_ingest_failed", {
        requestId: meta.requestId,
        traceId: meta.traceId,
        operation: meta.operation,
        error: err instanceof Error ? err.message : String(err),
      });
    });

  if (waitUntil) {
    waitUntil(task);
  }
}

export function emitLangfuseScore(
  env: Partial<Bindings>,
  waitUntil: ((p: Promise<unknown>) => void) | undefined,
  score: LangfuseScorePayload
): void {
  const publicKey = stripEnvQuotes(env.LANGFUSE_PUBLIC_KEY);
  const secretKey = stripEnvQuotes(env.LANGFUSE_SECRET_KEY);
  if (!publicKey || !secretKey || !score.traceId) return;
  const baseUrl = (stripEnvQuotes(env.LANGFUSE_BASE_URL) || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${publicKey}:${secretKey}`);
  const logContent = canLogContent(env);

  const body = {
    id: score.scoreId,
    traceId: score.traceId,
    name: score.name,
    value: score.value,
    dataType: "NUMERIC",
    environment: env.ENVIRONMENT || "production",
    ...(logContent && score.comment ? { comment: score.comment.slice(0, 500) } : {}),
    ...(score.metadata ? { metadata: score.metadata } : {}),
  };

  const task = fetch(`${baseUrl}/api/public/scores`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  })
    .then((res) => {
      if (!res.ok) {
        logStructured("warn", "langfuse_score_rejected", {
          traceId: score.traceId,
          scoreId: score.scoreId,
          status: res.status,
        });
      }
    })
    .catch(() => {
      // Best-effort score telemetry; never throw
    });

  if (waitUntil) {
    waitUntil(task);
  }
}

export function canLogContent(env: { ENVIRONMENT?: string; LANGFUSE_LOG_CONTENT?: string }) {
  return env.LANGFUSE_LOG_CONTENT === "true";
}
