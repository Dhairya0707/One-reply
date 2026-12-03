"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Card, CardContent } from "@/components/wensity/card";

interface AuditEntry {
  id: string;
  actor_user_id: string;
  target_user_id: string | null;
  action: string;
  reason: string;
  request_id: string | null;
  created_at: number;
}

export default function AdminAuditPage() {
  const { getToken } = useAuth();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<{ entries: AuditEntry[] }>("/api/admin/audit", getToken)
      .then((res) => setEntries(res.entries))
      .catch((err) => setError(err.message));
  }, [getToken]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
          Audit Log
        </h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Immutable record of every admin access, quota, and session change.
        </p>
      </div>

      {error && (
        <Card className="border-[var(--danger)]/40">
          <CardContent className="pt-6 text-sm text-[var(--danger)]">{error}</CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    No audit entries yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                    <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {new Date(entry.created_at * 1000).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral" size="sm" className="font-mono">
                        {entry.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--muted-foreground)]">
                      {entry.target_user_id || "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--fg)]">{entry.reason}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--faint)]">
                      {entry.actor_user_id}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
