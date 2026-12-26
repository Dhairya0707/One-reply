"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  RefreshCw,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CraftFrame, CraftSelect, StatusPill, TactileButton } from "@/components/craft";
import { useToast } from "@/components/ToastProvider";
import { AdminUserRow, listUsers, syncClerkUsers } from "@/lib/api";
import { formatRelativeTime } from "@/lib/format";

function UsersDirectoryInner() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [plan, setPlan] = useState("");
  const [sort, setSort] = useState<"created" | "usage_today" | "usage_total">("usage_today");
  const [offset, setOffset] = useState(0);
  const limit = 25;

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listUsers({
        q: q.trim() || undefined,
        status: status || undefined,
        plan: plan || undefined,
        sort,
        limit,
        offset,
      });
      setUsers(res.users);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [q, status, plan, sort, offset]);

  useEffect(() => {
    const paramQ = searchParams.get("q") || "";
    if (paramQ !== q) {
      setQ(paramQ);
      setOffset(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSyncClerk = async () => {
    setSyncing(true);
    try {
      const res = await syncClerkUsers();
      toast.success(`Synced ${res.synced} users from Clerk`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Clerk sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    load();
  };

  return (
    <AdminShell
      title="Users & Entitlements"
      subtitle={`${total} total accounts`}
      actions={
        <TactileButton variant="secondary" onClick={handleSyncClerk} disabled={syncing}>
          <UserCheck
            className={`h-3.5 w-3.5 text-[var(--accent)] ${syncing ? "animate-pulse" : ""}`}
            strokeWidth={1.75}
          />
          {syncing ? "Syncing Clerk..." : "Sync Clerk Users"}
        </TactileButton>
      }
    >
      <div className="space-y-4">
        {error && (
          <CraftFrame innerClassName="flex items-center justify-between px-4 py-3">
            <span className="text-xs font-medium text-[var(--danger)]">{error}</span>
            <TactileButton variant="danger" onClick={load}>
              Retry
            </TactileButton>
          </CraftFrame>
        )}

        {/* Filter Bar */}
        <CraftFrame innerClassName="p-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-faint)]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by email or user ID..."
                className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] py-1.5 pl-9 pr-3 text-xs text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            <CraftSelect
              value={plan}
              onChange={(e) => {
                setPlan(e.target.value);
                setOffset(0);
              }}
              className="text-xs"
            >
              <option value="">All plans</option>
              <option value="free">Free</option>
              <option value="pro">Creator (Pro)</option>
            </CraftSelect>

            <CraftSelect
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setOffset(0);
              }}
              className="text-xs"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="deleted">Deleted</option>
            </CraftSelect>

            <CraftSelect
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as "created" | "usage_today" | "usage_total");
                setOffset(0);
              }}
              className="text-xs"
            >
              <option value="usage_today">Most req today</option>
              <option value="usage_total">Most req all-time</option>
              <option value="created">Newest first</option>
            </CraftSelect>

            <TactileButton type="submit">Filter</TactileButton>

            <TactileButton
              type="button"
              variant="secondary"
              onClick={load}
              disabled={loading}
              aria-label="Refresh"
              className="px-2.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.75}
              />
            </TactileButton>
          </form>
        </CraftFrame>

        {/* Users Table */}
        <CraftFrame>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-1)] bg-[var(--pill-bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Today (req)</th>
                  <th className="px-4 py-3">All-time</th>
                  <th className="px-4 py-3">Last Seen</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-1)]">
                {loading && users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
                      No users match the current filter.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const initial = (u.email || u.id || "?").slice(0, 1).toUpperCase();
                    return (
                      <tr
                        key={u.id}
                        className="transition-colors hover:bg-[var(--pill-bg)]"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-1)] bg-[var(--tile-bg)] text-xs font-semibold text-[var(--fg)] shadow-[inset_0_1px_0_var(--hairline-soft)]">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/users/${encodeURIComponent(u.id)}`}
                                className="block truncate text-xs font-medium text-[var(--fg)] hover:underline"
                              >
                                {u.email || (
                                  <span className="italic text-[var(--fg-faint)]">No email</span>
                                )}
                              </Link>
                              <div className="truncate font-mono text-[11px] text-[var(--fg-muted)]">
                                {u.id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={u.plan === "pro" ? "good" : "neutral"}>
                            {u.plan === "pro" ? "Creator" : "Free"}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill
                            tone={
                              u.status === "active"
                                ? "good"
                                : u.status === "suspended"
                                ? "danger"
                                : "neutral"
                            }
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.status === "active"
                                  ? "bg-[var(--good)]"
                                  : u.status === "suspended"
                                  ? "bg-[var(--danger)]"
                                  : "bg-[var(--fg-faint)]"
                              }`}
                            />
                            {u.status}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          <div className="font-semibold text-[var(--fg)]">
                            {u.today_total ?? 0}
                          </div>
                          <div className="text-[10.5px] text-[var(--fg-muted)]">
                            {u.today_gen ?? 0} gen · {u.today_refine ?? 0} ref · {u.today_voice ?? 0} voice
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          <div className="font-semibold text-[var(--fg)]">
                            {u.total_requests ?? 0}
                          </div>
                          <div className="text-[10.5px] text-[var(--fg-muted)]">
                            {u.total_gen ?? 0} gen · {u.total_refine ?? 0} ref · {u.total_voice ?? 0} voice
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--fg-muted)]">
                          {formatRelativeTime(u.last_seen_at)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/users/${encodeURIComponent(u.id)}`}
                            className="group inline-flex items-center gap-1 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1 text-xs font-medium text-[var(--fg-soft)] transition-all hover:border-[var(--border-2)] hover:bg-[var(--pill-bg-hover)] hover:text-[var(--fg)]"
                          >
                            Inspect
                            <ArrowUpRight
                              className="h-3.5 w-3.5 text-[var(--fg-faint)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--fg)]"
                              strokeWidth={1.75}
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-1)] bg-[var(--pill-bg)] px-4 py-3 text-xs text-[var(--fg-muted)]">
            <span>
              Showing {total === 0 ? 0 : offset + 1}–{Math.min(offset + limit, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <TactileButton
                variant="secondary"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
                className="px-2.5 py-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Prev
              </TactileButton>
              <TactileButton
                variant="secondary"
                disabled={offset + limit >= total}
                onClick={() => setOffset(offset + limit)}
                className="px-2.5 py-1"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </TactileButton>
            </div>
          </div>
        </CraftFrame>
      </div>
    </AdminShell>
  );
}

export default function UsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-[var(--fg-muted)]">
          Loading users...
        </div>
      }
    >
      <UsersDirectoryInner />
    </Suspense>
  );
}
