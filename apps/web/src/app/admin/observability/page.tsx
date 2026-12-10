"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { RefreshCw } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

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

function statusBadgeVariant(status: SourceStatus): "success" | "warning" | "danger" | "neutral" {
  if (status === "ok") return "success";
  if (status === "degraded") return "warning";
  if (status === "error") return "danger";
  return "neutral";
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

  const load = useCallback(async (probeGroq = false) => {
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
  }, [getToken, hours]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
            Observability
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Unified Cloudflare Workers, Langfuse AI, and D1 operational health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--soft-bg)] p-0.5">
            <button
              type="button"
              onClick={() => setHours(24)}
              className={`px-2.5 py-1 text-xs font-medium rounded-[var(--radius-xs)] transition-colors ${
                hours === 24
                  ? "bg-[var(--bg)] text-[var(--fg)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--fg)]"
              }`}
            >
              24h
            </button>
            <button
              type="button"
              onClick={() => setHours(168)}
              className={`px-2.5 py-1 text-xs font-medium rounded-[var(--radius-xs)] transition-colors ${
                hours === 168
                  ? "bg-[var(--bg)] text-[var(--fg)] shadow-xs"
                  : "text-[var(--muted-foreground)] hover:text-[var(--fg)]"
              }`}
            >
              7d
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-[var(--danger)]/40">
          <CardContent className="pt-6 text-sm text-[var(--danger)]">{error}</CardContent>
        </Card>
      )}

      {!data && loading ? (
        <p className="text-sm text-[var(--muted-foreground)]">Loading observability metrics...</p>
      ) : null}

      {data && (
        <>
          {/* Service Health Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardDescription>Cloudflare Workers</CardDescription>
                <Badge variant={statusBadgeVariant(data.cloudflare.status)} size="sm">
                  {statusLabel(data.cloudflare.status)}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {data.cloudflare.error
                    ? data.cloudflare.error
                    : `${data.cloudflare.totalRequests.toLocaleString()} invocations (${data.cloudflare.successRate}% success)`}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardDescription>Langfuse AI</CardDescription>
                <Badge variant={statusBadgeVariant(data.langfuse.status)} size="sm">
                  {statusLabel(data.langfuse.status)}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {data.langfuse.error
                    ? data.langfuse.error
                    : `${data.langfuse.totalGenerations.toLocaleString()} generations (${data.langfuse.avgLatencyMs} ms avg)`}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardDescription>D1 Database &amp; Queues</CardDescription>
                <Badge variant={statusBadgeVariant(data.d1.status)} size="sm">
                  {statusLabel(data.d1.status)}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {data.d1.missingTables.length > 0
                    ? `Missing tables: ${data.d1.missingTables.join(", ")}`
                    : `${data.d1.failedUsageRequests} failed requests, ${data.d1.failedWebhooks ?? 0} failed webhooks`}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Groq API Monitor */}
          {data.groq && (
            <Card>
              <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">Groq API Monitor</CardTitle>
                    <Badge
                      variant={
                        data.groq.status === "active"
                          ? "success"
                          : data.groq.status === "rate_limited"
                            ? "warning"
                            : data.groq.status === "invalid" || data.groq.status === "error"
                              ? "danger"
                              : "neutral"
                      }
                      size="sm"
                    >
                      {data.groq.status === "active"
                        ? "Active"
                        : data.groq.status === "rate_limited"
                          ? "Rate Limited"
                          : data.groq.status === "invalid"
                            ? "Invalid Key"
                            : data.groq.status === "error"
                              ? "Error"
                              : "Unconfigured"}
                    </Badge>
                  </div>
                  <CardDescription>
                    Model: <span className="font-mono">{data.groq.model}</span> · {data.groq.keyCount} key(s)
                    {data.groq.latencyMs != null ? ` · ${data.groq.latencyMs} ms` : ""}
                    {data.groq.checkedAt
                      ? ` · Checked ${new Date(data.groq.checkedAt).toLocaleTimeString()}`
                      : ""}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void load(true)}
                  disabled={probingGroq || loading}
                >
                  <RefreshCw className={`size-3.5 mr-1.5 ${probingGroq ? "animate-spin" : ""}`} />
                  {probingGroq ? "Checking..." : "Check Now"}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--soft-bg)] p-3">
                    <p className="text-xs text-[var(--muted-foreground)]">Daily Requests</p>
                    <p className="mt-1 text-lg font-display font-semibold">
                      {data.groq.requests.remaining != null && data.groq.requests.limit != null
                        ? `${data.groq.requests.remaining.toLocaleString()} / ${data.groq.requests.limit.toLocaleString()}`
                        : "Click Check Now"}
                    </p>
                    <p className="text-xs text-[var(--faint)]">
                      {data.groq.requests.remaining != null && data.groq.requests.limit != null && data.groq.requests.limit > 0
                        ? `${Math.round((data.groq.requests.remaining / data.groq.requests.limit) * 100)}% available`
                        : "Remaining today"}
                      {data.groq.requests.reset ? ` · Resets in ${data.groq.requests.reset}` : ""}
                    </p>
                  </div>

                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--soft-bg)] p-3">
                    <p className="text-xs text-[var(--muted-foreground)]">Tokens per Minute</p>
                    <p className="mt-1 text-lg font-display font-semibold">
                      {data.groq.tokens.remaining != null && data.groq.tokens.limit != null
                        ? `${data.groq.tokens.remaining.toLocaleString()} / ${data.groq.tokens.limit.toLocaleString()}`
                        : "Click Check Now"}
                    </p>
                    <p className="text-xs text-[var(--faint)]">
                      {data.groq.tokens.remaining != null && data.groq.tokens.limit != null && data.groq.tokens.limit > 0
                        ? `${Math.round((data.groq.tokens.remaining / data.groq.tokens.limit) * 100)}% available`
                        : "Remaining this minute"}
                      {data.groq.tokens.reset ? ` · Resets in ${data.groq.tokens.reset}` : ""}
                    </p>
                  </div>

                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--soft-bg)] p-3">
                    <p className="text-xs text-[var(--muted-foreground)]">Key &amp; Rate Status</p>
                    <p className="mt-1 text-lg font-display font-semibold">
                      {data.groq.statusCode != null ? `HTTP ${data.groq.statusCode}` : "—"}
                    </p>
                    <p className="text-xs text-[var(--faint)]">
                      {data.groq.retryAfter
                        ? `Retry-After: ${data.groq.retryAfter}s`
                        : data.groq.error || "Captured from headers"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Worker Invocations</CardDescription>
                <CardTitle className="text-2xl font-display">
                  {data.cloudflare.totalRequests.toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--faint)]">
                  {data.cloudflare.totalErrors} errors · {data.cloudflare.successRate}% ok
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>AI Generations</CardDescription>
                <CardTitle className="text-2xl font-display">
                  {data.langfuse.totalGenerations.toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--faint)]">
                  {data.langfuse.avgLatencyMs} ms avg latency
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Tokens</CardDescription>
                <CardTitle className="text-2xl font-display">
                  {data.langfuse.totalTokens.toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--faint)]">
                  Est. cost ${data.langfuse.totalCost.toFixed(4)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>D1 Failures &amp; Backlog</CardDescription>
                <CardTitle className="text-2xl font-display">
                  {data.d1.failedUsageRequests}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--faint)]">
                  Del pending: {data.d1.pendingDeletions ?? "N/A"} · WH pending: {data.d1.pendingWebhooks ?? "N/A"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Today (UTC) D1 Totals */}
          {data.d1.today && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total AI Calls Today</CardDescription>
                  <CardTitle className="text-2xl font-display">
                    {data.d1.today.totalAiCalls.toLocaleString()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[var(--faint)]">UTC {data.d1.today.dateUtc}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Generations Today</CardDescription>
                  <CardTitle className="text-2xl font-display">
                    {data.d1.today.generations.toLocaleString()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[var(--faint)]">Reply drafts</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Refinements Today</CardDescription>
                  <CardTitle className="text-2xl font-display">
                    {data.d1.today.refinements.toLocaleString()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[var(--faint)]">Draft rewrites</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Voice Analyses Today</CardDescription>
                  <CardTitle className="text-2xl font-display">
                    {data.d1.today.voiceAnalyses.toLocaleString()}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[var(--faint)]">Profile synthesis</p>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reply feedback</CardTitle>
              <CardDescription>Rating coverage, satisfaction and AI usage by reply action</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!data.replyFeedback?.outputs.length ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  {data.replyFeedback ? "No eligible outputs in this period." : "Feedback reporting unavailable."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr>
                      {["Action", "Memory", "Outputs", "Rated", "Positive", "Avg input tokens", "Avg AI time"].map(label => (
                        <th className="p-2 whitespace-nowrap" key={label} scope="col">{label}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {data.replyFeedback.outputs.map(row => (
                        <tr key={`${row.feature}:${row.exposure}`} className="border-t border-[var(--border)]">
                          <th className="p-2 capitalize" scope="row">{row.feature}</th>
                          <td className="p-2">{row.exposure === "applied" ? "Applied" : row.exposure === "comparison" ? "Comparison" : "None"}</td>
                          <td className="p-2">{row.outputs}</td>
                          <td className="p-2">{row.rated} ({Math.round(row.rated / row.outputs * 100)}%)</td>
                          <td className="p-2">{row.rated ? `${Math.round(row.positive / row.rated * 100)}%` : "—"}</td>
                          <td className="p-2">{row.inputTokens ?? "—"}</td>
                          <td className="p-2">{row.latencyMs === null ? "—" : `${row.latencyMs} ms`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!!data.replyFeedback?.reasons.length && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold">Downvote reasons</h3>
                  <ul className="flex flex-wrap gap-2">
                    {data.replyFeedback.reasons.map(row => (
                      <li key={`${row.feature}:${row.reason}`}>
                        <Badge variant="neutral" size="sm">
                          <span className="capitalize">{row.feature} · {row.reason.replaceAll("_", " ")} · {row.votes}</span>
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Worker Breakdown + AI Model Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle className="text-base">Cloudflare Workers</CardTitle>
                <CardDescription>Requests and errors by Worker script</CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Worker</th>
                      <th className="px-4 py-2.5 font-medium text-right">Requests</th>
                      <th className="px-4 py-2.5 font-medium text-right">Errors</th>
                      <th className="px-4 py-2.5 font-medium text-right">Success</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {data.cloudflare.workers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">
                          No Worker invocation data in this window.
                        </td>
                      </tr>
                    ) : (
                      data.cloudflare.workers.map((w) => (
                        <tr key={w.scriptName}>
                          <td className="px-4 py-2.5 font-mono text-xs text-[var(--fg)]">{w.scriptName}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{w.requests.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-[var(--danger)]">
                            {w.errors}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{w.successRate}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle className="text-base">Langfuse AI Models</CardTitle>
                <CardDescription>Generation count, latency, and token usage</CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Model</th>
                      <th className="px-4 py-2.5 font-medium text-right">Calls</th>
                      <th className="px-4 py-2.5 font-medium text-right">Avg ms</th>
                      <th className="px-4 py-2.5 font-medium text-right">Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {data.langfuse.byModel.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">
                          No AI model metrics in this window.
                        </td>
                      </tr>
                    ) : (
                      data.langfuse.byModel.map((m) => (
                        <tr key={m.model}>
                          <td className="px-4 py-2.5 font-mono text-xs text-[var(--fg)]">{m.model}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{m.count.toLocaleString()}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{m.avgLatencyMs}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{m.totalTokens.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Recent Cloudflare Worker Errors */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Recent Cloudflare Worker Errors</CardTitle>
              <CardDescription>Latest error telemetry events across OneReply Workers</CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Time</th>
                    <th className="px-4 py-2.5 font-medium">Worker</th>
                    <th className="px-4 py-2.5 font-medium">Error</th>
                    <th className="px-4 py-2.5 font-medium">Trace ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {data.cloudflare.recentErrors.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">
                        No Worker error events recorded in this window.
                      </td>
                    </tr>
                  ) : (
                    data.cloudflare.recentErrors.map((ev) => (
                      <tr key={ev.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                        <td className="px-4 py-2.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                          {new Date(ev.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs">{ev.service}</td>
                        <td className="px-4 py-2.5 text-xs text-[var(--danger)] font-mono">{ev.error}</td>
                        <td className="px-4 py-2.5 font-mono text-xs text-[var(--faint)]">
                          {ev.traceId ? ev.traceId.slice(0, 12) : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Recent Langfuse AI Observations */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base">Recent AI Operations (Langfuse)</CardTitle>
              <CardDescription>Latest AI generations with environment, latency, and token usage</CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Time</th>
                    <th className="px-4 py-2.5 font-medium">Env</th>
                    <th className="px-4 py-2.5 font-medium">Model</th>
                    <th className="px-4 py-2.5 font-medium text-right">Latency</th>
                    <th className="px-4 py-2.5 font-medium text-right">Tokens</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {data.langfuse.recent.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">
                        No AI observations recorded in this window.
                      </td>
                    </tr>
                  ) : (
                    data.langfuse.recent.map((obs) => (
                      <tr key={obs.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                        <td className="px-4 py-2.5 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                          {obs.startTime ? new Date(obs.startTime).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant="neutral" size="sm">
                            {obs.environment}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs">{obs.model || obs.name}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-xs">
                          {obs.latencyMs != null ? `${obs.latencyMs} ms` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-xs">
                          {obs.totalTokens.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant={obs.level === "ERROR" ? "danger" : "success"} size="sm">
                            {obs.level === "ERROR" ? "Error" : "OK"}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
