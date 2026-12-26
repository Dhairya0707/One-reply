"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CraftFrame, StatusPill, TactileButton } from "@/components/craft";
import { BillingResponse, getBilling } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export default function BillingPage() {
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getBilling();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checkoutAttempts = data?.checkoutAttempts ?? [];
  const billingEvents = data?.billingEvents ?? [];

  return (
    <AdminShell
      title="Billing & Webhooks"
      subtitle={
        data
          ? `Environment: ${data.environment || "unconfigured"} · Checkout: ${data.billingEnabled ? "Enabled" : "Disabled"}`
          : "Subscriptions, checkout attempts, webhooks, and billing audit trail"
      }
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

      {!data ? (
        <CraftFrame innerClassName="p-10 text-center text-xs text-[var(--fg-muted)]">
          {loading ? "Loading billing data..." : "No billing data."}
        </CraftFrame>
      ) : (
        <div className="space-y-6">
          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Subscriptions ({data.subscriptions.length})
            </h2>
            {data.subscriptions.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No subscriptions found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">User</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Env</th>
                      <th className="py-2 pr-4 font-medium">Subscription ID</th>
                      <th className="py-2 pr-4 font-medium">Period End</th>
                      <th className="py-2 font-medium">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {data.subscriptions.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 pr-4">
                          <Link
                            href={`/users/${encodeURIComponent(s.user_id)}`}
                            className="font-medium text-[var(--accent)] hover:underline"
                          >
                            {s.email || s.user_id}
                          </Link>
                        </td>
                        <td className="py-2 pr-4">
                          <StatusPill tone={s.status === "active" ? "good" : "neutral"}>
                            {s.status}
                            {s.cancel_at_period_end ? " (cancelling)" : ""}
                          </StatusPill>
                        </td>
                        <td className="py-2 pr-4 font-mono text-[var(--fg-muted)]">
                          {s.environment || "—"}
                        </td>
                        <td className="py-2 pr-4 font-mono text-[var(--fg-muted)]">
                          {s.provider_subscription_id}
                        </td>
                        <td className="py-2 pr-4 text-[var(--fg-soft)]">
                          {formatDateTime(s.current_period_end)}
                        </td>
                        <td className="py-2 text-[var(--fg-muted)]">
                          {formatDateTime(s.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>

          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Checkout Attempts ({checkoutAttempts.length})
            </h2>
            {checkoutAttempts.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No checkout attempts recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">User</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Session ID</th>
                      <th className="py-2 pr-4 font-medium">Created</th>
                      <th className="py-2 font-medium">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {checkoutAttempts.map((ca) => (
                      <tr key={ca.id}>
                        <td className="py-2 pr-4">
                          <Link
                            href={`/users/${encodeURIComponent(ca.user_id)}`}
                            className="font-medium text-[var(--accent)] hover:underline"
                          >
                            {ca.email || ca.user_id}
                          </Link>
                        </td>
                        <td className="py-2 pr-4">
                          <StatusPill
                            tone={
                              ca.status === "succeeded"
                                ? "good"
                                : ca.status === "expired" || ca.status === "unknown"
                                  ? "danger"
                                  : "neutral"
                            }
                          >
                            {ca.status}
                          </StatusPill>
                        </td>
                        <td className="py-2 pr-4 font-mono text-[var(--fg-muted)]">
                          {ca.session_id || ca.id.slice(0, 14)}
                        </td>
                        <td className="py-2 pr-4 text-[var(--fg-muted)]">
                          {formatDateTime(ca.created_at)}
                        </td>
                        <td className="py-2 text-[var(--fg-muted)]">
                          {formatDateTime(ca.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>

          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Recent Webhook Events ({data.webhookEvents.length})
            </h2>
            {data.webhookEvents.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No webhook events recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Source / Type</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Attempts</th>
                      <th className="py-2 pr-4 font-medium">Last Error</th>
                      <th className="py-2 font-medium">Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {data.webhookEvents.map((evt) => (
                      <tr key={evt.id}>
                        <td className="py-2 pr-4 font-mono text-[var(--fg)]">
                          {evt.source}: {evt.event_type}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusPill
                            tone={
                              evt.status === "processed"
                                ? "good"
                                : evt.status === "failed"
                                  ? "danger"
                                  : "neutral"
                            }
                          >
                            {evt.status}
                          </StatusPill>
                        </td>
                        <td className="py-2 pr-4 tabular-nums text-[var(--fg-muted)]">
                          {evt.attempts}
                        </td>
                        <td className="py-2 pr-4 text-[var(--danger)]">
                          {evt.last_error || "—"}
                        </td>
                        <td className="py-2 text-[var(--fg-muted)]">
                          {formatDateTime(evt.received_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>

          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Billing Audit Trail ({billingEvents.length})
            </h2>
            {billingEvents.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No billing audit events recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Event</th>
                      <th className="py-2 pr-4 font-medium">User</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Message</th>
                      <th className="py-2 font-medium">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {billingEvents.map((be) => (
                      <tr key={be.id}>
                        <td className="py-2 pr-4 font-mono text-[var(--fg)]">
                          {be.event_type}
                        </td>
                        <td className="py-2 pr-4">
                          {be.user_id ? (
                            <Link
                              href={`/users/${encodeURIComponent(be.user_id)}`}
                              className="font-medium text-[var(--accent)] hover:underline"
                            >
                              {be.email || be.user_id}
                            </Link>
                          ) : (
                            <span className="text-[var(--fg-muted)]">—</span>
                          )}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusPill
                            tone={
                              be.status === "succeeded"
                                ? "good"
                                : be.status === "failed" || be.status === "blocked"
                                  ? "danger"
                                  : "neutral"
                            }
                          >
                            {be.status}
                          </StatusPill>
                        </td>
                        <td className="py-2 pr-4 text-[var(--fg-soft)]">
                          {be.message || "—"}
                        </td>
                        <td className="py-2 text-[var(--fg-muted)]">
                          {formatDateTime(be.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>
        </div>
      )}
    </AdminShell>
  );
}
