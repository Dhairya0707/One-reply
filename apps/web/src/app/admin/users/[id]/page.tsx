"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";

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
  requestLog?: Array<{
    request_id: string;
    operation: string;
    status: string;
    failure_category: string | null;
    created_at: number;
    settled_at: number | null;
    provider: string | null;
    model: string | null;
    latency_ms: number | null;
    total_tokens: number | null;
  }>;
  activePaidSubscription?: {
    subscription_id: string;
    status: string;
    current_period_end: string | null;
    cancel_at_next_billing_date: number;
  } | null;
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

  if (!data && !error) {
    return <p style={{ fontSize: 14, color: "var(--adm-muted)" }}>Loading user...</p>;
  }
  if (error && !data) {
    return (
      <div className="adm-banner danger" role="alert">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const { user, entitlements } = data;

  return (
    <>
      <div className="adm-page-head">
        <div>
          <Link
            href="/admin/users"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 12.5,
              fontWeight: 500,
              color: "var(--adm-slate)",
              textDecoration: "none",
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={14} />
            All users
          </Link>
          <h1>{user.email || user.id}</h1>
          <p className="mono" style={{ fontSize: 12, color: "var(--adm-muted)" }}>
            {user.id}
          </p>
        </div>

        <div className="adm-head-actions">
          <span className={entitlements.status === "active" ? "adm-pill good" : "adm-pill danger"}>
            {entitlements.status}
          </span>
          <span className={entitlements.effectivePlan === "pro" ? "adm-pill sky" : "adm-pill"}>
            {entitlements.publicPlanName} ({entitlements.accessSource})
          </span>
        </div>
      </div>

      {error ? (
        <div className="adm-banner danger" role="alert">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="adm-banner good" role="status">
          {message}
        </div>
      ) : null}

      {entitlements.activeGrant ? (
        <div className="adm-banner sky" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <strong>
              Active complimentary {entitlements.activeGrant.planKey === "pro" ? "Creator" : "Free"} grant
            </strong>
            <span style={{ color: "var(--adm-slate)", marginLeft: 8 }}>
              {entitlements.activeGrant.expiresAt
                ? `Expires ${new Date(entitlements.activeGrant.expiresAt * 1000).toLocaleDateString()}`
                : "No expiry"}
              {" · "}
              {entitlements.activeGrant.reason}
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            className="adm-btn danger sm"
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
            Revoke grant
          </button>
        </div>
      ) : null}

      <div className="adm-kpi-grid cols-3">
        {(
          [
            ["Generations today", entitlements.limits.generation],
            ["Refinements today", entitlements.limits.refine],
            ["Voice analyses today", entitlements.limits.voice_analysis],
          ] as const
        ).map(([label, q]) => (
          <div key={label} className="adm-kpi">
            <span className="adm-kpi-label">{label}</span>
            <span className="adm-kpi-value">
              {q.used} / {q.effectiveLimit}
            </span>
            <span className="adm-kpi-sub">
              Remaining: {q.remaining} {q.bonus > 0 ? `(includes +${q.bonus} bonus)` : ""}
            </span>
          </div>
        ))}
      </div>

      <div className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <h2>Access &amp; quota controls</h2>
            <p>
              Every change takes effect immediately on the next API request and writes an immutable
              audit log entry.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--adm-slate)", marginBottom: 8 }}>
              Quick actions (1-click, auto-logged)
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {[20, 50, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={busy}
                  className="adm-btn secondary sm"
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
                  +{amt} today
                </button>
              ))}
              <button
                type="button"
                disabled={busy}
                className="adm-btn secondary sm"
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
              </button>
              <button
                type="button"
                disabled={busy}
                className="adm-btn secondary sm"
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
              </button>
              <button
                type="button"
                disabled={busy}
                className="adm-btn ghost sm"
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
                Reset to plan default
              </button>
            </div>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
              Audit note (optional — auto-filled if left blank)
            </span>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note, e.g. Creator onboarding boost..."
              className="adm-input"
            />
          </label>

          <div className="adm-kpi-grid cols-3">
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                Gen limit (blank = inherit, 0 = off)
              </span>
              <input
                type="number"
                min={0}
                value={genLimit}
                onChange={(e) => setGenLimit(e.target.value)}
                placeholder="Inherit plan"
                className="adm-input"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                Refine limit (blank = inherit)
              </span>
              <input
                type="number"
                min={0}
                value={refLimit}
                onChange={(e) => setRefLimit(e.target.value)}
                placeholder="Inherit plan"
                className="adm-input"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                Voice limit (blank = inherit)
              </span>
              <input
                type="number"
                min={0}
                value={voiceLimit}
                onChange={(e) => setVoiceLimit(e.target.value)}
                placeholder="Inherit plan"
                className="adm-input"
              />
            </label>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 10,
              paddingTop: 14,
              borderTop: "1px solid var(--adm-rule)",
            }}
          >
            <button
              type="button"
              disabled={busy}
              className="adm-btn primary sm"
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
              Save limits
            </button>

            <button
              type="button"
              disabled={
                busy ||
                Boolean(data.activePaidSubscription) ||
                user.plan === "pro" ||
                Boolean(entitlements.activeGrant)
              }
              title={
                data.activePaidSubscription || user.plan === "pro"
                  ? "Blocked while paid Creator plan is active"
                  : entitlements.activeGrant
                    ? "Revoke active complimentary grant first"
                    : "Grant 7 days of complimentary Creator access"
              }
              className="adm-btn secondary sm"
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
              {data.activePaidSubscription || user.plan === "pro"
                ? "Paid plan active"
                : entitlements.activeGrant
                  ? "Grant already active"
                  : "Grant 7d Creator"}
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="number"
                min={1}
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
                className="adm-input sm"
                style={{ width: 68 }}
              />
              <button
                type="button"
                disabled={busy}
                className="adm-btn secondary sm"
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
                Add bonus
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              className="adm-btn secondary sm"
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
              Revoke sessions
            </button>

            <button
              type="button"
              disabled={busy}
              className={user.status === "suspended" ? "adm-btn secondary sm" : "adm-btn danger sm"}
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
              {user.status === "suspended" ? "Reactivate user" : "Suspend user"}
            </button>
          </div>
        </div>
      </div>

      <div className="adm-panel flush">
        <div className="adm-panel-head">
          <div>
            <h2>Recent requests log ({data.requestLog?.length ?? 0})</h2>
            <p>Latest 50 API requests with timestamp, action, status, model, latency, and tokens.</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Action</th>
                <th>Status</th>
                <th>Model</th>
                <th className="num">Latency</th>
                <th className="num">Tokens</th>
              </tr>
            </thead>
            <tbody>
              {!data.requestLog || data.requestLog.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted" style={{ textAlign: "center", padding: 28 }}>
                    No individual request logs recorded yet.
                  </td>
                </tr>
              ) : (
                data.requestLog.map((r) => (
                  <tr key={r.request_id}>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {new Date(r.created_at * 1000).toLocaleString()}
                    </td>
                    <td style={{ fontWeight: 600, textTransform: "capitalize" }}>
                      {r.operation.replace("_", " ")}
                    </td>
                    <td>
                      <span
                        className={
                          r.status === "succeeded"
                            ? "adm-pill good"
                            : r.status === "failed" || r.status === "expired"
                              ? "adm-pill danger"
                              : "adm-pill warn"
                        }
                      >
                        {r.status}
                      </span>
                      {r.failure_category ? (
                        <span style={{ marginLeft: 6, fontSize: 11.5, color: "var(--adm-danger)" }}>
                          {r.failure_category}
                        </span>
                      ) : null}
                    </td>
                    <td className="mono muted">{r.model || r.provider || "—"}</td>
                    <td className="num">{r.latency_ms != null ? `${r.latency_ms} ms` : "—"}</td>
                    <td className="num">{r.total_tokens != null ? r.total_tokens.toLocaleString() : "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data.grants && data.grants.length > 0 ? (
        <div className="adm-panel flush">
          <div className="adm-panel-head">
            <div>
              <h2>Complimentary grants history</h2>
              <p>Recent plan grants and revocations for this user.</p>
            </div>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Reason</th>
                  <th>Window</th>
                  <th className="num">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.grants.map((g) => {
                  const isActive =
                    !g.revoked_at && (!g.expires_at || g.expires_at > Math.floor(Date.now() / 1000));
                  return (
                    <tr key={g.id}>
                      <td style={{ fontWeight: 600 }}>
                        {g.plan_key === "pro" ? "Creator" : "Free"}
                      </td>
                      <td>{g.reason}</td>
                      <td className="muted">
                        {g.expires_at
                          ? `Expires ${new Date(g.expires_at * 1000).toLocaleString()}`
                          : "No expiry"}
                        {g.revoked_at ? ` · Revoked ${new Date(g.revoked_at * 1000).toLocaleString()}` : ""}
                      </td>
                      <td className="num">
                        {isActive ? (
                          <button
                            type="button"
                            disabled={busy}
                            className="adm-btn danger sm"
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
                          </button>
                        ) : (
                          <span className="adm-pill">
                            {g.revoked_at ? "Revoked" : "Expired"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}
