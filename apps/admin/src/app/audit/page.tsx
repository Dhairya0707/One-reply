"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CraftFrame, TactileButton } from "@/components/craft";
import { AuditEntryRow, getAuditLog } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntryRow[]>([]);
  const [offset, setOffset] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 50;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAuditLog(limit, offset);
      setEntries(res.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit log");
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell
      title="Audit Log"
      subtitle="Immutable trail of all admin mutations"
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
      {error && (
        <CraftFrame className="mb-5" innerClassName="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-medium text-[var(--danger)]">{error}</span>
          <TactileButton variant="danger" onClick={load}>
            Retry
          </TactileButton>
        </CraftFrame>
      )}

      <CraftFrame>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-1)] bg-[var(--pill-bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target User</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-1)]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                    {loading ? "Loading audit entries..." : "No audit entries found."}
                  </td>
                </tr>
              ) : (
                entries.map((e) => {
                  const open = expandedId === e.id;
                  return (
                    <React.Fragment key={e.id}>
                      <tr className="transition-colors hover:bg-[var(--pill-bg)]">
                        <td className="px-4 py-2.5">
                          <span className="rounded-md border border-[var(--border-1)] bg-[var(--pill-bg)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--fg-soft)]">
                            {e.action}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[var(--fg-muted)]">
                          {e.actor_user_id}
                        </td>
                        <td className="px-4 py-2.5 font-mono">
                          {e.target_user_id ? (
                            <Link
                              href={`/users/${encodeURIComponent(e.target_user_id)}`}
                              className="text-[var(--accent)] hover:underline"
                            >
                              {e.target_user_id}
                            </Link>
                          ) : (
                            <span className="text-[var(--fg-faint)]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--fg-soft)]">{e.reason || "—"}</td>
                        <td className="px-4 py-2.5 text-[var(--fg-muted)]">
                          {formatDateTime(e.created_at)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {(e.before_json || e.after_json) && (
                            <button
                              onClick={() => setExpandedId(open ? null : e.id)}
                              className="font-medium text-[var(--accent)] hover:underline"
                            >
                              {open ? "Hide" : "Inspect"}
                            </button>
                          )}
                        </td>
                      </tr>
                      {open && (
                        <tr className="bg-[var(--pill-bg)]">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div>
                                <div className="mb-1 text-[11px] font-medium text-[var(--fg-muted)]">
                                  Before
                                </div>
                                <pre className="overflow-auto rounded-xl border border-[var(--border-1)] bg-[var(--surface)] p-2.5 font-mono text-[11px] text-[var(--fg-soft)]">
                                  {e.before_json || "null"}
                                </pre>
                              </div>
                              <div>
                                <div className="mb-1 text-[11px] font-medium text-[var(--fg-muted)]">
                                  After
                                </div>
                                <pre className="overflow-auto rounded-xl border border-[var(--border-1)] bg-[var(--surface)] p-2.5 font-mono text-[11px] text-[var(--fg-soft)]">
                                  {e.after_json || "null"}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-1)] bg-[var(--pill-bg)] px-4 py-3 text-xs text-[var(--fg-muted)]">
          <span>Offset: {offset}</span>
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
              disabled={entries.length < limit}
              onClick={() => setOffset(offset + limit)}
              className="px-2.5 py-1"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </TactileButton>
          </div>
        </div>
      </CraftFrame>
    </AdminShell>
  );
}
