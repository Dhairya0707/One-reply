"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Activity, ArrowRight, CreditCard, Layers, Users } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";

interface OverviewData {
  dateUtc: string;
  accounts: {
    total: number;
    activeStatus: number;
    suspended: number;
    free: number;
    creator: number;
    active7d: number;
  };
  todayUsage: {
    generations: number;
    refinements: number;
    voiceAnalyses: number;
    failedRequests: number;
  };
}

export default function AdminOverviewPage() {
  const { getToken } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<OverviewData>("/api/admin/overview", getToken)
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
    return <p style={{ fontSize: 14, color: "var(--adm-muted)" }}>Loading overview...</p>;
  }

  const cards = [
    { label: "Total accounts", value: data.accounts.total, sub: `${data.accounts.activeStatus} active` },
    { label: "Active (7d)", value: data.accounts.active7d, sub: "Recent API activity" },
    { label: "Free / Creator", value: `${data.accounts.free} / ${data.accounts.creator}`, sub: "Current plan split" },
    { label: "Suspended", value: data.accounts.suspended, sub: "Blocked accounts" },
    { label: "Generations today", value: data.todayUsage.generations, sub: "UTC day total" },
    { label: "Refinements today", value: data.todayUsage.refinements, sub: "UTC day total" },
    { label: "Voice analyses today", value: data.todayUsage.voiceAnalyses, sub: "UTC day total" },
    { label: "Failed requests today", value: data.todayUsage.failedRequests, sub: "Released reservations" },
  ];

  const totalPlans = Math.max(1, data.accounts.free + data.accounts.creator);
  const creatorPct = Math.round((data.accounts.creator / totalPlans) * 100);

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Operations overview</h1>
          <p>Live D1 accounts, plan entitlements, and daily usage accounting.</p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-pill mono">UTC {data.dateUtc}</span>
        </div>
      </div>

      <div className="adm-kpi-grid">
        {cards.map((card) => (
          <div key={card.label} className="adm-kpi">
            <span className="adm-kpi-label">{card.label}</span>
            <span className="adm-kpi-value">{card.value}</span>
            <span className="adm-kpi-sub">{card.sub}</span>
          </div>
        ))}
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head" style={{ marginBottom: 10 }}>
          <div>
            <h2>Plan split</h2>
            <p>
              Free ($0/mo) vs Creator ($4.99/mo) across active non-deleted accounts.
            </p>
          </div>
          <span className="adm-pill sky">{creatorPct}% Creator</span>
        </div>
        <div
          style={{
            height: 8,
            borderRadius: 999,
            background: "#e9f0f7",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${creatorPct}%`,
              borderRadius: 999,
              background: "var(--adm-sky)",
              transition: "width 240ms ease",
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 8,
            fontSize: 12.5,
            color: "var(--adm-muted)",
          }}
        >
          <span>Free: {data.accounts.free}</span>
          <span>Creator: {data.accounts.creator}</span>
        </div>
      </div>

      <div className="adm-quick-grid">
        <Link href="/admin/users" className="adm-quick-card">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Users size={16} color="var(--adm-sky)" />
              <h3>Manage users</h3>
            </div>
            <p>Search Clerk accounts, grant Creator access, override limits, or sync users.</p>
          </div>
          <ArrowRight size={16} color="var(--adm-muted)" style={{ flex: "none", marginTop: 2 }} />
        </Link>

        <Link href="/admin/observability" className="adm-quick-card">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Activity size={16} color="var(--adm-sky)" />
              <h3>Observability</h3>
            </div>
            <p>Check Cloudflare Workers, Langfuse AI traces, Groq quotas, and reply feedback.</p>
          </div>
          <ArrowRight size={16} color="var(--adm-muted)" style={{ flex: "none", marginTop: 2 }} />
        </Link>

        <Link href="/admin/plans" className="adm-quick-card">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Layers size={16} color="var(--adm-sky)" />
              <h3>Plans & limits</h3>
            </div>
            <p>Review Free ($0), Creator ($4.99), Legend (soon), and publish default quotas.</p>
          </div>
          <ArrowRight size={16} color="var(--adm-muted)" style={{ flex: "none", marginTop: 2 }} />
        </Link>

        <Link href="/admin/billing" className="adm-quick-card">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <CreditCard size={16} color="var(--adm-sky)" />
              <h3>Billing & webhooks</h3>
            </div>
            <p>Inspect Dodo Payments checkout status, subscriptions, and webhook deliveries.</p>
          </div>
          <ArrowRight size={16} color="var(--adm-muted)" style={{ flex: "none", marginTop: 2 }} />
        </Link>
      </div>
    </>
  );
}
