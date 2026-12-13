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

export interface TelemetryAttempt {
  observationId: string;
  attemptOrder: number;
  provider: "groq" | "nvidia";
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
}

export interface TelemetrySpanStep {
  name: string;
  startedAtMs: number;
  endedAtMs: number;
  outcome?: "succeeded" | "failed";
  attributes?: Record<string, string | number | boolean | null | undefined>;
}

export interface LangfuseAiMetadata {
  traceId: string;
  requestId: string;
  operation: "generation" | "refine" | "voice_analysis";
  provider: string;
  model: string;
  outcome: "succeeded" | "failed" | "timeout";
  latencyMs: number;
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

function serializeTelemetryPayload(value: unknown, maxChars = 16000): string {
  const raw = typeof value === "string" ? value : JSON.stringify(value);
  if (raw.length <= maxChars) return raw;
  return `${raw.slice(0, maxChars)}…[truncated]`;
}

function toUnixNanoString(ms: number): string {
  const safeMs = Number.isFinite(ms) && ms > 0 ? Math.trunc(ms) : Date.now();
  return (BigInt(safeMs) * 1_000_000n).toString();
}

function createSpanId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

export function emitLangfuseMetadata(
  env: Partial<Bindings>,
  waitUntil: ((p: Promise<unknown>) => void) | undefined,
  meta: LangfuseAiMetadata
): void {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) return;
  const baseUrl = (env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`);
  const logContent = env.LANGFUSE_LOG_CONTENT === "true";
  const nowMs = Date.now();
  const rootStartMs = Math.max(0, nowMs - Math.max(0, meta.latencyMs));
  const extraMetaEntries = Object.entries(meta.metadata || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => [`langfuse.trace.metadata.${k}`, String(v)] as const);

  const common: Record<string, string> = {
    "langfuse.trace.name": `onereply.${meta.operation}`,
    "langfuse.trace.metadata.requestId": meta.requestId,
    "langfuse.trace.metadata.provider": meta.provider,
    "langfuse.trace.metadata.outcome": meta.outcome,
    "langfuse.environment": meta.environment || "production",
    ...(meta.release ? { "langfuse.release": meta.release } : {}),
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

  const serializedInput =
    logContent && meta.input !== undefined ? serializeTelemetryPayload(meta.input) : null;
  const serializedOutput =
    logContent && meta.output !== undefined ? serializeTelemetryPayload(meta.output) : null;

  const rootId = createSpanId();
  const buildObservation = (
    id: string,
    name: string,
    type: string,
    startMs: number,
    endMs: number,
    outcome: "succeeded" | "failed" | "timeout",
    errMsg?: string
  ) => ({
    traceId: meta.traceId,
    spanId: id,
    parentSpanId: id === rootId ? undefined : rootId,
    name,
    kind: 1,
    startTimeUnixNano: toUnixNanoString(startMs),
    endTimeUnixNano: toUnixNanoString(Math.max(startMs, endMs)),
    attributes: [
      { key: "langfuse.observation.type", value: { stringValue: type } },
      ...Object.entries(common).map(([key, value]) => ({ key, value: { stringValue: String(value) } })),
    ],
    ...(outcome === "succeeded" ? {} : {
      status: { code: 2, message: (logContent ? errMsg : undefined) || outcome },
    }),
  });

  const cleanTags = (meta.tags || []).filter(Boolean);
  const rootBase = buildObservation(
    rootId,
    `onereply.${meta.operation}`,
    "span",
    rootStartMs,
    nowMs,
    meta.outcome,
    meta.errorMessage
  );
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
      ...(serializedInput !== null
        ? [{ key: "langfuse.trace.input", value: { stringValue: serializedInput } }]
        : []),
      ...(serializedOutput !== null
        ? [{ key: "langfuse.trace.output", value: { stringValue: serializedOutput } }]
        : []),
    ],
  };

  const stepSpans = (meta.steps || []).map((step) => {
    const base = buildObservation(
      createSpanId(),
      step.name,
      "span",
      step.startedAtMs,
      step.endedAtMs,
      step.outcome || "succeeded"
    );
    const stepAttrs = Object.entries(step.attributes || {})
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => ({
        key: `langfuse.observation.metadata.${k}`,
        value: { stringValue: String(v) },
      }));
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
          provider: (meta.provider === "nvidia" ? "nvidia" : "groq"),
          model: meta.model,
          outcome: meta.outcome,
          latencyMs: meta.latencyMs,
          startedAtMs: rootStartMs,
          endedAtMs: nowMs,
          errorMessage: meta.errorMessage,
          inputTokens: meta.inputTokens,
          outputTokens: meta.outputTokens,
          totalTokens: meta.totalTokens,
        }];

  const generationSpans = attemptsToEmit.map((attempt) => {
    const genBase = buildObservation(
      attempt.observationId || createSpanId(),
      "generate-response",
      "generation",
      attempt.startedAtMs,
      attempt.endedAtMs,
      attempt.outcome,
      attempt.errorMessage
    );

    const hasUsage =
      attempt.inputTokens != null ||
      attempt.outputTokens != null ||
      attempt.totalTokens != null;
    const inputTokens = attempt.inputTokens ?? 0;
    const outputTokens = attempt.outputTokens ?? 0;
    const totalTokens = attempt.totalTokens ?? inputTokens + outputTokens;

    const attrs: Array<{ key: string; value: { stringValue?: string; intValue?: number } }> = [
      { key: "langfuse.observation.model.name", value: { stringValue: attempt.model } },
      { key: "gen_ai.system", value: { stringValue: attempt.provider } },
      { key: "gen_ai.request.model", value: { stringValue: attempt.model } },
      { key: "gen_ai.response.model", value: { stringValue: attempt.model } },
      { key: "langfuse.observation.metadata.attemptOrder", value: { stringValue: String(attempt.attemptOrder) } },
      ...(attempt.statusCode
        ? [{ key: "langfuse.observation.metadata.httpStatus", value: { stringValue: String(attempt.statusCode) } }]
        : []),
      ...(attempt.outcome === "succeeded" && serializedInput !== null
        ? [{ key: "langfuse.observation.input", value: { stringValue: serializedInput } }]
        : []),
      ...(attempt.outcome === "succeeded" && serializedOutput !== null
        ? [{ key: "langfuse.observation.output", value: { stringValue: serializedOutput } }]
        : []),
    ];

    if (hasUsage) {
      attrs.push(
        { key: "gen_ai.usage.input_tokens", value: { intValue: inputTokens } },
        { key: "gen_ai.usage.output_tokens", value: { intValue: outputTokens } },
        {
          key: "langfuse.observation.usage_details",
          value: {
            stringValue: JSON.stringify({
              input: inputTokens,
              output: outputTokens,
              total: totalTokens,
            }),
          },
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
      scopeSpans: [{
        scope: { name: "onereply-api", version: meta.release || "unknown" },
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
    .catch(() => {
      // Best-effort telemetry; never throw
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
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !score.traceId) return;
  const baseUrl = (env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`);
  const logContent = env.LANGFUSE_LOG_CONTENT === "true";

  const body = {
    id: score.scoreId,
    traceId: score.traceId,
    name: score.name,
    value: score.value,
    dataType: "NUMERIC",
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
