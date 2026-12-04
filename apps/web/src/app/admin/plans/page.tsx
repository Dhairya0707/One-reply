"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

interface PolicyRow {
  id: string;
  version: number;
  plan_key: "free" | "pro";
  public_name: string;
  generation_daily_limit: number;
  refine_daily_limit: number;
  voice_analysis_daily_limit: number;
  allow_voice_studio: number;
  allow_refinements: number;
  published_by: string;
  created_at: number;
}

export default function AdminPlansPage() {
  const { getToken } = useAuth();
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminFetch<{ policies: PolicyRow[] }>("/api/admin/plans", getToken)
      .then((res) => setPolicies(res.policies))
      .catch((err) => setError(err.message));
  }, [getToken]);

  useEffect(() => {
    load();
  }, [load]);

  const currentFree = policies.find((p) => p.plan_key === "free");
  const currentPro = policies.find((p) => p.plan_key === "pro");

  const publish = async (plan: "free" | "pro", gen: number, ref: number, voice: number) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await adminFetch(`/api/admin/plans/${plan}/policies`, getToken, {
        method: "POST",
        body: JSON.stringify({
          generationDailyLimit: gen,
          refineDailyLimit: ref,
          voiceAnalysisDailyLimit: voice,
          allowVoiceStudio: true,
          allowRefinements: true,
          reason: `Updated ${plan} default limits`,
        }),
      });
      setMessage(`Published new ${plan === "pro" ? "Creator" : "Free"} policy.`);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish policy");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
          Plans & Default Limits
        </h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Versioned default daily allowances for Free and Creator plans.
        </p>
      </div>

      {error && (
        <Card className="border-[var(--danger)]/40">
          <CardContent className="pt-4 pb-4 text-sm text-[var(--danger)]">{error}</CardContent>
        </Card>
      )}
      {message && (
        <Card className="border-[var(--good-border)] bg-[var(--good-bg)]">
          <CardContent className="pt-4 pb-4 text-sm text-[var(--good)]">{message}</CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { key: "free" as const, title: "Free", row: currentFree },
          { key: "pro" as const, title: "Creator", row: currentPro },
        ].map(({ key, title, row }) => (
          <Card key={key}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{title} Plan</CardTitle>
                <Badge variant={key === "pro" ? "brand" : "neutral"} size="sm">
                  v{row?.version ?? 1}
                </Badge>
              </div>
              <CardDescription>Current published default limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Generations / day</span>
                <span className="font-semibold text-[var(--fg)]">{row?.generation_daily_limit ?? (key === "pro" ? 500 : 20)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Refinements / day</span>
                <span className="font-semibold text-[var(--fg)]">{row?.refine_daily_limit ?? (key === "pro" ? 2500 : 100)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Voice analyses / day</span>
                <span className="font-semibold text-[var(--fg)]">{row?.voice_analysis_daily_limit ?? (key === "pro" ? 25 : 5)}</span>
              </div>
              <div className="pt-2 border-t border-[var(--border)] flex gap-2">
                <Button
                  disabled={busy}
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    publish(
                      key,
                      (row?.generation_daily_limit ?? (key === "pro" ? 500 : 20)) + 10,
                      row?.refine_daily_limit ?? (key === "pro" ? 2500 : 100),
                      row?.voice_analysis_daily_limit ?? (key === "pro" ? 25 : 5)
                    )
                  }
                >
                  +10 Gen Default
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
