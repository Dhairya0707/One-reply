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
}

export function emitLangfuseMetadata(
  env: Partial<Bindings>,
  waitUntil: ((p: Promise<unknown>) => void) | undefined,
  meta: LangfuseAiMetadata
): void {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) return;
  const baseUrl = (env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`);
  const nowIso = new Date().toISOString();

  const body = JSON.stringify({
    batch: [
      {
        id: crypto.randomUUID(),
        type: "trace-create",
        timestamp: nowIso,
        body: {
          id: meta.traceId,
          name: `onereply.${meta.operation}`,
          environment: meta.environment || "production",
          release: meta.release || "unknown",
          metadata: {
            requestId: meta.requestId,
            provider: meta.provider,
            model: meta.model,
            outcome: meta.outcome,
            latencyMs: meta.latencyMs,
          },
        },
      },
      {
        id: crypto.randomUUID(),
        type: "generation-create",
        timestamp: nowIso,
        body: {
          id: crypto.randomUUID(),
          traceId: meta.traceId,
          name: `${meta.provider}:${meta.model}`,
          model: meta.model,
          usage:
            meta.inputTokens != null || meta.outputTokens != null || meta.totalTokens != null
              ? {
                  input: meta.inputTokens ?? undefined,
                  output: meta.outputTokens ?? undefined,
                  total: meta.totalTokens ?? undefined,
                }
              : undefined,
          level: meta.outcome === "succeeded" ? "DEFAULT" : "ERROR",
          statusMessage: meta.outcome,
        },
      },
    ],
  });

  const task = fetch(`${baseUrl}/api/public/ingestion`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body,
    signal: AbortSignal.timeout(4000),
  }).catch(() => {
    // Best-effort telemetry; never throw
  });

  if (waitUntil) {
    waitUntil(task);
  }
}
