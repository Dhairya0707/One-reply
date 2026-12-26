"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";

interface UserRow {
  id: string;
  email: string | null;
  plan: string;
  status: string;
  last_seen_at: number | null;
  created_at: number;
  today_gen?: number;
  today_refine?: number;
  today_voice?: number;
  today_total?: number;
  total_gen?: number;
  total_refine?: number;
  total_voice?: number;
  total_requests?: number;
}

export default function AdminUsersPage() {
  const { getToken } = useAuth();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"usage_today" | "usage_total" | "created">("usage_today");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(
    (q: string, s: string) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (s) params.set("sort", s);
      adminFetch<{ users: UserRow[]; total: number }>(`/api/admin/users?${params.toString()}`, getToken)
        .then((res) => {
          setUsers(res.users);
          setTotal(res.total);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    },
    [getToken]
  );

  const handleSyncClerk = async () => {
    setSyncing(true);
    setError(null);
    setSyncMessage(null);
    try {
      const res = await adminFetch<{ synced: number }>("/api/admin/users/sync-clerk", getToken, {
        method: "POST",
      });
      setSyncMessage(`Synced ${res.synced} user(s) from Clerk.`);
      loadUsers(query, sort);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    loadUsers(query, sort);
  }, [sort, loadUsers]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Users ({total})</h1>
          <p>Search synced Clerk accounts and inspect per-user request usage.</p>
        </div>
        <div className="adm-head-actions">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadUsers(query, sort);
            }}
            style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search email or Clerk ID..."
              className="adm-input sm"
              style={{ width: 220 }}
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "usage_today" | "usage_total" | "created")}
              className="adm-input sm"
              aria-label="Sort users"
            >
              <option value="usage_today">Most req today</option>
              <option value="usage_total">Most req all-time</option>
              <option value="created">Newest first</option>
            </select>
            <button type="submit" className="adm-btn primary sm">
              Search
            </button>
          </form>
          <button
            type="button"
            className="adm-btn secondary sm"
            disabled={syncing}
            onClick={handleSyncClerk}
          >
            {syncing ? "Syncing..." : "Sync from Clerk"}
          </button>
        </div>
      </div>

      {syncMessage ? (
        <div className="adm-banner good" role="status">
          {syncMessage}
        </div>
      ) : null}

      {error ? (
        <div className="adm-banner danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="adm-panel flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Today (req)</th>
                <th>All-time</th>
                <th>Last seen</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 32 }}>
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 32 }}>
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.email || "No email"}</div>
                      <div className="mono muted" style={{ fontSize: 11.5 }}>{u.id}</div>
                    </td>
                    <td>
                      <span className={u.plan === "pro" ? "adm-pill sky" : "adm-pill"}>
                        {u.plan === "pro" ? "Creator" : "Free"}
                      </span>
                    </td>
                    <td>
                      <span className={u.status === "active" ? "adm-pill good" : "adm-pill danger"}>
                        {u.status}
                      </span>
                    </td>
                    <td style={{ fontVariantNumeric: "tabular-nums" }}>
                      <div style={{ fontWeight: 600 }}>{u.today_total ?? 0}</div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {u.today_gen ?? 0} gen · {u.today_refine ?? 0} ref · {u.today_voice ?? 0} voice
                      </div>
                    </td>
                    <td style={{ fontVariantNumeric: "tabular-nums" }}>
                      <div style={{ fontWeight: 600 }}>{u.total_requests ?? 0}</div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {u.total_gen ?? 0} gen · {u.total_refine ?? 0} ref · {u.total_voice ?? 0} voice
                      </div>
                    </td>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {u.last_seen_at ? new Date(u.last_seen_at * 1000).toLocaleString() : "Never"}
                    </td>
                    <td className="num">
                      <Link
                        href={`/admin/users/${encodeURIComponent(u.id)}`}
                        className="adm-btn secondary sm"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
