"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";

interface SubscriptionRow {
  id: string;
  user_id: string;
  email: string | null;
  provider_subscription_id: string;
  provider_customer_id: string;
  environment?: string | null;
  status: string;
  current_period_end: string | number | null;
  cancel_at_period_end: number | null;
  updated_at: number;
}

interface CheckoutAttemptRow {
  id: string;
  user_id: string;
  email: string | null;
  environment: string | null;
  session_id: string | null;
  status: string;
  created_at: number;
  updated_at: number;
}

interface WebhookEventRow {
  id: string;
  source: string;
  event_id: string;
  event_type: string;
  status: string;
  attempts: number;
  last_error: string | null;
  received_at: number;
}

interface BillingAuditEventRow {
  id: string;
  user_id: string | null;
  email: string | null;
  event_type: string;
  source: string;
  status: string;
  message: string | null;
  created_at: number;
}

interface BillingOverviewResponse {
  environment?: string;
  billingEnabled: boolean;
  subscriptions: SubscriptionRow[];
  checkoutAttempts?: CheckoutAttemptRow[];
  webhookEvents: WebhookEventRow[];
  billingEvents?: BillingAuditEventRow[];
}

function formatDateValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const d = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
}

export default function AdminBillingPage() {
  const { getToken } = useAuth();
  const [data, setData] = useState<BillingOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<BillingOverviewResponse>("/api/admin/billing", getToken)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [getToken]);

  if (error) {
    return (
      <div className="adm-banner danger" role="alert">
        {error}
      </div>
    );
  }

  if (!data) {
    return <p style={{ fontSize: 14, color: "var(--adm-muted)" }}>Loading billing...</p>;
  }

  const checkoutAttempts = data.checkoutAttempts ?? [];
  const billingEvents = data.billingEvents ?? [];

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Billing &amp; webhooks</h1>
          <p>Dodo Payments Creator ($4.99/mo) subscriptions, checkout attempts, webhooks, and audit logs.</p>
        </div>
        <div className="adm-head-actions" style={{ display: "flex", gap: 8 }}>
          <span className="adm-pill">
            {data.environment || "unconfigured"}
          </span>
          <span className={data.billingEnabled ? "adm-pill good" : "adm-pill warn"}>
            {data.billingEnabled ? "Checkout enabled" : "Checkout disabled"}
          </span>
        </div>
      </div>

      <div className="adm-panel flush">
        <div className="adm-panel-head">
          <div>
            <h2>Subscriptions ({data.subscriptions.length})</h2>
            <p>Recent Dodo Payments subscription projections.</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Status</th>
                <th>Subscription ID</th>
                <th>Period end</th>
              </tr>
            </thead>
            <tbody>
              {data.subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 28 }}>
                    No subscriptions recorded yet.
                  </td>
                </tr>
              ) : (
                data.subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link
                        href={`/admin/users/${encodeURIComponent(s.user_id)}`}
                        style={{ color: "var(--adm-ink)", fontWeight: 600, textDecoration: "none" }}
                      >
                        {s.email || s.user_id}
                      </Link>
                    </td>
                    <td>
                      <span className={s.status === "active" ? "adm-pill good" : "adm-pill"}>
                        {s.status}
                        {s.cancel_at_period_end ? " (cancelling)" : ""}
                      </span>
                    </td>
                    <td className="mono muted">{s.provider_subscription_id}</td>
                    <td className="muted">{formatDateValue(s.current_period_end)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-panel flush">
        <div className="adm-panel-head">
          <div>
            <h2>Checkout attempts ({checkoutAttempts.length})</h2>
            <p>Recent checkout sessions initiated from the dashboard.</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Status</th>
                <th>Session</th>
              </tr>
            </thead>
            <tbody>
              {checkoutAttempts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 28 }}>
                    No checkout attempts recorded yet.
                  </td>
                </tr>
              ) : (
                checkoutAttempts.map((ca) => (
                  <tr key={ca.id}>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {formatDateValue(ca.created_at)}
                    </td>
                    <td>
                      <Link
                        href={`/admin/users/${encodeURIComponent(ca.user_id)}`}
                        style={{ color: "var(--adm-ink)", fontWeight: 600, textDecoration: "none" }}
                      >
                        {ca.email || ca.user_id}
                      </Link>
                    </td>
                    <td>
                      <span
                        className={
                          ca.status === "succeeded"
                            ? "adm-pill good"
                            : ca.status === "expired" || ca.status === "unknown"
                              ? "adm-pill danger"
                              : "adm-pill"
                        }
                      >
                        {ca.status}
                      </span>
                    </td>
                    <td className="mono muted">{ca.session_id || ca.id.slice(0, 14)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-panel flush">
        <div className="adm-panel-head">
          <div>
            <h2>Webhook events ({data.webhookEvents.length})</h2>
            <p>Recent Dodo &amp; Clerk webhook deliveries.</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Source / Type</th>
                <th>Status</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {data.webhookEvents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted" style={{ textAlign: "center", padding: 28 }}>
                    No webhook events recorded yet.
                  </td>
                </tr>
              ) : (
                data.webhookEvents.map((e) => (
                  <tr key={e.id}>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {formatDateValue(e.received_at)}
                    </td>
                    <td className="mono">
                      {e.source}:{e.event_type}
                    </td>
                    <td>
                      <span
                        className={
                          e.status === "processed"
                            ? "adm-pill good"
                            : e.status === "failed"
                              ? "adm-pill danger"
                              : "adm-pill"
                        }
                      >
                        {e.status} ({e.attempts})
                      </span>
                    </td>
                    <td className="muted">{e.last_error || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-panel flush">
        <div className="adm-panel-head">
          <div>
            <h2>Billing audit trail ({billingEvents.length})</h2>
            <p>End-to-end log of checkouts, portals, payments, webhooks, and grant guards.</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Event</th>
                <th>User</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {billingEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted" style={{ textAlign: "center", padding: 28 }}>
                    No billing audit events recorded yet.
                  </td>
                </tr>
              ) : (
                billingEvents.map((be) => (
                  <tr key={be.id}>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {formatDateValue(be.created_at)}
                    </td>
                    <td className="mono">{be.event_type}</td>
                    <td>
                      {be.user_id ? (
                        <Link
                          href={`/admin/users/${encodeURIComponent(be.user_id)}`}
                          style={{ color: "var(--adm-ink)", fontWeight: 600, textDecoration: "none" }}
                        >
                          {be.email || be.user_id}
                        </Link>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={
                          be.status === "succeeded"
                            ? "adm-pill good"
                            : be.status === "failed" || be.status === "blocked"
                              ? "adm-pill danger"
                              : "adm-pill"
                        }
                      >
                        {be.status}
                      </span>
                    </td>
                    <td className="muted">{be.message || "—"}</td>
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
