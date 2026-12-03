"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

interface UserDetailResponse {
  user: {
    id: string;
    email: string | null;
    plan: string;
    status: string;
    last_seen_at: number | null;
    created_at: number;
  };
  entitlements: {
    effectivePlan: string;
    publicPlanName: string;
    accessSource: string;
    status: string;
    resetAt: string;
    activeGrant: {
      id: string;
      planKey: string;
      startsAt: number;
      expiresAt: number | null;
      reason: string;
    } | null;
    limits: {
      generation: { effectiveLimit: number; overrideLimit: number | null; bonus: number; used: number; remaining: number };
      refine: { effectiveLimit: number; overrideLimit: number | null; bonus: number; used: number; remaining: number };
      voice_analysis: { effectiveLimit: number; overrideLimit: number | null; bonus: number; used: number; remaining: number };
    };
  };
  grants: Array<{
    id: string;
    plan_key: string;
    starts_at: number;
    expires_at: number | null;
    revoked_at: number | null;
    reason: string;
    created_at: number;
  }>;
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = decodeURIComponent(params.id);
  const { getToken } = useAuth();

  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [genLimit, setGenLimit] = useState("");
  const [refLimit, setRefLimit] = useState("");
  const [voiceLimit, setVoiceLimit] = useState("");
  const [reason, setReason] = useState("");
  const [bonusAmount, setBonusAmount] = useState("20");

  const load = useCallback(() => {
    adminFetch<UserDetailResponse>(`/api/admin/users/${encodeURIComponent(userId)}`, getToken)
      .then((res) => {
        setData(res);
        setGenLimit(
          res.entitlements.limits.generation.overrideLimit !== null
            ? String(res.entitlements.limits.generation.overrideLimit)
            : ""
        );
        setRefLimit(
          res.entitlements.limits.refine.overrideLimit !== null
            ? String(res.entitlements.limits.refine.overrideLimit)
            : ""
        );
        setVoiceLimit(
          res.entitlements.limits.voice_analysis.overrideLimit !== null
            ? String(res.entitlements.limits.voice_analysis.overrideLimit)
            : ""
        );
      })
      .catch((err) => setError(err.message));
  }, [userId, getToken]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await fn();
      setMessage(successMsg);
      setReason("");
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  if (!data && !error) return <p className="text-sm text-[var(--muted-foreground)]">Loading user...</p>;
  if (error && !data) {
    return (
      <Card className="border-[var(--danger)]/40">
        <CardContent className="pt-6 text-sm text-[var(--danger)]">{error}</CardContent>
      </Card>
    );
  }
  if (!data) return null;

  const { user, entitlements } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] mb-2"
          >
            <ArrowLeft className="size-3.5" />
            All Users
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">
            {user.email || user.id}
          </h1>
          <p className="font-mono text-xs text-[var(--faint)]">{user.id}</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={entitlements.status === "active" ? "success" : "danger"} size="sm">
            {entitlements.status}
          </Badge>
          <Badge variant={entitlements.effectivePlan === "pro" ? "brand" : "neutral"} size="sm">
            {entitlements.publicPlanName} ({entitlements.accessSource})
          </Badge>
        </div>
      </div>

      {error && (
        <Card className="border-[var(--danger)]/40 bg-[var(--danger)]/5">
          <CardContent className="pt-4 pb-4 text-sm text-[var(--danger)]">{error}</CardContent>
        </Card>
      )}
      {message && (
        <Card className="border-[var(--good-border)] bg-[var(--good-bg)]">
          <CardContent className="pt-4 pb-4 text-sm text-[var(--good)]">{message}</CardContent>
        </Card>
      )}

      {entitlements.activeGrant && (
        <Card className="border-[var(--accent-border)] bg-[var(--accent-bg)]">
          <CardContent className="pt-4 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <span className="font-semibold text-[var(--fg)]">
                Active Complimentary {entitlements.activeGrant.planKey === "pro" ? "Creator" : "Free"} Grant
              </span>
              <span className="text-[var(--muted-foreground)] ml-2">
                {entitlements.activeGrant.expiresAt
                  ? `Expires ${new Date(entitlements.activeGrant.expiresAt * 1000).toLocaleDateString()}`
                  : "No expiry"}
                {" · "}
                {entitlements.activeGrant.reason}
              </span>
            </div>
            <Button
              disabled={busy}
              variant="outline"
              size="sm"
              className="border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10"
              onClick={() =>
                runAction(
                  () =>
                    adminFetch(
                      `/api/admin/users/${encodeURIComponent(userId)}/grants/${encodeURIComponent(entitlements.activeGrant!.id)}/revoke`,
                      getToken,
                      {
                        method: "POST",
                        body: JSON.stringify({
                          reason: reason.trim() || "Owner revoked complimentary grant",
                        }),
                      }
                    ),
                  "Complimentary grant revoked."
                )
              }
            >
              Revoke Creator Grant
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["Generations Today", entitlements.limits.generation],
            ["Refinements Today", entitlements.limits.refine],
            ["Voice Analyses Today", entitlements.limits.voice_analysis],
          ] as const
        ).map(([label, q]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl font-display">
                {q.used} / {q.effectiveLimit}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[var(--muted-foreground)]">
                Remaining: {q.remaining} {q.bonus > 0 ? `(includes +${q.bonus} bonus)` : ""}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Access & Quota Controls</CardTitle>
          <CardDescription>
            Every change takes effect immediately on the next API request and writes an immutable audit log entry.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* 1-Click Quick Actions */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Quick Actions (1-click, auto-logged)
            </p>
            <div className="flex flex-wrap gap-2">
              {[20, 50, 100].map((amt) => (
                <Button
                  key={amt}
                  disabled={busy}
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    runAction(
                      () =>
                        adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/quota-adjustments`, getToken, {
                          method: "POST",
                          body: JSON.stringify({
                            operation: "generation",
                            amount: amt,
                            reason: reason.trim() || `Quick +${amt} generations today`,
                          }),
                        }),
                      `Added +${amt} generations today.`
                    )
                  }
                >
                  +{amt} Today
                </Button>
              ))}
              <Button
                disabled={busy}
                variant="secondary"
                size="sm"
                onClick={() =>
                  runAction(
                    () =>
                      adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/limits`, getToken, {
                        method: "PUT",
                        body: JSON.stringify({
                          generationDailyLimit: 100,
                          refineDailyLimit: refLimit === "" ? null : Number(refLimit),
                          voiceAnalysisDailyLimit: voiceLimit === "" ? null : Number(voiceLimit),
                          reason: reason.trim() || "Quick set 100/day generation limit",
                        }),
                      }),
                    "Set generation limit to 100/day."
                  )
                }
              >
                Set 100/day
              </Button>
              <Button
                disabled={busy}
                variant="secondary"
                size="sm"
                onClick={() =>
                  runAction(
                    () =>
                      adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/limits`, getToken, {
                        method: "PUT",
                        body: JSON.stringify({
                          generationDailyLimit: 500,
                          refineDailyLimit: refLimit === "" ? null : Number(refLimit),
                          voiceAnalysisDailyLimit: voiceLimit === "" ? null : Number(voiceLimit),
                          reason: reason.trim() || "Quick set 500/day generation limit",
                        }),
                      }),
                    "Set generation limit to 500/day."
                  )
                }
              >
                Set 500/day
              </Button>
              <Button
                disabled={busy}
                variant="outline"
                size="sm"
                onClick={() =>
                  runAction(
                    () =>
                      adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/limits`, getToken, {
                        method: "PUT",
                        body: JSON.stringify({
                          generationDailyLimit: null,
                          refineDailyLimit: null,
                          voiceAnalysisDailyLimit: null,
                          reason: reason.trim() || "Reset limits to plan defaults",
                        }),
                      }),
                    "Reset limits to plan defaults."
                  )
                }
              >
                Reset to Plan Default
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
              Audit Note (optional — auto-filled if left blank)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note, e.g. Creator onboarding boost..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Gen Limit (blank = inherit, 0 = disable)
              </label>
              <input
                type="number"
                min={0}
                value={genLimit}
                onChange={(e) => setGenLimit(e.target.value)}
                placeholder="Inherit plan"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Refine Limit (blank = inherit)
              </label>
              <input
                type="number"
                min={0}
                value={refLimit}
                onChange={(e) => setRefLimit(e.target.value)}
                placeholder="Inherit plan"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Voice Limit (blank = inherit)
              </label>
              <input
                type="number"
                min={0}
                value={voiceLimit}
                onChange={(e) => setVoiceLimit(e.target.value)}
                placeholder="Inherit plan"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--border)]">
            <Button
              disabled={busy}
              variant="default"
              size="sm"
              onClick={() =>
                runAction(
                  () =>
                    adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/limits`, getToken, {
                      method: "PUT",
                      body: JSON.stringify({
                        generationDailyLimit: genLimit === "" ? null : Number(genLimit),
                        refineDailyLimit: refLimit === "" ? null : Number(refLimit),
                        voiceAnalysisDailyLimit: voiceLimit === "" ? null : Number(voiceLimit),
                        reason: reason.trim(),
                      }),
                    }),
                  "Limits updated."
                )
              }
            >
              Save Limits
            </Button>

            <Button
              disabled={busy}
              variant="secondary"
              size="sm"
              onClick={() =>
                runAction(
                  () =>
                    adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/grants`, getToken, {
                      method: "POST",
                      body: JSON.stringify({
                        planKey: "pro",
                        expiresAt: Math.floor(Date.now() / 1000) + 7 * 86400,
                        reason: reason.trim(),
                      }),
                    }),
                  "Granted 7-day Creator access."
                )
              }
            >
              Grant 7d Creator
            </Button>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
                className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--fg)]"
              />
              <Button
                disabled={busy}
                variant="secondary"
                size="sm"
                onClick={() =>
                  runAction(
                    () =>
                      adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/quota-adjustments`, getToken, {
                        method: "POST",
                        body: JSON.stringify({
                          operation: "generation",
                          amount: Number(bonusAmount) || 20,
                          reason: reason.trim(),
                        }),
                      }),
                    `Added +${bonusAmount} generations today.`
                  )
                }
              >
                Add Gen Bonus
              </Button>
            </div>

            <Button
              disabled={busy}
              variant="outline"
              size="sm"
              onClick={() =>
                runAction(
                  () =>
                    adminFetch(`/api/admin/users/${encodeURIComponent(userId)}/revoke-extension-sessions`, getToken, {
                      method: "POST",
                      body: JSON.stringify({ reason: reason.trim() }),
                    }),
                  "Extension sessions revoked."
                )
              }
            >
              Revoke Extension Sessions
            </Button>

            <Button
              disabled={busy}
              variant="destructive"
              size="sm"
              onClick={() =>
                runAction(
                  () =>
                    adminFetch(
                      `/api/admin/users/${encodeURIComponent(userId)}/${
                        user.status === "suspended" ? "reactivate" : "suspend"
                      }`,
                      getToken,
                      {
                        method: "POST",
                        body: JSON.stringify({ reason: reason.trim() }),
                      }
                    ),
                  user.status === "suspended" ? "User reactivated." : "User suspended."
                )
              }
            >
              {user.status === "suspended" ? "Reactivate User" : "Suspend User"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {data.grants && data.grants.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Complimentary Grants History</CardTitle>
            <CardDescription>Recent plan grants and revocations for this user.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[var(--border)]">
              {data.grants.map((g) => {
                const isActive =
                  !g.revoked_at && (!g.expires_at || g.expires_at > Math.floor(Date.now() / 1000));
                return (
                  <div key={g.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-medium text-[var(--fg)]">
                        {g.plan_key === "pro" ? "Creator" : "Free"}
                      </span>
                      <span className="text-xs text-[var(--muted-foreground)] ml-2">{g.reason}</span>
                      <div className="text-xs text-[var(--faint)]">
                        {g.expires_at
                          ? `Expires ${new Date(g.expires_at * 1000).toLocaleString()}`
                          : "No expiry"}
                        {g.revoked_at ? ` · Revoked ${new Date(g.revoked_at * 1000).toLocaleString()}` : ""}
                      </div>
                    </div>
                    {isActive ? (
                      <Button
                        disabled={busy}
                        variant="outline"
                        size="sm"
                        className="border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10"
                        onClick={() =>
                          runAction(
                            () =>
                              adminFetch(
                                `/api/admin/users/${encodeURIComponent(userId)}/grants/${encodeURIComponent(g.id)}/revoke`,
                                getToken,
                                {
                                  method: "POST",
                                  body: JSON.stringify({
                                    reason: reason.trim() || "Owner revoked complimentary grant",
                                  }),
                                }
                              ),
                            "Grant revoked."
                          )
                        }
                      >
                        Revoke
                      </Button>
                    ) : (
                      <Badge variant="neutral" size="sm">
                        {g.revoked_at ? "Revoked" : "Expired"}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
