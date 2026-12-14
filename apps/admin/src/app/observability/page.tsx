"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Activity } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { BeveledIconTile, CraftFrame, CraftSelect, StatusPill, TactileButton } from "@/components/craft";
import { getObservability } from "@/lib/api";

export default function ObservabilityPage() {
  const [hours, setHours] = useState<24 | 168>(24);
  const [probeGroq, setProbeGroq] = useState(false);
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getObservability(hours, probeGroq);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load observability");
    } finally {
      setLoading(false);
    }
  }, [hours, probeGroq]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell
      title="Observability"
      subtitle={
        data
          ? `Window: last ${data.windowHours}h • Generated ${data.generatedAt}`
          : "D1, Groq, Cloudflare & Langfuse"
      }
      actions={
        <div className="flex items-center gap-2">
          <CraftSelect
            value={hours}
            onChange={(e) => setHours(Number(e.target.value) === 168 ? 168 : 24)}
            className="text-xs font-medium"
          >
            <option value={24}>Last 24h</option>
            <option value={168}>Last 7d</option>
          </CraftSelect>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-soft)]">
            <input
              type="checkbox"
              checked={probeGroq}
              onChange={(e) => setProbeGroq(e.target.checked)}
            />
            Probe Groq
          </label>
          <TactileButton variant="secondary" onClick={load} disabled={loading}>
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            Refresh
          </TactileButton>
        </div>
      }
    >
      {error && (
        <CraftFrame className="mb-5" innerClassName="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-medium text-[var(--danger)]">{error}</span>
          <TactileButton variant="danger" onClick={load}>
            Retry
          </TactileButton>
        </CraftFrame>
      )}

      {!data ? (
        <CraftFrame innerClassName="p-10 text-center text-xs text-[var(--fg-muted)]">
          {loading ? "Loading observability metrics..." : "No observability data."}
        </CraftFrame>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "D1 Database", obj: data.d1 },
              { name: "Groq Pool", obj: data.groq },
              { name: "Langfuse", obj: data.langfuse },
              { name: "Cloudflare Workers", obj: data.cloudflare },
            ].map((card) => (
              <CraftFrame key={card.name} interactive innerClassName="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--fg-muted)]">{card.name}</span>
                  <BeveledIconTile
                    size="sm"
                    tone={
                      card.obj?.status === "ok"
                        ? "good"
                        : card.obj?.status === "degraded"
                        ? "warn"
                        : "neutral"
                    }
                  >
                    <Activity className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </BeveledIconTile>
                </div>
                <div className="mt-3">
                  <StatusPill
                    tone={
                      card.obj?.status === "ok"
                        ? "good"
                        : card.obj?.status === "degraded"
                        ? "warn"
                        : "neutral"
                    }
                  >
                    {String(card.obj?.status || "unknown").toUpperCase()}
                  </StatusPill>
                </div>
                {card.obj?.error && (
                  <p className="mt-2 text-xs text-[var(--danger)]">{String(card.obj.error)}</p>
                )}
              </CraftFrame>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CraftFrame innerClassName="p-5">
              <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                D1 &amp; Reply Feedback
              </h2>
              <pre className="max-h-96 overflow-auto rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] p-3 font-mono text-xs text-[var(--fg-soft)]">
                {JSON.stringify({ d1: data.d1, replyFeedback: data.replyFeedback }, null, 2)}
              </pre>
            </CraftFrame>
            <CraftFrame innerClassName="p-5">
              <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                Providers &amp; Workers
              </h2>
              <pre className="max-h-96 overflow-auto rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] p-3 font-mono text-xs text-[var(--fg-soft)]">
                {JSON.stringify(
                  { groq: data.groq, langfuse: data.langfuse, cloudflare: data.cloudflare },
                  null,
                  2
                )}
              </pre>
            </CraftFrame>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
