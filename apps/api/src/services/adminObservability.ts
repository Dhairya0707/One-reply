import type { Bindings } from "../types";
import { groqPool, type GroqRateLimitSnapshot } from "../providers/groq";

export type SourceStatus = "ok" | "degraded" | "unconfigured" | "error";

export interface D1HealthSummary {
  status: SourceStatus;
  error?: string;
  failedUsageRequests: number;
  pendingDeletions: number | null;
  failedDeletions: number | null;
  pendingWebhooks: number | null;
  failedWebhooks: number | null;
  missingTables: string[];
  today: {
    dateUtc: string;
    generations: number;
    refinements: number;
    voiceAnalyses: number;
    totalAiCalls: number;
  };
}

export interface LangfuseModelMetric {
  model: string;
  count: number;
  totalTokens: number;
  totalCost: number;
  avgLatencyMs: number;
}

export interface LangfuseRecentItem {
  id: string;
  traceId: string;
  name: string;
  type: string;
  model: string | null;
  environment: string;
  level: string;
  statusMessage: string | null;
  startTime: string;
  latencyMs: number | null;
  totalTokens: number;
}

export interface LangfuseSummary {
  status: SourceStatus;
  error?: string;
  totalGenerations: number;
  totalTokens: number;
  totalCost: number;
  avgLatencyMs: number;
  errorCount: number;
  byModel: LangfuseModelMetric[];
  recent: LangfuseRecentItem[];
}

export interface CloudflareWorkerMetric {
  scriptName: string;
  requests: number;
  errors: number;
  subrequests: number;
  successRate: number;
}

export interface CloudflareErrorEvent {
  id: string;
  timestamp: number;
  service: string;
  traceId: string | null;
  message: string;
  error: string;
}

export interface CloudflareSummary {
  status: SourceStatus;
  error?: string;
  totalRequests: number;
  totalErrors: number;
  successRate: number;
  workers: CloudflareWorkerMetric[];
  recentErrors: CloudflareErrorEvent[];
}

export interface AdminObservabilityPayload {
  windowHours: number;
  generatedAt: string;
  d1: D1HealthSummary;
  langfuse: LangfuseSummary;
  cloudflare: CloudflareSummary;
  groq: GroqRateLimitSnapshot;
}

const ONEREPLY_WORKERS = ["onereply-api", "onereply-api-test"];

async function safeCount(
  db: D1Database,
  sql: string,
  bindings: unknown[] = []
): Promise<{ count: number | null; missingTable?: string }> {
  try {
    const row = await db.prepare(sql).bind(...bindings).first<{ count: number }>();
    return { count: Number(row?.count ?? 0) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const match = msg.match(/no such table:\s*([a-zA-Z0-9_]+)/i);
    if (match) return { count: null, missingTable: match[1] };
    return { count: null };
  }
}

export async function fetchD1Health(db: D1Database, windowHours: number): Promise<D1HealthSummary> {
  const sinceEpoch = Math.floor(Date.now() / 1000) - windowHours * 3600;
  const dateUtc = new Date().toISOString().slice(0, 10);
  const missingTables: string[] = [];

  const [failedUsage, pendingDel, failedDel, pendingWh, failedWh, todayRow] = await Promise.all([
    safeCount(
      db,
      "SELECT COUNT(*) AS count FROM usage_requests WHERE status = 'failed' AND created_at >= ?",
      [sinceEpoch]
    ),
    safeCount(db, "SELECT COUNT(*) AS count FROM account_deletions WHERE status = 'pending'"),
    safeCount(db, "SELECT COUNT(*) AS count FROM account_deletions WHERE status = 'failed'"),
    safeCount(
      db,
      "SELECT COUNT(*) AS count FROM webhook_events WHERE status IN ('received', 'processing')"
    ),
    safeCount(db, "SELECT COUNT(*) AS count FROM webhook_events WHERE status = 'failed'"),
    db
      .prepare(
        `SELECT
           COALESCE(SUM(generation_count), 0) AS generations,
           COALESCE(SUM(refine_count), 0) AS refinements,
           COALESCE(SUM(voice_analysis_count), 0) AS voice_analyses
         FROM daily_usage WHERE date_utc = ?`
      )
      .bind(dateUtc)
      .first<{ generations: number; refinements: number; voice_analyses: number }>()
      .catch(() => null),
  ]);

  const generations = Number(todayRow?.generations ?? 0);
  const refinements = Number(todayRow?.refinements ?? 0);
  const voiceAnalyses = Number(todayRow?.voice_analyses ?? 0);

  for (const r of [failedUsage, pendingDel, failedDel, pendingWh, failedWh]) {
    if (r.missingTable && !missingTables.includes(r.missingTable)) {
      missingTables.push(r.missingTable);
    }
  }

  return {
    status: missingTables.length > 0 ? "degraded" : "ok",
    failedUsageRequests: failedUsage.count ?? 0,
    pendingDeletions: pendingDel.count,
    failedDeletions: failedDel.count,
    pendingWebhooks: pendingWh.count,
    failedWebhooks: failedWh.count,
    missingTables,
    today: {
      dateUtc,
      generations,
      refinements,
      voiceAnalyses,
      totalAiCalls: generations + refinements + voiceAnalyses,
    },
  };
}

export async function fetchLangfuseObservability(
  env: Partial<Bindings>,
  windowHours: number
): Promise<LangfuseSummary> {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) {
    return {
      status: "unconfigured",
      totalGenerations: 0,
      totalTokens: 0,
      totalCost: 0,
      avgLatencyMs: 0,
      errorCount: 0,
      byModel: [],
      recent: [],
    };
  }

  const baseUrl = (env.LANGFUSE_BASE_URL || "https://cloud.langfuse.com").replace(/\/$/, "");
  const auth = btoa(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`);
  const now = new Date();
  const from = new Date(now.getTime() - windowHours * 3600 * 1000).toISOString();
  const to = now.toISOString();

  try {
    const metricsQuery = JSON.stringify({
      view: "observations",
      metrics: [
        { measure: "count", aggregation: "count" },
        { measure: "totalTokens", aggregation: "sum" },
        { measure: "totalCost", aggregation: "sum" },
        { measure: "latency", aggregation: "avg" },
      ],
      dimensions: [{ field: "providedModelName" }],
      fromTimestamp: from,
      toTimestamp: to,
    });

    const obsParams = new URLSearchParams({
      fields: "core,basic,usage",
      limit: "40",
      fromStartTime: from,
      toStartTime: to,
    });

    const [metricsRes, obsRes] = await Promise.all([
      fetch(`${baseUrl}/api/public/v2/metrics?query=${encodeURIComponent(metricsQuery)}`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`${baseUrl}/api/public/v2/observations?${obsParams.toString()}`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(6000),
      }),
    ]);

    if (!metricsRes.ok || !obsRes.ok) {
      const code = !metricsRes.ok ? metricsRes.status : obsRes.status;
      return {
        status: "error",
        error: `Langfuse API returned HTTP ${code}`,
        totalGenerations: 0,
        totalTokens: 0,
        totalCost: 0,
        avgLatencyMs: 0,
        errorCount: 0,
        byModel: [],
        recent: [],
      };
    }

    const metricsJson = (await metricsRes.json()) as { data?: Array<Record<string, unknown>> };
    const obsJson = (await obsRes.json()) as { data?: Array<Record<string, unknown>> };

    const byModel: LangfuseModelMetric[] = [];
    let totalGenerations = 0;
    let totalTokens = 0;
    let totalCost = 0;
    let weightedLatencySum = 0;

    for (const row of metricsJson.data || []) {
      const modelName = row.providedModelName ? String(row.providedModelName) : null;
      const count = Number(row.count_count ?? 0);
      const tokens = Number(row.sum_totalTokens ?? 0);
      const cost = Number(row.sum_totalCost ?? 0);
      const avgLat = Number(row.avg_latency ?? 0);

      // Langfuse creates 1 parent SPAN (providedModelName=null) + 1 GENERATION (model set).
      // Count generation rows for AI call totals so operations aren't double-counted.
      if (!modelName) continue;

      totalGenerations += count;
      totalTokens += tokens;
      totalCost += cost;
      weightedLatencySum += avgLat * count;
      byModel.push({
        model: modelName,
        count,
        totalTokens: tokens,
        totalCost: cost,
        avgLatencyMs: Math.round(avgLat),
      });
    }

    byModel.sort((a, b) => b.count - a.count);

    const rawObs = obsJson.data || [];
    const generationsOnly = rawObs.filter((o) => String(o.type || "").toUpperCase() === "GENERATION");
    const displaySource = generationsOnly.length > 0 ? generationsOnly : rawObs;

    let errorCount = 0;
    const recent: LangfuseRecentItem[] = displaySource.slice(0, 15).map((o) => {
      const level = String(o.level || "DEFAULT");
      if (level === "ERROR") errorCount += 1;
      const start = o.startTime ? Date.parse(String(o.startTime)) : NaN;
      const end = o.endTime ? Date.parse(String(o.endTime)) : NaN;
      const latencyMs = Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, end - start) : null;

      return {
        id: String(o.id || ""),
        traceId: String(o.traceId || ""),
        name: String(o.name || "observation"),
        type: String(o.type || "GENERATION"),
        model: o.providedModelName ? String(o.providedModelName) : null,
        environment: String(o.environment || "production"),
        level,
        statusMessage: o.statusMessage ? String(o.statusMessage) : null,
        startTime: String(o.startTime || ""),
        latencyMs,
        totalTokens: Number(o.totalUsage ?? 0),
      };
    });

    return {
      status: "ok",
      totalGenerations,
      totalTokens,
      totalCost,
      avgLatencyMs: totalGenerations > 0 ? Math.round(weightedLatencySum / totalGenerations) : 0,
      errorCount,
      byModel,
      recent,
    };
  } catch (err) {
    return {
      status: "error",
      error: err instanceof Error ? err.message : "Failed to query Langfuse",
      totalGenerations: 0,
      totalTokens: 0,
      totalCost: 0,
      avgLatencyMs: 0,
      errorCount: 0,
      byModel: [],
      recent: [],
    };
  }
}

export async function fetchCloudflareObservability(
  env: Partial<Bindings>,
  windowHours: number
): Promise<CloudflareSummary> {
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_API_TOKEN) {
    return {
      status: "unconfigured",
      totalRequests: 0,
      totalErrors: 0,
      successRate: 100,
      workers: [],
      recentErrors: [],
    };
  }

  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  const nowMs = Date.now();
  const fromMs = nowMs - windowHours * 3600 * 1000;
  const sinceIso = new Date(fromMs).toISOString();
  const untilIso = new Date(nowMs).toISOString();

  try {
    const gqlBody = {
      query: `query($accountTag: string!, $since: Time!, $until: Time!) {
        viewer {
          accounts(filter: { accountTag: $accountTag }) {
            workersInvocationsAdaptive(
              limit: 50,
              filter: { datetime_geq: $since, datetime_leq: $until }
            ) {
              sum { requests errors subrequests }
              dimensions { scriptName status }
            }
          }
        }
      }`,
      variables: { accountTag: accountId, since: sinceIso, until: untilIso },
    };

    const telemetryBody = {
      queryId: "onereply-admin-errors",
      timeframe: { from: fromMs, to: nowMs },
      view: "events",
      limit: 20,
      parameters: {
        filters: [
          { key: "$metadata.level", operation: "eq", type: "string", value: "error" },
        ],
      },
    };

    const [gqlRes, telRes] = await Promise.all([
      fetch("https://api.cloudflare.com/client/v4/graphql", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(gqlBody),
        signal: AbortSignal.timeout(6000),
      }),
      fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/observability/telemetry/query`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(telemetryBody),
          signal: AbortSignal.timeout(6000),
        }
      ),
    ]);

    if (!gqlRes.ok) {
      return {
        status: "error",
        error: `Cloudflare GraphQL returned HTTP ${gqlRes.status}`,
        totalRequests: 0,
        totalErrors: 0,
        successRate: 100,
        workers: [],
        recentErrors: [],
      };
    }

    const gqlJson = (await gqlRes.json()) as {
      data?: {
        viewer?: {
          accounts?: Array<{
            workersInvocationsAdaptive?: Array<{
              sum?: { requests?: number; errors?: number; subrequests?: number };
              dimensions?: { scriptName?: string; status?: string };
            }>;
          }>;
        };
      };
    };

    const rows = gqlJson.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive || [];
    const byScript = new Map<string, { requests: number; errors: number; subrequests: number }>();

    for (const row of rows) {
      const script = row.dimensions?.scriptName || "";
      if (!ONEREPLY_WORKERS.includes(script)) continue;
      const cur = byScript.get(script) || { requests: 0, errors: 0, subrequests: 0 };
      cur.requests += Number(row.sum?.requests ?? 0);
      cur.errors += Number(row.sum?.errors ?? 0);
      cur.subrequests += Number(row.sum?.subrequests ?? 0);
      byScript.set(script, cur);
    }

    let totalRequests = 0;
    let totalErrors = 0;
    const workers: CloudflareWorkerMetric[] = [];
    for (const [scriptName, stats] of byScript.entries()) {
      totalRequests += stats.requests;
      totalErrors += stats.errors;
      const successRate =
        stats.requests > 0
          ? Number((((stats.requests - stats.errors) / stats.requests) * 100).toFixed(2))
          : 100;
      workers.push({
        scriptName,
        requests: stats.requests,
        errors: stats.errors,
        subrequests: stats.subrequests,
        successRate,
      });
    }
    workers.sort((a, b) => b.requests - a.requests);

    const recentErrors: CloudflareErrorEvent[] = [];
    if (telRes.ok) {
      const telJson = (await telRes.json()) as {
        result?: {
          events?: {
            events?: Array<{
              timestamp?: number;
              $metadata?: Record<string, unknown>;
            }>;
          };
        };
      };
      for (const ev of telJson.result?.events?.events || []) {
        const meta = ev.$metadata || {};
        const service = String(meta.service || meta.trigger || "");
        if (service && !ONEREPLY_WORKERS.includes(service)) continue;
        recentErrors.push({
          id: String(meta.id || crypto.randomUUID()),
          timestamp: Number(ev.timestamp || Date.now()),
          service: service || "unknown",
          traceId: meta.traceId ? String(meta.traceId) : null,
          message: String(meta.message || "error"),
          error: String(meta.error || meta.message || "Unknown Worker error"),
        });
      }
    }

    const successRate =
      totalRequests > 0
        ? Number((((totalRequests - totalErrors) / totalRequests) * 100).toFixed(2))
        : 100;

    return {
      status: totalErrors > 0 ? "degraded" : "ok",
      totalRequests,
      totalErrors,
      successRate,
      workers,
      recentErrors: recentErrors.slice(0, 15),
    };
  } catch (err) {
    return {
      status: "error",
      error: err instanceof Error ? err.message : "Failed to query Cloudflare",
      totalRequests: 0,
      totalErrors: 0,
      successRate: 100,
      workers: [],
      recentErrors: [],
    };
  }
}

export async function getAdminObservability(
  env: Bindings,
  windowHours: number,
  probeGroq = false
): Promise<AdminObservabilityPayload> {
  groqPool.initialize(env.GROQ_API_KEYS, env.GROQ_API_KEY);
  const groqModel = env.GROQ_MODEL || "qwen/qwen3.8-27b";

  const [d1, langfuse, cloudflare, groq] = await Promise.all([
    fetchD1Health(env.DB, windowHours),
    fetchLangfuseObservability(env, windowHours),
    fetchCloudflareObservability(env, windowHours),
    groqPool.probeHealth(groqModel, probeGroq),
  ]);

  return {
    windowHours,
    generatedAt: new Date().toISOString(),
    d1,
    langfuse,
    cloudflare,
    groq,
  };
}
