"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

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
      <Card className="border-[var(--danger)]/40">
        <CardContent className="pt-6 text-sm text-[var(--danger)]">{error}</CardContent>
      </Card>
    );
  }

  if (!data) {
    return <p className="text-sm text-[var(--muted-foreground)]">Loading overview...</p>;
  }

  const cards = [
    { label: "Total Accounts", value: data.accounts.total, sub: `${data.accounts.activeStatus} active` },
    { label: "Active (7d)", value: data.accounts.active7d, sub: "Recent API activity" },
    { label: "Free / Creator", value: `${data.accounts.free} / ${data.accounts.creator}`, sub: "Current plan split" },
    { label: "Suspended", value: data.accounts.suspended, sub: "Blocked accounts" },
    { label: "Generations Today", value: data.todayUsage.generations, sub: "UTC day total" },
    { label: "Refinements Today", value: data.todayUsage.refinements, sub: "UTC day total" },
    { label: "Voice Analyses Today", value: data.todayUsage.voiceAnalyses, sub: "UTC day total" },
    { label: "Failed Requests Today", value: data.todayUsage.failedRequests, sub: "Released reservations" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
            Operations Overview
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Live D1 account, entitlement, and usage accounting summary.
          </p>
        </div>
        <Badge variant="neutral" size="sm">
          UTC Date: {data.dateUtc}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-2xl font-display">{card.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[var(--faint)]">{card.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
