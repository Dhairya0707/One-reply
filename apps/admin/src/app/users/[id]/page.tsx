"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  Sliders,
  PlusCircle,
  Ban,
  CheckCircle2,
  KeyRound,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { BeveledIconTile, CraftFrame, CraftSelect, StatusPill, TactileButton } from "@/components/craft";
import { useToast } from "@/components/ToastProvider";
import {
  addQuotaAdjustment,
  getUserDetail,
  grantUserAccess,
  reactivateUser,
  revokeExtensionSessions,
  revokeUserGrant,
  suspendUser,
  updateUserLimits,
  UserDetailResponse,
} from "@/lib/api";
import { formatDateTime, formatRemaining, formatRelativeTime } from "@/lib/format";

type GrantMode = "preset" | "custom_days" | "exact_date";

const GRANT_PRESETS: Array<{ label: string; days: number | null }> = [
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
  { label: "1 month (30d)", days: 30 },
  { label: "3 months (90d)", days: 90 },
  { label: "1 year (365d)", days: 365 },
  { label: "Lifetime", days: null },
];

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = decodeURIComponent(params.id);
  const toast = useToast();

  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [nowSec, setNowSec] = useState<number>(0);

  const [grantMode, setGrantMode] = useState<GrantMode>("preset");
  const [presetDays, setPresetDays] = useState<number | null>(30);
  const [customDays, setCustomDays] = useState("30");
  const [exactDate, setExactDate] = useState("");
  const [grantReason, setGrantReason] = useState("Owner complimentary grant");

  const [genLimit, setGenLimit] = useState("");
  const [refineLimit, setRefineLimit] = useState("");
  const [voiceLimit, setVoiceLimit] = useState("");
  const [limitExpiryDays, setLimitExpiryDays] = useState("");
  const [limitReason, setLimitReason] = useState("Owner limit update");

  const [adjOp, setAdjOp] = useState<"generation" | "refine" | "voice_analysis">("generation");
  const [adjAmount, setAdjAmount] = useState("50");
  const [adjReason, setAdjReason] = useState("Owner daily bonus");

  const [accountReason, setAccountReason] = useState("");

  useEffect(() => {
    setNowSec(Math.floor(Date.now() / 1000));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getUserDetail(userId);
      setData(res);
      setNowSec(Math.floor(Date.now() / 1000));
      const genOv = res.entitlements?.limits?.generation?.overrideLimit;
      const refOv = res.entitlements?.limits?.refine?.overrideLimit;
      const voiceOv = res.entitlements?.limits?.voice_analysis?.overrideLimit;
      setGenLimit(genOv !== null && genOv !== undefined ? String(genOv) : "");
      setRefineLimit(refOv !== null && refOv !== undefined ? String(refOv) : "");
      setVoiceLimit(voiceOv !== null && voiceOv !== undefined ? String(voiceOv) : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load user");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const computeGrantExpiresAt = (): number | null | "invalid" => {
    const currentSec = Math.floor(Date.now() / 1000);
    if (grantMode === "preset") {
      return presetDays === null ? null : currentSec + presetDays * 86400;
    }
    if (grantMode === "custom_days") {
      const days = Number.parseInt(customDays, 10);
      if (!Number.isFinite(days) || days < 1 || days > 3650) return "invalid";
      return currentSec + days * 86400;
    }
    if (!exactDate) return "invalid";
    const ms = new Date(exactDate).getTime();
    if (!Number.isFinite(ms) || ms <= Date.now()) return "invalid";
    return Math.floor(ms / 1000);
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    const expiresAt = computeGrantExpiresAt();
    if (expiresAt === "invalid") {
      toast.error("Please enter a valid future duration or expiry date");
      return;
    }
    setBusy("grant");
    try {
      await grantUserAccess(userId, {
        planKey: "pro",
        expiresAt,
        reason: grantReason.trim() || "Owner complimentary grant",
      });
      toast.success(
        expiresAt === null
          ? "Granted lifetime Creator access"
          : `Granted Creator access until ${formatDateTime(expiresAt)}`
      );
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to grant access");
    } finally {
      setBusy(null);
    }
  };

  const handleRevokeGrant = async (grantId: string) => {
    setBusy(`revoke:${grantId}`);
    try {
      await revokeUserGrant(userId, grantId, "Owner revoked grant");
      toast.success("Grant revoked");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke grant");
    } finally {
      setBusy(null);
    }
  };

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    const parseNullableInt = (val: string) => {
      const t = val.trim();
      if (!t) return null;
      const n = Number.parseInt(t, 10);
      return Number.isFinite(n) && n >= 0 ? n : NaN;
    };
    const g = parseNullableInt(genLimit);
    const r = parseNullableInt(refineLimit);
    const v = parseNullableInt(voiceLimit);
    if (Number.isNaN(g) || Number.isNaN(r) || Number.isNaN(v)) {
      toast.error("Limits must be non-negative integers or blank for plan default");
      return;
    }
    let expiresAt: number | null = null;
    if (limitExpiryDays.trim()) {
      const d = Number.parseInt(limitExpiryDays.trim(), 10);
      if (!Number.isFinite(d) || d < 1) {
        toast.error("Override duration days must be >= 1");
        return;
      }
      expiresAt = Math.floor(Date.now() / 1000) + d * 86400;
    }

    setBusy("limits");
    try {
      await updateUserLimits(userId, {
        generationDailyLimit: g,
        refineDailyLimit: r,
        voiceAnalysisDailyLimit: v,
        expiresAt,
        reason: limitReason.trim() || "Owner limit update",
      });
      toast.success("User limits updated");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update limits");
    } finally {
      setBusy(null);
    }
  };

  const handleClearLimits = async () => {
    setBusy("clear-limits");
    try {
      await updateUserLimits(userId, {
        generationDailyLimit: null,
        refineDailyLimit: null,
        voiceAnalysisDailyLimit: null,
        expiresAt: null,
        reason: "Cleared custom limit overrides",
      });
      toast.success("Reset user limits to plan defaults");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to clear limits");
    } finally {
      setBusy(null);
    }
  };

  const handleAddQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseInt(adjAmount, 10);
    if (!Number.isFinite(amount) || amount < 1) {
      toast.error("Amount must be at least 1");
      return;
    }
    setBusy("quota");
    try {
      await addQuotaAdjustment(userId, {
        operation: adjOp,
        amount,
        reason: adjReason.trim() || "Owner daily bonus",
      });
      toast.success(`Added +${amount} ${adjOp} quota for today`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add quota");
    } finally {
      setBusy(null);
    }
  };

  const handleSuspendToggle = async () => {
    if (!data) return;
    const isSuspended = data.user.status === "suspended";
    setBusy("status");
    try {
      if (isSuspended) {
        await reactivateUser(userId, accountReason.trim() || "Owner reactivated account");
        toast.success("User reactivated");
      } else {
        await suspendUser(userId, accountReason.trim() || "Owner suspended account");
        toast.success("User suspended");
      }
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update user status");
    } finally {
      setBusy(null);
    }
  };

  const handleRevokeSessions = async () => {
    setBusy("sessions");
    try {
      await revokeExtensionSessions(
        userId,
        accountReason.trim() || "Owner revoked extension sessions"
      );
      toast.success("All extension sessions revoked");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke sessions");
    } finally {
      setBusy(null);
    }
  };

  const ent = data?.entitlements;

  return (
    <AdminShell
      title={data?.user.email || "User Inspector"}
      subtitle={userId}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg-soft)] hover:border-[var(--border-2)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            All Users
          </Link>
          <TactileButton variant="secondary" onClick={load} disabled={loading} className="px-2.5">
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
          </TactileButton>
        </div>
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
          {loading ? "Loading user profile..." : "User not found."}
        </CraftFrame>
      ) : (
        <div className="space-y-6">
          {/* Profile Summary Header */}
          <CraftFrame innerClassName="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-lg font-semibold tracking-[-0.02em] text-[var(--fg)]">
                  {data.user.email || "No email"}
                </span>
                <StatusPill tone={ent?.effectivePlan === "pro" ? "good" : "neutral"}>
                  Effective: {ent?.publicPlanName || data.user.plan} ({ent?.accessSource})
                </StatusPill>
                <StatusPill tone={data.user.status === "active" ? "good" : "danger"}>
                  {data.user.status}
                </StatusPill>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-[var(--fg-muted)]">
                <span>
                  ID: <code className="font-mono text-[var(--fg-soft)]">{data.user.id}</code>
                </span>
                <span>Last seen: {formatRelativeTime(data.user.last_seen_at)}</span>
                <span>Created: {formatDateTime(data.user.created_at)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={accountReason}
                onChange={(e) => setAccountReason(e.target.value)}
                placeholder="Reason for status/session action..."
                className="w-56 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-xs text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
              />
              <TactileButton
                variant="secondary"
                onClick={handleRevokeSessions}
                disabled={busy !== null}
              >
                <KeyRound className="h-3.5 w-3.5 text-[var(--warn)]" strokeWidth={1.75} />
                Revoke Ext Sessions
              </TactileButton>
              <TactileButton
                variant={data.user.status === "suspended" ? "good" : "danger"}
                onClick={handleSuspendToggle}
                disabled={busy !== null}
              >
                {data.user.status === "suspended" ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Reactivate
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Suspend
                  </>
                )}
              </TactileButton>
            </div>
          </CraftFrame>

          {/* Live Quotas */}
          {ent && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(["generation", "refine", "voice_analysis"] as const).map((op) => {
                const quota = ent.limits[op];
                const used = quota?.used ?? 0;
                const limit = quota?.effectiveLimit ?? 0;
                const remaining = quota?.remaining ?? 0;
                const bonus = quota?.bonus ?? 0;
                const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
                return (
                  <CraftFrame key={op} interactive innerClassName="p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                        {op.replace("_", " ")}
                      </span>
                      <span className="font-medium tabular-nums text-[var(--fg-soft)]">
                        {remaining} left
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                      <span className="text-2xl font-semibold tracking-[-0.025em] text-[var(--fg)]">
                        {used}
                      </span>
                      <span className="text-xs text-[var(--fg-muted)]">
                        / {limit} daily {bonus > 0 ? `(incl. +${bonus} bonus)` : ""}
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--pill-bg-hover)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300 ease-[var(--ease)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </CraftFrame>
                );
              })}
            </div>
          )}

          {/* Controls Grid */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            {/* Flexible Grant Card */}
            <CraftFrame innerClassName="p-5">
              <form onSubmit={handleGrant} className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <BeveledIconTile size="sm" tone="good">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </BeveledIconTile>
                  <div>
                    <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                      Grant Creator (Pro) Access
                    </h2>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Choose any preset duration, custom days, or exact expiry date.
                    </p>
                  </div>
                </div>

                {data.activePaidSubscription || data.user.plan === "pro" ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                    This user already has an active paid Creator plan
                    {data.activePaidSubscription
                      ? ` (${data.activePaidSubscription.status}${
                          data.activePaidSubscription.current_period_end
                            ? `, period ends ${formatDateTime(data.activePaidSubscription.current_period_end)}`
                            : ""
                        })`
                      : ""}
                    . Complimentary grants are blocked until the paid plan completes.
                  </div>
                ) : ent?.activeGrant ? (
                  <div className="rounded-xl border border-[var(--border-2)] bg-[var(--pill-bg)] px-3.5 py-2.5 text-xs text-[var(--fg-soft)]">
                    User already has an active complimentary grant. Revoke it below before issuing a new one.
                  </div>
                ) : null}

                {/* Recessed Segmented Control */}
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-1)] bg-[var(--seg-bg)] p-1 text-xs">
                  {(
                    [
                      { id: "preset", label: "Presets" },
                      { id: "custom_days", label: "Custom Days" },
                      { id: "exact_date", label: "Exact Date" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGrantMode(m.id)}
                      className={`rounded-lg py-1.5 font-medium transition-all duration-150 ${
                        grantMode === m.id
                          ? "border border-[var(--seg-active-border)] bg-[var(--seg-active-bg)] text-[var(--fg)] shadow-[inset_0_1px_0_var(--hairline-soft)]"
                          : "border border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {grantMode === "preset" && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {GRANT_PRESETS.map((p) => {
                      const selected = presetDays === p.days;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setPresetDays(p.days)}
                          className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                            selected
                              ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent)] shadow-[inset_0_1px_0_var(--hairline-soft)]"
                              : "border-[var(--border-1)] bg-[var(--pill-bg)] text-[var(--fg-soft)] hover:border-[var(--border-2)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {grantMode === "custom_days" && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--fg-soft)]">
                      Number of days
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        value={customDays}
                        onChange={(e) => setCustomDays(e.target.value)}
                        className="w-32 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                      <span className="text-xs text-[var(--fg-muted)]">
                        Expires:{" "}
                        {nowSec > 0 && Number.parseInt(customDays, 10) > 0
                          ? formatDateTime(nowSec + Number.parseInt(customDays, 10) * 86400)
                          : "—"}
                      </span>
                    </div>
                  </div>
                )}

                {grantMode === "exact_date" && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--fg-soft)]">
                      Expiry date &amp; time
                    </label>
                    <input
                      type="datetime-local"
                      value={exactDate}
                      onChange={(e) => setExactDate(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--fg-soft)]">
                    Reason
                  </label>
                  <input
                    type="text"
                    value={grantReason}
                    onChange={(e) => setGrantReason(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                </div>

                <TactileButton
                  type="submit"
                  disabled={
                    busy !== null ||
                    Boolean(data.activePaidSubscription) ||
                    data.user.plan === "pro" ||
                    Boolean(ent?.activeGrant)
                  }
                  className="w-full py-2.5"
                >
                  {busy === "grant"
                    ? "Granting..."
                    : data.activePaidSubscription || data.user.plan === "pro"
                      ? "Blocked: Paid Plan Active"
                      : ent?.activeGrant
                        ? "Revoke Active Grant First"
                        : "Grant Creator Access"}
                </TactileButton>
              </form>
            </CraftFrame>

            {/* Limit Overrides & Quota Bonus */}
            <div className="space-y-6">
              <CraftFrame innerClassName="p-5">
                <form onSubmit={handleSaveLimits} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <BeveledIconTile size="sm" tone="accent">
                        <Sliders className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </BeveledIconTile>
                      <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                        Daily Limit Overrides
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearLimits}
                      disabled={busy !== null}
                      className="text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      Reset to defaults
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                        Generation
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="Default"
                        value={genLimit}
                        onChange={(e) => setGenLimit(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                        Refine
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="Default"
                        value={refineLimit}
                        onChange={(e) => setRefineLimit(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                        Voice
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="Default"
                        value={voiceLimit}
                        onChange={(e) => setVoiceLimit(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                        Expires in days (blank = permanent)
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder="Permanent"
                        value={limitExpiryDays}
                        onChange={(e) => setLimitExpiryDays(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                        Reason
                      </label>
                      <input
                        type="text"
                        value={limitReason}
                        onChange={(e) => setLimitReason(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <TactileButton
                    type="submit"
                    variant="secondary"
                    disabled={busy !== null}
                    className="w-full py-2"
                  >
                    {busy === "limits" ? "Saving..." : "Save Limit Overrides"}
                  </TactileButton>
                </form>
              </CraftFrame>

              <CraftFrame innerClassName="p-5">
                <form onSubmit={handleAddQuota} className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <BeveledIconTile size="sm" tone="good">
                      <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </BeveledIconTile>
                    <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                      Add Today&apos;s Bonus Quota
                    </h2>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <CraftSelect
                      value={adjOp}
                      onChange={(e) => setAdjOp(e.target.value as typeof adjOp)}
                      className="text-sm"
                    >
                      <option value="generation">Generation</option>
                      <option value="refine">Refine</option>
                      <option value="voice_analysis">Voice Analysis</option>
                    </CraftSelect>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={adjAmount}
                      onChange={(e) => setAdjAmount(e.target.value)}
                      className="rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      placeholder="Reason..."
                      className="flex-1 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-2.5 py-1.5 text-sm text-[var(--fg)] focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                    <TactileButton type="submit" variant="good" disabled={busy !== null}>
                      {busy === "quota" ? "Adding..." : "Add Bonus"}
                    </TactileButton>
                  </div>
                </form>
              </CraftFrame>
            </div>
          </div>

          {/* Grants History */}
          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Access Grants History
            </h2>
            {data.grants.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                No grants have been issued to this user.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Plan</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Expires</th>
                      <th className="py-2 pr-4 font-medium">Reason</th>
                      <th className="py-2 pr-4 font-medium">Granted By</th>
                      <th className="py-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {data.grants.map((g) => {
                      const isRevoked = Boolean(g.revoked_at);
                      const isExpired =
                        !isRevoked &&
                        g.expires_at !== null &&
                        nowSec > 0 &&
                        g.expires_at <= nowSec;
                      const isActive = !isRevoked && !isExpired;
                      return (
                        <tr key={g.id}>
                          <td className="py-2.5 pr-4 font-semibold uppercase text-[var(--fg)]">
                            {g.plan_key}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusPill
                              tone={isActive ? "good" : isRevoked ? "danger" : "neutral"}
                            >
                              {isActive ? "Active" : isRevoked ? "Revoked" : "Expired"}
                            </StatusPill>
                          </td>
                          <td className="py-2.5 pr-4 text-[var(--fg-soft)]">
                            {g.expires_at === null ? (
                              "Lifetime"
                            ) : (
                              <>
                                {formatDateTime(g.expires_at)}{" "}
                                <span className="text-[var(--fg-muted)]">
                                  ({formatRemaining(g.expires_at)})
                                </span>
                              </>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-[var(--fg-muted)]">{g.reason || "—"}</td>
                          <td className="py-2.5 pr-4 font-mono text-[var(--fg-faint)]">
                            {g.created_by || "—"}
                          </td>
                          <td className="py-2.5 text-right">
                            {isActive && (
                              <TactileButton
                                variant="danger"
                                onClick={() => handleRevokeGrant(g.id)}
                                disabled={busy !== null}
                                className="px-2 py-1 text-[11px]"
                              >
                                <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                                Revoke
                              </TactileButton>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>

          {/* Recent Request Log */}
          <CraftFrame innerClassName="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
                Recent Requests Log (Last 50)
              </h2>
              <span className="text-[11px] text-[var(--fg-muted)]">
                {data.requestLog?.length ?? 0} entries
              </span>
            </div>
            {!data.requestLog || data.requestLog.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No individual request logs recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">When</th>
                      <th className="py-2 pr-4 font-medium">Action</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Model</th>
                      <th className="py-2 pr-4 font-medium text-right">Latency</th>
                      <th className="py-2 text-right font-medium">Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {data.requestLog.map((r) => (
                      <tr key={r.request_id}>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          <div className="text-[var(--fg-soft)]">{formatDateTime(r.created_at)}</div>
                          <div className="text-[10.5px] text-[var(--fg-muted)]">
                            {formatRelativeTime(r.created_at)}
                          </div>
                        </td>
                        <td className="py-2 pr-4 font-medium capitalize text-[var(--fg)]">
                          {r.operation.replace("_", " ")}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusPill
                            tone={
                              r.status === "succeeded"
                                ? "good"
                                : r.status === "failed" || r.status === "expired"
                                  ? "danger"
                                  : "warn"
                            }
                          >
                            {r.status}
                          </StatusPill>
                          {r.failure_category ? (
                            <span className="ml-1.5 text-[10.5px] text-[var(--danger)]">
                              {r.failure_category}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 pr-4 font-mono text-[11px] text-[var(--fg-muted)]">
                          {r.model || r.provider || "—"}
                        </td>
                        <td className="py-2 pr-4 text-right text-[var(--fg-soft)]">
                          {r.latency_ms != null ? `${r.latency_ms} ms` : "—"}
                        </td>
                        <td className="py-2 text-right text-[var(--fg-soft)]">
                          {r.total_tokens != null ? r.total_tokens.toLocaleString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CraftFrame>

          {/* Recent 14-day Usage */}
          <CraftFrame innerClassName="p-5">
            <h2 className="mb-3 text-sm font-semibold tracking-[-0.015em] text-[var(--fg)]">
              Recent Daily Usage (Last 14 Active Days)
            </h2>
            {data.recentUsage.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">No usage recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-[var(--border-1)] text-[var(--fg-muted)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">UTC Date</th>
                      <th className="py-2 pr-4 font-medium">Generations</th>
                      <th className="py-2 pr-4 font-medium">Refinements</th>
                      <th className="py-2 font-medium">Voice Analyses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-1)]">
                    {data.recentUsage.map((row) => (
                      <tr key={row.date_utc}>
                        <td className="py-2 pr-4 font-mono text-[var(--fg-soft)]">{row.date_utc}</td>
                        <td className="py-2 pr-4 text-[var(--fg)]">{row.generation_count}</td>
                        <td className="py-2 pr-4 text-[var(--fg)]">{row.refine_count}</td>
                        <td className="py-2 text-[var(--fg)]">{row.voice_analysis_count}</td>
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
