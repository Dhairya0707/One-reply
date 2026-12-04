"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

interface SubscriptionRow {
  id: string;
  user_id: string;
  email: string | null;
  provider_subscription_id: string;
  provider_customer_id: string;
  status: string;
  current_period_end: number | null;
  cancel_at_period_end: number | null;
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

interface BillingOverviewResponse {
  billingEnabled: boolean;
  subscriptions: SubscriptionRow[];
  webhookEvents: WebhookEventRow[];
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
      <Card className="border-[var(--danger)]/40">
        <CardContent className="pt-6 text-sm text-[var(--danger)]">{error}</CardContent>
      </Card>
    );
  }

  if (!data) {
    return <p className="text-sm text-[var(--muted-foreground)]">Loading billing...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
            Billing & Webhooks
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Dodo Payments subscriptions and durable webhook inbox status.
          </p>
        </div>
        <Badge variant={data.billingEnabled ? "success" : "neutral"} size="sm">
          {data.billingEnabled ? "Checkout Enabled" : "Checkout Disabled"}
        </Badge>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Subscriptions ({data.subscriptions.length})</CardTitle>
          <CardDescription>Recent Dodo Payments subscription projections.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Subscription ID</th>
                <th className="px-4 py-3 font-medium">Period End</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {data.subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    No subscriptions recorded yet.
                  </td>
                </tr>
              ) : (
                data.subscriptions.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/admin/users/${encodeURIComponent(s.user_id)}`} className="font-medium text-[var(--fg)] hover:underline">
                        {s.email || s.user_id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={s.status === "active" ? "success" : "neutral"} size="sm">
                        {s.status}
                        {s.cancel_at_period_end ? " (cancelling)" : ""}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--muted-foreground)]">
                      {s.provider_subscription_id}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {s.current_period_end ? new Date(s.current_period_end * 1000).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Webhook Events ({data.webhookEvents.length})</CardTitle>
          <CardDescription>Recent Dodo & Clerk webhook deliveries.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Source / Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {data.webhookEvents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    No webhook events recorded yet.
                  </td>
                </tr>
              ) : (
                data.webhookEvents.map((e) => (
                  <tr key={e.id} className="hover:bg-[var(--soft-bg)] transition-colors">
                    <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {new Date(e.received_at * 1000).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--fg)]">
                      {e.source}:{e.event_type}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={e.status === "processed" ? "success" : e.status === "failed" ? "danger" : "neutral"} size="sm">
                        {e.status} ({e.attempts})
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                      {e.last_error || "—"}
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
