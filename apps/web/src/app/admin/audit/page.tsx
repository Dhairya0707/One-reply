"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";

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
    <>
      <div className="adm-page-head">
        <div>
          <h1>Audit log</h1>
          <p>Immutable record of every admin access, quota, and session change.</p>
        </div>
      </div>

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
                <th>Time</th>
                <th>Action</th>
                <th>Target</th>
                <th>Reason</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 32 }}>
                    No audit entries yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {new Date(entry.created_at * 1000).toLocaleString()}
                    </td>
                    <td>
                      <span className="adm-pill mono">{entry.action}</span>
                    </td>
                    <td className="mono muted">{entry.target_user_id || "—"}</td>
                    <td>{entry.reason}</td>
                    <td className="mono muted" style={{ fontSize: 11.5 }}>{entry.actor_user_id}</td>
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
