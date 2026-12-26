"use client";

import * as React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Chrome,
  Copy,
  RefreshCw,
} from "lucide-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { Skeleton } from "@/components/wensity/skeleton";

export type StudioTab = "overview" | "voice" | "dials" | "billing";

interface OverviewViewProps {
  firstName?: string | null;
  usageCount: number;
  dailyLimit: number;
  remaining: number;
  percentage: number;
  isLoadingUsage: boolean;
  publicPlanName: string;
  userPlan: string;
  accessSource: string;
  activeGrantExpiresAt: number | null;
  refineSummary: { used: number; limit: number } | null;
  voiceSummary: { used: number; limit: number } | null;
  isExtensionDetected: boolean;
  isExtensionSynced: boolean;
  sessionToken: string;
  onManualSync: () => void;
  voiceRuleLines: number;
  profileMarkdown: string;
  mode: string;
  tone: string;
  length: string;
  style: string;
  approachLabel: string;
  useMyVoice: boolean;
  contextAware: boolean;
  onNavigate: (tab: StudioTab) => void;
}

export function OverviewView({
  firstName,
  usageCount,
  dailyLimit,
  remaining,
  percentage,
  isLoadingUsage,
  publicPlanName,
  userPlan,
  accessSource,
  activeGrantExpiresAt,
  refineSummary,
  voiceSummary,
  isExtensionDetected,
  isExtensionSynced,
  sessionToken,
  onManualSync,
  voiceRuleLines,
  profileMarkdown,
  mode,
  tone,
  length,
  style,
  approachLabel,
  useMyVoice,
  contextAware,
  onNavigate,
}: OverviewViewProps) {
  const [copiedToken, setCopiedToken] = React.useState(false);

  async function copyToken() {
    if (!sessionToken) return;
    try {
      await navigator.clipboard.writeText(sessionToken);
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1600);
    } catch {
      // Ignore clipboard permission failures
    }
  }

  const displayTone =
    tone === "Friendly"
      ? "Casual"
      : tone === "Empathetic"
        ? "Warm"
        : tone === "Bold"
          ? "Direct"
          : tone;
  const displayLength = length === "Full" ? "Long" : length;

  const voicePreview = React.useMemo(() => {
    const lines = profileMarkdown
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("#"))
      .slice(0, 3);
    return lines.join("\n");
  }, [profileMarkdown]);

  return (
    <>
      <div className="studio-page-head">
        <div>
          <h1>{firstName ? `Welcome back, ${firstName}` : "Overview"}</h1>
          <p>
            Track today’s reply allowance, keep Chrome paired, and tune how
            OneReply drafts in your voice.
          </p>
        </div>
        <div className="studio-head-actions">
          <a
            href="https://x.com"
            target="_blank"
            rel="noopener noreferrer"
            className="st-btn secondary"
          >
            Open X <ArrowUpRight size={15} aria-hidden />
          </a>
          {userPlan !== "pro" ? (
            <button
              type="button"
              className="st-btn primary"
              onClick={() => onNavigate("billing")}
            >
              Upgrade to Creator <ArrowRight size={15} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      {/* Top row: Daily allowance + Extension pairing */}
      <div className="st-overview-top">
        <section className="st-panel" aria-labelledby="quota-heading">
          <div className="st-panel-head">
            <div>
              <h2 id="quota-heading">Today’s replies</h2>
              <p>Resets daily at midnight UTC across your side panel.</p>
            </div>
            <span className={userPlan === "pro" ? "st-pill sky" : "st-pill"}>
              {publicPlanName}
            </span>
          </div>

          {isLoadingUsage ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : (
            <>
              <div className="st-quota-hero">
                <div className="st-quota-big">
                  {remaining.toLocaleString()}
                  <span>of {dailyLimit.toLocaleString()} left today</span>
                </div>
                <span className="st-quota-pct">{percentage}% used</span>
              </div>

              <div className="studio-bar" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-label="Daily reply allowance used">
                <div
                  className={
                    percentage >= 85
                      ? "studio-bar-fill warn"
                      : "studio-bar-fill"
                  }
                  style={{ width: `${percentage}%` }}
                />
              </div>

              {accessSource === "complimentary_grant" ? (
                <div className="st-banner" style={{ marginTop: 14 }}>
                  <span>
                    Complimentary {publicPlanName} access is active
                    {activeGrantExpiresAt
                      ? ` until ${new Date(activeGrantExpiresAt * 1000).toLocaleDateString()}`
                      : ""}
                    .
                  </span>
                </div>
              ) : null}

              <div className="st-quota-foot">
                <span>
                  {usageCount.toLocaleString()} drafted today
                </span>
                {refineSummary || voiceSummary ? (
                  <div className="st-quota-sub">
                    {refineSummary ? (
                      <span>
                        Revisions{" "}
                        <b>
                          {refineSummary.used}/{refineSummary.limit}
                        </b>
                      </span>
                    ) : null}
                    {voiceSummary ? (
                      <span>
                        Voice scans{" "}
                        <b>
                          {voiceSummary.used}/{voiceSummary.limit}
                        </b>
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </section>

        <section className="st-panel st-snapshot-card" aria-labelledby="ext-heading">
          <div>
            <div className="st-panel-head">
              <div>
                <h2 id="ext-heading">Chrome side panel</h2>
                <p>Syncs your voice rules and defaults to X automatically.</p>
              </div>
              <span
                className={
                  isExtensionSynced
                    ? "st-pill good"
                    : isExtensionDetected
                      ? "st-pill sky"
                      : "st-pill"
                }
              >
                <span
                  className={
                    isExtensionSynced
                      ? "studio-dot good"
                      : isExtensionDetected
                        ? "studio-dot sky"
                        : "studio-dot"
                  }
                />
                {isExtensionSynced
                  ? "Paired"
                  : isExtensionDetected
                    ? "Detected"
                    : "Not connected"}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              className="st-btn primary sm"
              onClick={onManualSync}
            >
              <RefreshCw size={14} aria-hidden />
              Sync extension
            </button>
            {!isExtensionDetected ? (
              <a
                href={CHROME_WEB_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="st-btn secondary sm"
              >
                <Chrome size={14} aria-hidden />
                Install extension
              </a>
            ) : null}
            {sessionToken ? (
              <button
                type="button"
                className="st-btn ghost sm"
                onClick={copyToken}
              >
                {copiedToken ? (
                  <Check size={14} aria-hidden />
                ) : (
                  <Copy size={14} aria-hidden />
                )}
                {copiedToken ? "Copied token" : "Copy token"}
              </button>
            ) : null}
          </div>
        </section>
      </div>

      {/* Bottom row: Voice Studio & Reply Defaults snapshots */}
      <div className="st-overview-grid">
        <section className="st-panel st-snapshot-card" aria-labelledby="snap-voice">
          <div>
            <div className="st-panel-head">
              <div>
                <h2 id="snap-voice">Voice Studio</h2>
                <p>
                  {voiceRuleLines > 0
                    ? "Active writing rules shaping your drafts."
                    : "No voice rules saved yet. Scan your X posts or add notes."}
                </p>
              </div>
              <span className={voiceRuleLines > 0 ? "st-pill good" : "st-pill"}>
                {voiceRuleLines > 0 ? `${voiceRuleLines} lines` : "Empty"}
              </span>
            </div>
            {voicePreview ? (
              <div className="st-preview-snippet">{voicePreview}</div>
            ) : null}
          </div>

          <div>
            <button
              type="button"
              className="st-btn secondary sm"
              onClick={() => onNavigate("voice")}
            >
              {voiceRuleLines > 0 ? "Edit voice rules" : "Set up Voice Studio"}
              <ArrowRight size={14} aria-hidden />
            </button>
          </div>
        </section>

        <section className="st-panel st-snapshot-card" aria-labelledby="snap-defaults">
          <div>
            <div className="st-panel-head">
              <div>
                <h2 id="snap-defaults">Reply defaults</h2>
                <p>Loaded automatically whenever you open the side panel.</p>
              </div>
              <span className={useMyVoice ? "st-pill sky" : "st-pill"}>
                {useMyVoice ? "Voice on" : "Voice off"}
              </span>
            </div>

            <div className="st-kv-list">
              <div className="st-kv">
                <small>Mode</small>
                <strong>
                  {mode === "auto" ? "Auto (match each post)" : "Custom"}
                </strong>
              </div>
              <div className="st-kv">
                <small>Thread context</small>
                <strong>{contextAware ? "Included" : "Post only"}</strong>
              </div>
              {mode === "manual" ? (
                <>
                  <div className="st-kv">
                    <small>Tone &amp; length</small>
                    <strong>
                      {displayTone}, {displayLength}
                    </strong>
                  </div>
                  <div className="st-kv">
                    <small>Style &amp; approach</small>
                    <strong>
                      {style}, {approachLabel}
                    </strong>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          <div>
            <button
              type="button"
              className="st-btn secondary sm"
              onClick={() => onNavigate("dials")}
            >
              Adjust defaults <ArrowRight size={14} aria-hidden />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
