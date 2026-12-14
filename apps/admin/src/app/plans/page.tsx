"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Check } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CraftFrame, StatusPill, TactileButton } from "@/components/craft";
import { useToast } from "@/components/ToastProvider";
import { listPlans, PlanPolicyRow, publishPlanPolicy } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

function PlanEditorCard({
  planKey,
  title,
  latest,
  onPublished,
}: {
  planKey: "free" | "pro";
  title: string;
  latest: PlanPolicyRow | undefined;
  onPublished: () => Promise<void>;
}) {
  const toast = useToast();
  const [gen, setGen] = useState(
    String(latest?.generation_daily_limit ?? (planKey === "pro" ? 500 : 20))
  );
  const [ref, setRef] = useState(
    String(latest?.refine_daily_limit ?? (planKey === "pro" ? 2000 : 60))
  );
  const [voice, setVoice] = useState(
    String(latest?.voice_analysis_daily_limit ?? (planKey === "pro" ? 20 : 2))
  );
  const [allowVoice, setAllowVoice] = useState(Boolean(latest?.allow_voice_studio ?? 1));
  const [allowRefine, setAllowRefine] = useState(Boolean(latest?.allow_refinements ?? 1));
  const [reason, setReason] = useState("Owner policy update");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!latest) return;
    setGen(String(latest.generation_daily_limit));
    setRef(String(latest.refine_daily_limit));
    setVoice(String(latest.voice_analysis_daily_limit));
    setAllowVoice(Boolean(latest.allow_voice_studio));
    setAllowRefine(Boolean(latest.allow_refinements));
  }, [latest]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await publishPlanPolicy(planKey, {
        generationDailyLimit: Number.parseInt(gen, 10) || 0,
        refineDailyLimit: Number.parseInt(ref, 10) || 0,
        voiceAnalysisDailyLimit: Number.parseInt(voice, 10) || 0,
        allowVoiceStudio: allowVoice,
        allowRefinements: allowRefine,
        reason: reason.trim() || "Owner policy update",
      });
      toast.success(`Published ${title} policy v${res.version}`);
      await onPublished();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish policy");
    } finally {
      setSaving(false);
    }
  };

  return (
    <CraftFrame innerClassName="p-5">
      <form onSubmit={handlePublish} className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--fg)]">{title}</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              {latest
                ? `Active: v${latest.version} • ${formatDateTime(latest.created_at)}`
                : "No policy published yet"}
            </p>
          </div>
          <StatusPill tone={planKey === "pro" ? "good" : "neutral"}>{planKey}</StatusPill>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
              Gen / day
            </label>
            <input
              type="number"
              min={0}
              value={gen}
              onChange={(e) => setGen(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
              Refine / day
            </label>
            <input
              type="number"
              min={0}
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
              Voice / day
            </label>
            <input
              type="number"
              min={0}
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-[var(--fg-soft)]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={allowVoice}
              onChange={(e) => setAllowVoice(e.target.checked)}
              className="rounded border-[var(--border-2)]"
            />
            Allow Voice Studio
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={allowRefine}
              onChange={(e) => setAllowRefine(e.target.checked)}
              className="rounded border-[var(--border-2)]"
            />
            Allow Refinements
          </label>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">Reason</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
          />
        </div>

        <TactileButton type="submit" disabled={saving} className="w-full py-2.5">
          <Check className="h-4 w-4" strokeWidth={1.75} />
          {saving ? "Publishing..." : `Publish New ${title} Version`}
        </TactileButton>
      </form>
    </CraftFrame>
  );
}

export default function PlansPage() {
  const [policies, setPolicies] = useState<PlanPolicyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPlans();
      setPolicies(res.policies);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const latestFree = policies.find((p) => p.plan_key === "free");
  const latestPro = policies.find((p) => p.plan_key === "pro");

  return (
    <AdminShell
      title="Plans & Policies"
      subtitle="Versioned daily limits & feature flags per plan"
      actions={
        <TactileButton variant="secondary" onClick={load} disabled={loading}>
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            strokeWidth={1.75}
          />
          Refresh
        </TactileButton>
      }
    >
      <div className="space-y-6">
        {error && (
          <CraftFrame innerClassName="flex items-center justify-between px-4 py-3">
            <span className="text-xs font-medium text-[var(--danger)]">{error}</span>
            <TactileButton variant="danger" onClick={load}>
              Retry
            </TactileButton>
          </CraftFrame>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PlanEditorCard planKey="free" title="Free Plan" latest={latestFree} onPublished={load} />
          <PlanEditorCard
            planKey="pro"
            title="Creator (Pro) Plan"
            latest={latestPro}
            onPublished={load}
          />
        </div>

        <CraftFrame innerClassName="p-5">
          <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
            Policy Version History
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                <tr>
                  <th className="py-2 pr-4 font-medium">Plan</th>
                  <th className="py-2 pr-4 font-medium">Ver</th>
                  <th className="py-2 pr-4 font-medium">Gen</th>
                  <th className="py-2 pr-4 font-medium">Refine</th>
                  <th className="py-2 pr-4 font-medium">Voice</th>
                  <th className="py-2 pr-4 font-medium">Features</th>
                  <th className="py-2 pr-4 font-medium">Published By</th>
                  <th className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-1)]">
                {policies.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4 font-medium text-[var(--fg)]">{p.public_name}</td>
                    <td className="py-2 pr-4 font-mono text-[var(--fg-muted)]">v{p.version}</td>
                    <td className="py-2 pr-4 text-[var(--fg)]">{p.generation_daily_limit}</td>
                    <td className="py-2 pr-4 text-[var(--fg)]">{p.refine_daily_limit}</td>
                    <td className="py-2 pr-4 text-[var(--fg)]">{p.voice_analysis_daily_limit}</td>
                    <td className="py-2 pr-4 text-[var(--fg-soft)]">
                      {p.allow_voice_studio ? "Voice " : ""}
                      {p.allow_refinements ? "Refine" : ""}
                    </td>
                    <td className="py-2 pr-4 font-mono text-[var(--fg-faint)]">
                      {p.published_by || "—"}
                    </td>
                    <td className="py-2 text-[var(--fg-muted)]">{formatDateTime(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CraftFrame>
      </div>
    </AdminShell>
  );
}
