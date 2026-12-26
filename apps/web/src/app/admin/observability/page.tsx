"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { RefreshCw } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";

type SourceStatus = "ok" | "degraded" | "unconfigured" | "error";

interface ObservabilityData {
  windowHours: number;
  generatedAt: string;
  replyFeedback?: {
    outputs: Array<{
      feature: string;
      exposure: "applied" | "comparison" | "none";
      outputs: number;
      rated: number;
      positive: number;
      inputTokens: number | null;
      latencyMs: number | null;
    }>;
    reasons: Array<{ feature: string; reason: string; votes: number }>;
  } | null;
  d1: {
    status: SourceStatus;
    error?: string;
    failedUsageRequests: number;
    pendingDeletions: number | null;
    failedDeletions: number | null;
    pendingWebhooks: number | null;
    failedWebhooks: number | null;
    missingTables: string[];
    today?: {
      dateUtc: string;
      generations: number;
      refinements: number;
      voiceAnalyses: number;
      totalAiCalls: number;
    };
  };
  langfuse: {
    status: SourceStatus;
    error?: string;
    totalGenerations: number;
    totalTokens: number;
    totalCost: number;
    avgLatencyMs: number;
    errorCount: number;
    byModel: Array<{
      model: string;
      count: number;
      totalTokens: number;
      totalCost: number;
      avgLatencyMs: number;
    }>;
    recent: Array<{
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
    }>;
  };
  cloudflare: {
    status: SourceStatus;
    error?: string;
    totalRequests: number;
    totalErrors: number;
    successRate: number;
    workers: Array<{
      scriptName: string;
      requests: number;
      errors: number;
      subrequests: number;
      successRate: number;
    }>;
    recentErrors: Array<{
      id: string;
      timestamp: number;
      service: string;
      traceId: string | null;
      message: string;
      error: string;
    }>;
  };
  groq?: {
    status: "active" | "rate_limited" | "invalid" | "error" | "unconfigured";
    statusCode: number | null;
    model: string;
    keyCount: number;
    latencyMs: number | null;
    checkedAt: string | null;
    requests: {
      limit: number | null;
      remaining: number | null;
      reset: string | null;
    };
    tokens: {
      limit: number | null;
      remaining: number | null;
      reset: string | null;
    };
    retryAfter: string | null;
    error?: string;
  };
}

function statusPillClass(status: SourceStatus): string {
  if (status === "ok") return "adm-pill good";
  if (status === "degraded") return "adm-pill warn";
  if (status === "error") return "adm-pill danger";
  return "adm-pill";
}

function statusLabel(status: SourceStatus): string {
  if (status === "ok") return "Healthy";
  if (status === "degraded") return "Degraded";
  if (status === "error") return "Error";
  return "Unconfigured";
}

export default function AdminObservabilityPage() {
  const { getToken } = useAuth();
  const [hours, setHours] = useState<24 | 168>(24);
  const [data, setData] = useState<ObservabilityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [probingGroq, setProbingGroq] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (probeGroq = false) => {
      if (probeGroq) setProbingGroq(true);
      else setLoading(true);
      setError(null);
      try {
        const qs = `hours=${hours}${probeGroq ? "&probeGroq=1" : ""}`;
        const res = await adminFetch<ObservabilityData>(`/api/admin/observability?${qs}`, getToken);
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load observability data");
      } finally {
        setLoading(false);
        setProbingGroq(false);
      }
    },
    [getToken, hours]
  );

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Observability</h1>
          <p>Unified Cloudflare Workers, Langfuse AI, Groq quotas, and D1 operational health.</p>
        </div>

        <div className="adm-head-actions">
          <div className="adm-seg" role="group" aria-label="Time window">
            <button
              type="button"
              onClick={() => setHours(24)}
              className={`adm-seg-btn${hours === 24 ? " active" : ""}`}
            >
              24h
            </button>
            <button
              type="button"
              onClick={() => setHours(168)}
              className={`adm-seg-btn${hours === 168 ? " active" : ""}`}
            >
              7d
            </button>
          </div>

          <button
            type="button"
            className="adm-btn secondary sm"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : undefined} />
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div className="adm-banner danger" role="alert">
          {error}
        </div>
      ) : null}

      {!data && loading ? (
        <p style={{ fontSize: 14, color: "var(--adm-muted)" }}>Loading observability metrics...</p>
      ) : null}

      {data ? (
        <>
          {/* Service Health Strip */}
          <div className="adm-kpi-grid cols-3">
            <div className="adm-panel">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="adm-kpi-label">Cloudflare Workers</span>
                <span className={statusPillClass(data.cloudflare.status)}>
                  {statusLabel(data.cloudflare.status)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--adm-slate)" }}>
                {data.cloudflare.error
                  ? data.cloudflare.error
                  : `${data.cloudflare.totalRequests.toLocaleString()} invocations (${data.cloudflare.successRate}% success)`}
              </p>
            </div>

            <div className="adm-panel">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="adm-kpi-label">Langfuse AI</span>
                <span className={statusPillClass(data.langfuse.status)}>
                  {statusLabel(data.langfuse.status)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--adm-slate)" }}>
                {data.langfuse.error
                  ? data.langfuse.error
                  : `${data.langfuse.totalGenerations.toLocaleString()} generations (${data.langfuse.avgLatencyMs} ms avg)`}
              </p>
            </div>

            <div className="adm-panel">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="adm-kpi-label">D1 database &amp; queues</span>
                <span className={statusPillClass(data.d1.status)}>
                  {statusLabel(data.d1.status)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--adm-slate)" }}>
                {data.d1.missingTables.length > 0
                  ? `Missing tables: ${data.d1.missingTables.join(", ")}`
                  : `${data.d1.failedUsageRequests} failed requests, ${data.d1.failedWebhooks ?? 0} failed webhooks`}
              </p>
            </div>
          </div>

          {/* Groq API Monitor */}
          {data.groq ? (
            <div className="adm-panel">
              <div className="adm-panel-head">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <h2>Groq API monitor</h2>
                    <span
                      className={
                        data.groq.status === "active"
                          ? "adm-pill good"
                          : data.groq.status === "rate_limited"
                            ? "adm-pill warn"
                            : data.groq.status === "invalid" || data.groq.status === "error"
                              ? "adm-pill danger"
                              : "adm-pill"
                      }
                    >
                      {data.groq.status === "active"
                        ? "Active"
                        : data.groq.status === "rate_limited"
                          ? "Rate limited"
                          : data.groq.status === "invalid"
                            ? "Invalid key"
                            : data.groq.status === "error"
                              ? "Error"
                              : "Unconfigured"}
                    </span>
                  </div>
                  <p style={{ marginTop: 4 }}>
                    Model: <span className="mono">{data.groq.model}</span> · {data.groq.keyCount} key(s)
                    {data.groq.latencyMs != null ? ` · ${data.groq.latencyMs} ms` : ""}
                    {data.groq.checkedAt ? ` · Checked ${new Date(data.groq.checkedAt).toLocaleTimeString()}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className="adm-btn secondary sm"
                  onClick={() => void load(true)}
                  disabled={probingGroq || loading}
                >
                  <RefreshCw size={14} className={probingGroq ? "animate-spin" : undefined} />
                  {probingGroq ? "Checking..." : "Check now"}
                </button>
              </div>

              <div className="adm-kpi-grid cols-3">
                <div style={{ background: "#f7fafd", border: "1px solid var(--adm-rule)", borderRadius: 10, padding: 14 }}>
                  <div className="adm-kpi-label">Daily requests</div>
                  <div style={{ marginTop: 6, fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                    {data.groq.requests.remaining != null && data.groq.requests.limit != null
                      ? `${data.groq.requests.remaining.toLocaleString()} / ${data.groq.requests.limit.toLocaleString()}`
                      : "Click Check now"}
                  </div>
                  <div className="adm-kpi-sub" style={{ marginTop: 4 }}>
                    {data.groq.requests.remaining != null && data.groq.requests.limit != null && data.groq.requests.limit > 0
                      ? `${Math.round((data.groq.requests.remaining / data.groq.requests.limit) * 100)}% available`
                      : "Remaining today"}
                    {data.groq.requests.reset ? ` · Resets in ${data.groq.requests.reset}` : ""}
                  </div>
                </div>

                <div style={{ background: "#f7fafd", border: "1px solid var(--adm-rule)", borderRadius: 10, padding: 14 }}>
                  <div className="adm-kpi-label">Tokens per minute</div>
                  <div style={{ marginTop: 6, fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                    {data.groq.tokens.remaining != null && data.groq.tokens.limit != null
                      ? `${data.groq.tokens.remaining.toLocaleString()} / ${data.groq.tokens.limit.toLocaleString()}`
                      : "Click Check now"}
                  </div>
                  <div className="adm-kpi-sub" style={{ marginTop: 4 }}>
                    {data.groq.tokens.remaining != null && data.groq.tokens.limit != null && data.groq.tokens.limit > 0
                      ? `${Math.round((data.groq.tokens.remaining / data.groq.tokens.limit) * 100)}% available`
                      : "Remaining this minute"}
                    {data.groq.tokens.reset ? ` · Resets in ${data.groq.tokens.reset}` : ""}
                  </div>
                </div>

                <div style={{ background: "#f7fafd", border: "1px solid var(--adm-rule)", borderRadius: 10, padding: 14 }}>
                  <div className="adm-kpi-label">Key &amp; rate status</div>
                  <div style={{ marginTop: 6, fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                    {data.groq.statusCode != null ? `HTTP ${data.groq.statusCode}` : "—"}
                  </div>
                  <div className="adm-kpi-sub" style={{ marginTop: 4 }}>
                    {data.groq.retryAfter
                      ? `Retry-After: ${data.groq.retryAfter}s`
                      : data.groq.error || "Captured from headers"}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* KPI Grid */}
          <div className="adm-kpi-grid">
            <div className="adm-kpi">
              <span className="adm-kpi-label">Worker invocations</span>
              <span className="adm-kpi-value">{data.cloudflare.totalRequests.toLocaleString()}</span>
              <span className="adm-kpi-sub">
                {data.cloudflare.totalErrors} errors · {data.cloudflare.successRate}% ok
              </span>
            </div>

            <div className="adm-kpi">
              <span className="adm-kpi-label">AI generations</span>
              <span className="adm-kpi-value">{data.langfuse.totalGenerations.toLocaleString()}</span>
              <span className="adm-kpi-sub">{data.langfuse.avgLatencyMs} ms avg latency</span>
            </div>

            <div className="adm-kpi">
              <span className="adm-kpi-label">Total tokens</span>
              <span className="adm-kpi-value">{data.langfuse.totalTokens.toLocaleString()}</span>
              <span className="adm-kpi-sub">Est. cost ${data.langfuse.totalCost.toFixed(4)}</span>
            </div>

            <div className="adm-kpi">
              <span className="adm-kpi-label">D1 failures &amp; backlog</span>
              <span className="adm-kpi-value">{data.d1.failedUsageRequests}</span>
              <span className="adm-kpi-sub">
                Del pending: {data.d1.pendingDeletions ?? "N/A"} · WH pending: {data.d1.pendingWebhooks ?? "N/A"}
              </span>
            </div>
          </div>

          {/* Today (UTC) D1 Totals */}
          {data.d1.today ? (
            <div className="adm-kpi-grid">
              <div className="adm-kpi">
                <span className="adm-kpi-label">Total AI calls today</span>
                <span className="adm-kpi-value">{data.d1.today.totalAiCalls.toLocaleString()}</span>
                <span className="adm-kpi-sub">UTC {data.d1.today.dateUtc}</span>
              </div>
              <div className="adm-kpi">
                <span className="adm-kpi-label">Generations today</span>
                <span className="adm-kpi-value">{data.d1.today.generations.toLocaleString()}</span>
                <span className="adm-kpi-sub">Reply drafts</span>
              </div>
              <div className="adm-kpi">
                <span className="adm-kpi-label">Refinements today</span>
                <span className="adm-kpi-value">{data.d1.today.refinements.toLocaleString()}</span>
                <span className="adm-kpi-sub">Draft rewrites</span>
              </div>
              <div className="adm-kpi">
                <span className="adm-kpi-label">Voice analyses today</span>
                <span className="adm-kpi-value">{data.d1.today.voiceAnalyses.toLocaleString()}</span>
                <span className="adm-kpi-sub">Profile synthesis</span>
              </div>
            </div>
          ) : null}

          {/* Reply Feedback */}
          <div className="adm-panel flush">
            <div className="adm-panel-head">
              <div>
                <h2>Reply feedback</h2>
                <p>Rating coverage, satisfaction, and AI usage by reply action.</p>
              </div>
            </div>
            {!data.replyFeedback?.outputs.length ? (
              <div style={{ padding: "20px 22px", fontSize: 13.5, color: "var(--adm-muted)" }}>
                {data.replyFeedback ? "No eligible outputs in this period." : "Feedback reporting unavailable."}
              </div>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Memory</th>
                      <th className="num">Outputs</th>
                      <th className="num">Rated</th>
                      <th className="num">Positive</th>
                      <th className="num">Avg input tokens</th>
                      <th className="num">Avg AI time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.replyFeedback.outputs.map((row) => (
                      <tr key={`${row.feature}:${row.exposure}`}>
                        <td style={{ fontWeight: 600, textTransform: "capitalize" }}>{row.feature}</td>
                        <td>
                          {row.exposure === "applied"
                            ? "Applied"
                            : row.exposure === "comparison"
                              ? "Comparison"
                              : "None"}
                        </td>
                        <td className="num">{row.outputs}</td>
                        <td className="num">
                          {row.rated} ({Math.round((row.rated / row.outputs) * 100)}%)
                        </td>
                        <td className="num">
                          {row.rated ? `${Math.round((row.positive / row.rated) * 100)}%` : "—"}
                        </td>
                        <td className="num">{row.inputTokens ?? "—"}</td>
                        <td className="num">{row.latencyMs === null ? "—" : `${row.latencyMs} ms`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {data.replyFeedback?.reasons.length ? (
              <div style={{ padding: "14px 20px", borderTop: "1px solid var(--adm-rule)" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--adm-slate)", marginBottom: 8 }}>
                  Downvote reasons
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {data.replyFeedback.reasons.map((row) => (
                    <span key={`${row.feature}:${row.reason}`} className="adm-pill" style={{ textTransform: "capitalize" }}>
                      {row.feature} · {row.reason.replaceAll("_", " ")} · {row.votes}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Worker Breakdown + AI Model Breakdown */}
          <div className="adm-kpi-grid cols-2">
            <div className="adm-panel flush">
              <div className="adm-panel-head">
                <div>
                  <h2>Cloudflare Workers</h2>
                  <p>Requests and errors by Worker script.</p>
                </div>
              </div>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th className="num">Requests</th>
                      <th className="num">Errors</th>
                      <th className="num">Success</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cloudflare.workers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>
                          No Worker invocation data in this window.
                        </td>
                      </tr>
                    ) : (
                      data.cloudflare.workers.map((w) => (
                        <tr key={w.scriptName}>
                          <td className="mono">{w.scriptName}</td>
                          <td className="num">{w.requests.toLocaleString()}</td>
                          <td className="num" style={{ color: w.errors > 0 ? "var(--adm-danger)" : undefined }}>
                            {w.errors}
                          </td>
                          <td className="num">{w.successRate}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="adm-panel flush">
              <div className="adm-panel-head">
                <div>
                  <h2>Langfuse AI models</h2>
                  <p>Generation count, latency, and token usage.</p>
                </div>
              </div>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th className="num">Calls</th>
                      <th className="num">Avg ms</th>
                      <th className="num">Tokens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.langfuse.byModel.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>
                          No AI model metrics in this window.
                        </td>
                      </tr>
                    ) : (
                      data.langfuse.byModel.map((m) => (
                        <tr key={m.model}>
                          <td className="mono">{m.model}</td>
                          <td className="num">{m.count.toLocaleString()}</td>
                          <td className="num">{m.avgLatencyMs}</td>
                          <td className="num">{m.totalTokens.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent Cloudflare Worker Errors */}
          <div className="adm-panel flush">
            <div className="adm-panel-head">
              <div>
                <h2>Recent Cloudflare Worker errors</h2>
                <p>Latest error telemetry events across OneReply Workers.</p>
              </div>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Worker</th>
                    <th>Error</th>
                    <th>Trace ID</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cloudflare.recentErrors.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>
                        No Worker error events recorded in this window.
                      </td>
                    </tr>
                  ) : (
                    data.cloudflare.recentErrors.map((ev) => (
                      <tr key={ev.id}>
                        <td className="muted" style={{ whiteSpace: "nowrap" }}>
                          {new Date(ev.timestamp).toLocaleString()}
                        </td>
                        <td className="mono">{ev.service}</td>
                        <td className="mono" style={{ color: "var(--adm-danger)" }}>
                          {ev.error}
                        </td>
                        <td className="mono muted">{ev.traceId ? ev.traceId.slice(0, 12) : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Langfuse AI Observations */}
          <div className="adm-panel flush">
            <div className="adm-panel-head">
              <div>
                <h2>Recent AI operations (Langfuse)</h2>
                <p>Latest AI generations with environment, latency, and token usage.</p>
              </div>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Env</th>
                    <th>Model</th>
                    <th className="num">Latency</th>
                    <th className="num">Tokens</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.langfuse.recent.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="muted" style={{ textAlign: "center", padding: 24 }}>
                        No AI observations recorded in this window.
                      </td>
                    </tr>
                  ) : (
                    data.langfuse.recent.map((obs) => (
                      <tr key={obs.id}>
                        <td className="muted" style={{ whiteSpace: "nowrap" }}>
                          {obs.startTime ? new Date(obs.startTime).toLocaleString() : "—"}
                        </td>
                        <td>
                          <span className="adm-pill">{obs.environment}</span>
                        </td>
                        <td className="mono">{obs.model || obs.name}</td>
                        <td className="num">{obs.latencyMs != null ? `${obs.latencyMs} ms` : "—"}</td>
                        <td className="num">{obs.totalTokens.toLocaleString()}</td>
                        <td>
                          <span className={obs.level === "ERROR" ? "adm-pill danger" : "adm-pill good"}>
                            {obs.level === "ERROR" ? "Error" : "OK"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
