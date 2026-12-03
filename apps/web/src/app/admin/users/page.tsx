"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent } from "@/components/wensity/card";

interface UserRow {
  id: string;
  email: string | null;
  plan: string;
  status: string;
  last_seen_at: number | null;
  created_at: number;
}

export default function AdminUsersPage() {
  const { getToken } = useAuth();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleSyncClerk = async () => {
    setSyncing(true);
    setError(null);
    setSyncMessage(null);
    try {
      const res = await adminFetch<{ synced: number }>("/api/admin/users/sync-clerk", getToken, {
        method: "POST",
      });
      setSyncMessage(`Synced ${res.synced} user(s) from Clerk.`);
      loadUsers(query);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const loadUsers = (q: string) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    adminFetch<{ users: UserRow[]; total: number }>(`/api/admin/users?${params.toString()}`, getToken)
      .then((res) => {
        setUsers(res.users);
        setTotal(res.total);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers("");
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
            Users ({total})
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Search synced Clerk accounts and manage plans, quotas, or sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadUsers(query);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search email or Clerk ID..."
              className="w-64 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--border-strong)]"
            />
            <Button type="submit" variant="default" size="sm">
              Search
            </Button>
          </form>
          <Button variant="secondary" size="sm" disabled={syncing} onClick={handleSyncClerk}>
            {syncing ? "Syncing..." : "Sync from Clerk"}
          </Button>
        </div>
      </div>

      {syncMessage && (
        <Card className="border-[var(--good-border)] bg-[var(--good-bg)]">
          <CardContent className="pt-4 pb-4 text-sm text-[var(--good)]">{syncMessage}</CardContent>
        </Card>
      )}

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
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Last Seen</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--fg)]">{u.email || "No email"}</div>
                      <div className="font-mono text-xs text-[var(--faint)]">{u.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.plan === "pro" ? "brand" : "neutral"} size="sm">
                        {u.plan === "pro" ? "Creator" : "Free"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.status === "active" ? "success" : "danger"} size="sm">
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {u.last_seen_at ? new Date(u.last_seen_at * 1000).toLocaleString() : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/users/${encodeURIComponent(u.id)}`}>
                        <Button variant="secondary" size="sm">
                          Manage
                        </Button>
                      </Link>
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
