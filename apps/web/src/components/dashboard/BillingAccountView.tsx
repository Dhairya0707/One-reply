"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  CreditCard,
  Download,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface BillingAccountViewProps {
  billing: any;
  billingLoading: boolean;
  billingBusy: "checkout" | "portal" | null;
  billingError: string;
  checkoutReconciliationPending: boolean;
  publicPlanName: string;
  userPlan: string;
  accessSource?: string;
  activeGrantExpiresAt?: number | null;
  dailyLimit: number;
  onStartCheckout: () => void;
  onOpenPortal: () => void;
  onRefreshBilling: () => void;
  onOpenWaitlist: () => void;
  onExportData: () => void;
  onDeleteAccount: () => void;
}

export function BillingAccountView({
  billing,
  billingLoading,
  billingBusy,
  billingError,
  checkoutReconciliationPending,
  publicPlanName,
  userPlan,
  accessSource,
  activeGrantExpiresAt,
  dailyLimit,
  onStartCheckout,
  onOpenPortal,
  onRefreshBilling,
  onOpenWaitlist,
  onExportData,
  onDeleteAccount,
}: BillingAccountViewProps) {
  const effectivePlanName =
    billing?.entitlements?.publicPlanName || publicPlanName || userPlan;
  const effectiveLimit =
    billing?.entitlements?.limits?.generation?.effectiveLimit ?? dailyLimit;
  const effectiveSource =
    billing?.entitlements?.accessSource || accessSource || "legacy_plan";
  const grantExpiresAt =
    billing?.entitlements?.activeGrant?.expiresAt ??
    activeGrantExpiresAt ??
    null;
  const subStatus = billing?.subscription?.status
    ? String(billing.subscription.status)
    : null;
  const periodEndMs = billing?.subscription?.current_period_end
    ? Date.parse(String(billing.subscription.current_period_end))
    : NaN;
  const stillInPaidPeriod =
    Number.isFinite(periodEndMs) && periodEndMs > Date.now();
  const hasActiveSubscription = Boolean(
    billing?.subscription &&
      (["active", "past_due", "on_hold", "paused"].includes(subStatus || "") ||
        (subStatus === "cancelled" && stillInPaidPeriod)),
  );
  const canOpenPortal = Boolean(
    billing?.subscription && subStatus !== "failed",
  );
  const isComplimentaryGrant =
    effectiveSource === "complimentary_grant" && !hasActiveSubscription;
  const isLifetimeGrant = isComplimentaryGrant && grantExpiresAt === null;
  const isPro =
    billing?.entitlements?.effectivePlan === "pro" ||
    userPlan === "pro" ||
    hasActiveSubscription;
  const isPastDue = subStatus === "past_due" || subStatus === "on_hold";
  const cancelsAtPeriodEnd = Boolean(
    billing?.subscription?.cancel_at_next_billing_date &&
      subStatus === "active",
  );

  return (
    <>
      <div className="studio-page-head">
        <div>
          <h1>Billing &amp; account</h1>
          <p>
            Manage your OneReply plan, subscription portal, and saved cloud data.
          </p>
        </div>
        <div className="studio-head-actions">
          <button
            type="button"
            className="st-btn secondary sm"
            disabled={billingLoading || billingBusy !== null}
            onClick={onRefreshBilling}
          >
            <RefreshCw size={14} aria-hidden />
            {billingLoading ? "Refreshing…" : "Refresh status"}
          </button>
        </div>
      </div>

      {billingError ? (
        <div className="st-banner danger" role="alert">
          <AlertCircle size={16} aria-hidden style={{ marginTop: 2, flex: "none" }} />
          <span>{billingError}</span>
        </div>
      ) : null}

      <div className="st-billing-grid">
        {/* Current plan panel */}
        <section
          className={isPro ? "st-panel sky" : "st-panel"}
          aria-labelledby="plan-heading"
        >
          <div className="st-panel-head">
            <div>
              <h2 id="plan-heading">Current plan</h2>
              <p>
                {billing?.subscription
                  ? cancelsAtPeriodEnd
                    ? "Active now · scheduled to cancel at period end."
                    : subStatus === "cancelled" && stillInPaidPeriod
                      ? "Cancelled · Creator access continues until the end of your paid period."
                      : subStatus === "failed"
                        ? "Last checkout payment failed. No active subscription is billed."
                        : `Subscription status: ${String(subStatus).replaceAll("_", " ")}.`
                  : isComplimentaryGrant
                    ? grantExpiresAt
                      ? `Complimentary Creator access active through ${new Date(grantExpiresAt * 1000).toLocaleDateString()}.`
                      : "Lifetime complimentary Creator access."
                    : "No paid subscription is linked to this account."}
              </p>
            </div>
            <span className={isPro ? "st-pill sky" : "st-pill"}>
              {isComplimentaryGrant ? `${effectivePlanName} · Complimentary` : effectivePlanName}
            </span>
          </div>

          {isPastDue ? (
            <div className="st-banner danger" role="alert" style={{ marginTop: 8 }}>
              <AlertCircle size={15} aria-hidden style={{ marginTop: 2, flex: "none" }} />
              <span>
                {subStatus === "on_hold"
                  ? "Subscription is on hold due to a payment issue. Update your payment method in Manage subscription to restore Creator access."
                  : "Payment past due. Update your payment method in Manage subscription to keep Creator access."}
              </span>
            </div>
          ) : null}

          <div className="st-price-line">
            <strong>{effectiveLimit.toLocaleString()}</strong>
            <span>replies per day (resets midnight UTC)</span>
          </div>

          {billing?.subscription?.current_period_end ? (
            <p
              style={{
                margin: "6px 0 0",
                fontSize: 13,
                color: "var(--studio-slate)",
              }}
            >
              {cancelsAtPeriodEnd ? "Creator access continues until " : "Current billing period ends "}
              {new Date(
                billing.subscription.current_period_end,
              ).toLocaleDateString()}
              .
            </p>
          ) : null}

          <ul className="st-check-list">
            <li>
              <Check size={16} strokeWidth={2.3} aria-hidden />
              <span>Chrome side panel &amp; inline reply tools</span>
            </li>
            <li>
              <Check size={16} strokeWidth={2.3} aria-hidden />
              <span>Personal Voice Studio profile</span>
            </li>
            <li>
              <Check size={16} strokeWidth={2.3} aria-hidden />
              <span>Generous daily revisions &amp; voice scans included</span>
            </li>
          </ul>

          {canOpenPortal ? (
            <button
              type="button"
              className="st-btn primary"
              disabled={billingBusy !== null || billingLoading}
              onClick={onOpenPortal}
            >
              <CreditCard size={15} aria-hidden />
              {billingBusy === "portal"
                ? "Opening portal…"
                : "Manage subscription"}
            </button>
          ) : null}
        </section>

        {/* Creator upgrade panel (shown whenever no active paid subscription, including users with complimentary grants) */}
        {!hasActiveSubscription ? (
          <section className="st-panel sky" aria-labelledby="upgrade-heading">
            <div className="st-panel-head">
              <div>
                <h2 id="upgrade-heading">Creator</h2>
                <p>
                  {isComplimentaryGrant && grantExpiresAt
                    ? `Keep Creator without interruption after ${new Date(grantExpiresAt * 1000).toLocaleDateString()}. Starting a paid plan replaces your complimentary grant.`
                    : isLifetimeGrant
                      ? "You currently have lifetime complimentary Creator access. You can still subscribe anytime to move onto a paid plan."
                      : "For keeping up with a busy X feed every day."}
                </p>
              </div>
              <span className="st-pill sky">25× Free</span>
            </div>

            <div className="st-price-line">
              <strong>$4.99</strong>
              <span>/ month</span>
            </div>

            <ul className="st-check-list">
              <li>
                <Check size={16} strokeWidth={2.3} aria-hidden />
                <span>
                  <strong>500</strong> replies per day
                </span>
              </li>
              <li>
                <Check size={16} strokeWidth={2.3} aria-hidden />
                <span>
                  <strong>Image &amp; screenshot context</strong> (video soon)
                </span>
              </li>
              <li>
                <Check size={16} strokeWidth={2.3} aria-hidden />
                <span>Full Voice Studio &amp; high-volume refinements</span>
              </li>
              <li>
                <Check size={16} strokeWidth={2.3} aria-hidden />
                <span>Priority support &amp; early feature access</span>
              </li>
            </ul>

            {billing?.checkoutEnabled ? (
              <button
                type="button"
                className="st-btn primary"
                disabled={
                  billingBusy !== null ||
                  billingLoading ||
                  checkoutReconciliationPending
                }
                onClick={onStartCheckout}
              >
                <CreditCard size={15} aria-hidden />
                {billingBusy === "checkout"
                  ? "Opening checkout…"
                  : checkoutReconciliationPending
                    ? "Payment syncing…"
                    : "Upgrade to Creator"}
              </button>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="st-banner">
                  <span>
                    Paid checkout is paused during beta. Request a 1-month free
                    Creator trial for your account.
                  </span>
                </div>
                <div>
                  <button
                    type="button"
                    className="st-btn primary"
                    onClick={onOpenWaitlist}
                  >
                    Request Creator trial
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : null}
      </div>

      {/* Saved data & account actions */}
      <section className="st-panel" aria-labelledby="data-heading">
        <div className="st-panel-head">
          <div>
            <h2 id="data-heading">Your saved data</h2>
            <p>
              Export a JSON copy of your OneReply cloud records or permanently
              delete your account.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button
            type="button"
            className="st-btn secondary"
            onClick={onExportData}
          >
            <Download size={15} aria-hidden />
            Export saved data
          </button>
          <button
            type="button"
            className="st-btn danger"
            onClick={onDeleteAccount}
          >
            <Trash2 size={15} aria-hidden />
            Delete account
          </button>
        </div>

        <p
          style={{
            margin: "14px 0 0",
            fontSize: 12.5,
            lineHeight: 1.55,
            color: "var(--studio-muted)",
            maxWidth: "70ch",
          }}
        >
          Exports include OneReply cloud records (voice profile, preferences,
          and usage history), not browser-local extension cache. If the Chrome
          extension is disconnected when deleting your account, clear its local
          storage from Chrome separately.
        </p>
      </section>
    </>
  );
}
