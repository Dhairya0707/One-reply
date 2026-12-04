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
  fallbackUsed?: boolean;
  errorMessage?: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
  input?: unknown;
  output?: unknown;
}

function serializeTelemetryPayload(value: unknown, maxChars = 16000): string {
  const raw = typeof value === "string" ? value : JSON.stringify(value);
  if (raw.length <= maxChars) return raw;
  return `${raw.slice(0, maxChars)}…[truncated]`;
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
  const startedAt = new Date(Date.now() - Math.max(0, meta.latencyMs)).toISOString();
  const endedAt = new Date().toISOString();
  const spanId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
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
    ...(typeof meta.fallbackUsed === "boolean"
      ? { "langfuse.trace.metadata.fallbackUsed": String(meta.fallbackUsed) }
      : {}),
    ...(logContent && meta.userId ? { "langfuse.user.id": meta.userId } : {}),
    ...(logContent && meta.errorMessage
      ? { "langfuse.trace.metadata.errorMessage": meta.errorMessage.slice(0, 500) }
      : {}),
    ...Object.fromEntries(extraMetaEntries),
  };

  const serializedInput =
    logContent && meta.input !== undefined ? serializeTelemetryPayload(meta.input) : null;
  const serializedOutput =
    logContent && meta.output !== undefined ? serializeTelemetryPayload(meta.output) : null;

  const rootId = spanId();
  const generationId = spanId();
  const observation = (id: string, name: string, type: string) => ({
    traceId: meta.traceId,
    spanId: id,
    parentSpanId: id === rootId ? undefined : rootId,
    name,
    kind: 1,
    startTimeUnixNano: String(Date.parse(startedAt) * 1_000_000),
    endTimeUnixNano: String(Date.parse(endedAt) * 1_000_000),
    attributes: [
      { key: "langfuse.observation.type", value: { stringValue: type } },
      ...Object.entries(common).map(([key, value]) => ({ key, value: { stringValue: String(value) } })),
    ],
    ...(meta.outcome === "succeeded" ? {} : {
      status: { code: 2, message: meta.errorMessage || meta.outcome },
    }),
  });

  const rootBase = observation(rootId, `onereply.${meta.operation}`, "span");
  const rootSpan = {
    ...rootBase,
    attributes: [
      ...rootBase.attributes,
      ...(serializedInput !== null
        ? [{ key: "langfuse.trace.input", value: { stringValue: serializedInput } }]
        : []),
      ...(serializedOutput !== null
        ? [{ key: "langfuse.trace.output", value: { stringValue: serializedOutput } }]
        : []),
    ],
  };

  const hasUsage = meta.inputTokens != null || meta.outputTokens != null || meta.totalTokens != null;
  const inputTokens = meta.inputTokens ?? 0;
  const outputTokens = meta.outputTokens ?? 0;
  const totalTokens = meta.totalTokens ?? inputTokens + outputTokens;

  const generationAttributes: Array<{ key: string; value: { stringValue?: string; intValue?: number } }> = [
    { key: "gen_ai.system", value: { stringValue: meta.provider } },
    { key: "gen_ai.request.model", value: { stringValue: meta.model } },
    { key: "gen_ai.response.model", value: { stringValue: meta.model } },
    ...(serializedInput !== null
      ? [{ key: "langfuse.observation.input", value: { stringValue: serializedInput } }]
      : []),
    ...(serializedOutput !== null
      ? [{ key: "langfuse.observation.output", value: { stringValue: serializedOutput } }]
      : []),
  ];
  if (hasUsage) {
    generationAttributes.push(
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

  const genBase = observation(generationId, "generate-response", "generation");
  const traces = {
    resourceSpans: [{
      scopeSpans: [{
        scope: { name: "onereply-api", version: meta.release || "unknown" },
        spans: [
          rootSpan,
          {
            ...genBase,
            attributes: [
              ...genBase.attributes,
              { key: "langfuse.observation.model.name", value: { stringValue: meta.model } },
              ...generationAttributes,
            ],
          },
        ],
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
  }).catch(() => {
    // Best-effort telemetry; never throw
  });

  if (waitUntil) {
    waitUntil(task);
  }
}
