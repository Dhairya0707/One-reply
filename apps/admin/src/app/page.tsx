"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Sparkles,
  AlertTriangle,
  Activity,
  RefreshCw,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { BeveledIconTile, CraftFrame, TactileButton } from "@/components/craft";
import {
  AuditEntryRow,
  getAuditLog,
  getOverview,
  OverviewResponse,
} from "@/lib/api";
import { formatRelativeTime } from "@/lib/format";

export default function OverviewPage() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [recentAudit, setRecentAudit] = useState<AuditEntryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, aud] = await Promise.all([getOverview(), getAuditLog(8, 0)]);
      setOverview(ov);
      setRecentAudit(aud.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell
      title="Overview"
      subtitle={overview ? `UTC Day: ${overview.dateUtc}` : "Live operational pulse"}
      actions={
        <TactileButton variant="secondary" onClick={load} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
          Refresh
        </TactileButton>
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

      {overview && (
        <div className="space-y-6">
          {/* KPI Strip with Concentric CraftFrames + 5-Layer Hover Physics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CraftFrame interactive innerClassName="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-muted)]">Total Accounts</span>
                <BeveledIconTile size="sm" tone="neutral">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                </BeveledIconTile>
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[var(--fg)] tabular-nums">
                {overview.accounts.total}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                <span>{overview.accounts.active7d} active (7d)</span>
                <span>•</span>
                <span className={overview.accounts.suspended > 0 ? "text-[var(--danger)]" : ""}>
                  {overview.accounts.suspended} suspended
                </span>
              </div>
            </CraftFrame>

            <CraftFrame interactive innerClassName="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-muted)]">Creator Plan</span>
                <BeveledIconTile size="sm" tone="good">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                </BeveledIconTile>
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[var(--fg)] tabular-nums">
                {overview.accounts.creator}
              </div>
              <div className="mt-2 text-xs text-[var(--fg-muted)]">
                {overview.accounts.free} on Free tier
              </div>
            </CraftFrame>

            <CraftFrame interactive innerClassName="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-muted)]">Today&apos;s Usage</span>
                <BeveledIconTile size="sm" tone="accent">
                  <Activity className="h-3.5 w-3.5" strokeWidth={1.75} />
                </BeveledIconTile>
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[var(--fg)] tabular-nums">
                {overview.todayUsage.generations}{" "}
                <span className="text-sm font-normal text-[var(--fg-muted)]">gens</span>
              </div>
              <div className="mt-2 text-xs text-[var(--fg-muted)]">
                {overview.todayUsage.refinements} refines • {overview.todayUsage.voiceAnalyses} voice
              </div>
            </CraftFrame>

            <CraftFrame interactive innerClassName="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-muted)]">Failed Today</span>
                <BeveledIconTile
                  size="sm"
                  tone={overview.todayUsage.failedRequests > 0 ? "warn" : "neutral"}
                >
                  <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                </BeveledIconTile>
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[var(--fg)] tabular-nums">
                {overview.todayUsage.failedRequests}
              </div>
              <div className="mt-2 text-xs">
                <Link
                  href="/observability"
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                >
                  Open observability
                  <span className="inline-block transition-transform duration-200 ease-[var(--ease)] group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </CraftFrame>
          </div>

          {/* Shortcuts & Recent Audit */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <CraftFrame innerClassName="p-5">
              <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                Operator Workflows
              </h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                Jump directly into daily management tasks
              </p>
              <div className="mt-4 space-y-2">
                {[
                  { href: "/users", label: "Users, Grants & Quotas" },
                  { href: "/plans", label: "Plan Limits & Policies" },
                  { href: "/billing", label: "Billing & Webhooks" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg-soft)] transition-all duration-150 ease-[var(--ease)] hover:border-[var(--border-2)] hover:bg-[var(--pill-bg-hover)] hover:text-[var(--fg)]"
                  >
                    <span>{item.label}</span>
                    <span className="inline-block text-[var(--fg-faint)] transition-transform duration-200 ease-[var(--ease)] group-hover:translate-x-1 group-hover:text-[var(--fg)]">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </CraftFrame>

            <CraftFrame className="lg:col-span-2" innerClassName="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                  Recent Admin Activity
                </h2>
                <Link
                  href="/audit"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  View all →
                </Link>
              </div>
              <div className="mt-4 divide-y divide-[var(--border-1)]">
                {recentAudit.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--fg-muted)]">
                    No audit entries recorded yet.
                  </p>
                ) : (
                  recentAudit.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md border border-[var(--border-1)] bg-[var(--pill-bg)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--fg-soft)]">
                            {entry.action}
                          </span>
                          {entry.target_user_id && (
                            <Link
                              href={`/users/${encodeURIComponent(entry.target_user_id)}`}
                              className="truncate font-mono text-[var(--accent)] hover:underline"
                            >
                              {entry.target_user_id}
                            </Link>
                          )}
                        </div>
                        {entry.reason && (
                          <p className="mt-0.5 truncate text-[var(--fg-muted)]">{entry.reason}</p>
                        )}
                      </div>
                      <span className="shrink-0 text-[var(--fg-faint)]">
                        {formatRelativeTime(entry.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CraftFrame>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
