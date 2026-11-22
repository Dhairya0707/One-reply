"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useUser, useAuth, UserButton, SignInButton, SignedIn, SignedOut } from "@clerk/nextjs";
import {
  Sliders,
  Sparkles,
  Zap,
  Save,
  CheckCircle,
  ArrowLeft,
  RefreshCw,
  Copy,
  Check,
  ShieldCheck,
  Chrome,
  User as UserIcon,
  MessageSquare,
  Flame,
  Layers,
  Radio,
  Clock,
  Compass,
} from "lucide-react";
import { VoiceAuroraWave } from "@/components/wensity/voice-aurora-wave";
import { CopyButton } from "@/components/wensity/copy-button";
import { TextShimmer } from "@/components/wensity/text-shimmer";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8787";

export default function DashboardPage() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { getToken, isSignedIn } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "voice" | "preferences">("overview");

  // Dials & Preferences state
  const [tone, setTone] = useState("Casual");
  const [style, setStyle] = useState("Plain");
  const [length, setLength] = useState("Short");
  const [approach, setApproach] = useState<"auto" | "value_first" | "contrarian" | "question">("auto");
  const [allowEmoji, setAllowEmoji] = useState(true);
  const [algoMode, setAlgoMode] = useState(false);
  const [humanTone, setHumanTone] = useState(true);
  const [contextAware, setContextAware] = useState(true);
  const [softPitch, setSoftPitch] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Voice Studio state
  const [profileMarkdown, setProfileMarkdown] = useState("");
  const [customGuidance, setCustomGuidance] = useState("");
  const [voiceSaveStatus, setVoiceSaveStatus] = useState<string>("");
  const [prefsSaveStatus, setPrefsSaveStatus] = useState<string>("");

  // Usage info from backend
  const [usageCount, setUsageCount] = useState<number>(0);
  const [dailyLimit, setDailyLimit] = useState<number>(20);
  const [userPlan, setUserPlan] = useState<string>("free");
  const [isLoadingUsage, setIsLoadingUsage] = useState<boolean>(true);

  // Extension sync state
  const [sessionToken, setSessionToken] = useState<string>("");
  const [isExtensionDetected, setIsExtensionDetected] = useState<boolean>(false);
  const [isExtensionSynced, setIsExtensionSynced] = useState<boolean>(false);
  const [syncStatusText, setSyncStatusText] = useState<string>("");

  // Web-to-Extension postMessage listener & auto-sync
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (
        event.data?.type === "ONEREPLY_EXTENSION_READY" ||
        event.data?.type === "TRIGGER_ONEREPLY_SYNC"
      ) {
        setIsExtensionDetected(true);
        if (sessionToken) {
          window.postMessage({ type: "ONEREPLY_AUTH_SYNC", token: sessionToken }, "*");
        }
      }
      if (event.data?.type === "ONEREPLY_AUTH_SYNC_ACK" && event.data?.success) {
        setIsExtensionSynced(true);
        setSyncStatusText("Extension successfully paired and synchronized.");
        setTimeout(() => setSyncStatusText(""), 4000);
      }
    }

    window.addEventListener("message", handleMessage);
    window.postMessage({ type: "CHECK_ONEREPLY_EXTENSION" }, "*");

    return () => window.removeEventListener("message", handleMessage);
  }, [sessionToken]);

  // Load data on mount / auth change
  useEffect(() => {
    async function fetchInitialData() {
      setIsLoadingUsage(true);
      try {
        const token = await getToken().catch(() => null);
        let effectiveToken = token || "";

        if (token) {
          try {
            const extRes = await fetch(`${API_BASE}/api/auth/extension-token`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            });
            if (extRes.ok) {
              const extData = await extRes.json();
              if (extData.token) {
                effectiveToken = extData.token;
              }
            }
          } catch (extErr) {
            console.warn("Could not retrieve long-lived extension token:", extErr);
          }

          setSessionToken(effectiveToken);
          window.postMessage({ type: "ONEREPLY_AUTH_SYNC", token: effectiveToken }, "*");
        }

        const authHeaders: Record<string, string> = {
          "Content-Type": "application/json",
          ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
        };

        // 1. Fetch usage & plan
        const usageRes = await fetch(`${API_BASE}/api/usage`, { headers: authHeaders });
        if (usageRes.ok) {
          const usageData = await usageRes.json();
          setUsageCount(usageData.generationCount || 0);
          setDailyLimit(usageData.limit || 20);
          setUserPlan(usageData.plan || "free");
        }

        // 2. Fetch preferences
        const prefsRes = await fetch(`${API_BASE}/api/preferences`, { headers: authHeaders });
        if (prefsRes.ok) {
          const prefs = await prefsRes.json();
          if (prefs.tone) setTone(prefs.tone);
          if (prefs.style) setStyle(prefs.style);
          if (prefs.length) setLength(prefs.length);
          if (prefs.tactic) setApproach(prefs.tactic);
          if (typeof prefs.allowEmoji === "boolean") setAllowEmoji(prefs.allowEmoji);
          if (typeof prefs.algoMode === "boolean") setAlgoMode(prefs.algoMode);
          if (typeof prefs.humanTone === "boolean") setHumanTone(prefs.humanTone);
          if (typeof prefs.contextAware === "boolean") setContextAware(prefs.contextAware);
        }

        // 3. Fetch voice profile
        const voiceRes = await fetch(`${API_BASE}/api/voice`, { headers: authHeaders });
        if (voiceRes.ok) {
          const voiceData = await voiceRes.json();
          if (voiceData.profileMarkdown) setProfileMarkdown(voiceData.profileMarkdown);
          if (voiceData.customGuidance) setCustomGuidance(voiceData.customGuidance);
        }
      } catch (err) {
        console.warn("Failed to fetch dashboard data from backend:", err);
      } finally {
        setIsLoadingUsage(false);
      }
    }

    fetchInitialData();
  }, [getToken, isSignedIn]);

  const handleSavePreferences = async () => {
    setPrefsSaveStatus("Saving...");
    try {
      const token = await getToken().catch(() => null);
      const res = await fetch(`${API_BASE}/api/preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tone,
          style,
          length,
          allowEmoji,
          algoMode,
          humanTone,
          contextAware,
          tactic: approach,
          pitch: softPitch ? "soft" : "off",
          spin: "steady",
        }),
      });

      if (!res.ok) throw new Error("Failed to save dials");
      setPrefsSaveStatus("Dials synchronized to database.");
    } catch (err: any) {
      setPrefsSaveStatus(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setPrefsSaveStatus(""), 3000);
    }
  };

  const handleSaveVoice = async () => {
    setVoiceSaveStatus("Saving...");
    try {
      const token = await getToken().catch(() => null);
      const res = await fetch(`${API_BASE}/api/voice`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          profileMarkdown,
          customGuidance,
        }),
      });

      if (!res.ok) throw new Error("Failed to save voice profile");
      setVoiceSaveStatus("Voice profile saved successfully.");
    } catch (err: any) {
      setVoiceSaveStatus(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setVoiceSaveStatus(""), 3000);
    }
  };

  const remaining = Math.max(0, dailyLimit - usageCount);
  const percentage = Math.min(100, Math.round((usageCount / (dailyLimit || 20)) * 100));

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg)] text-[var(--fg)] selection:bg-indigo-500/20 selection:text-indigo-300">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[var(--bg)]/85 border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs text-[var(--muted)] hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
            <span className="text-[var(--faint)]">/</span>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm text-[var(--fg)]">
                Control Plane
              </span>
              <span className="badge-good px-2 py-0.5 text-[9.5px] font-mono uppercase">
                {userPlan} Plan
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <SignedIn>
              <div className="pill px-3 py-1 rounded-[8px] text-xs text-[var(--muted-strong)] flex items-center gap-2 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{user?.primaryEmailAddress?.emailAddress || user?.username || "Authenticated"}</span>
              </div>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    userButtonAvatarBox: "w-7 h-7 rounded-[8px] border border-[var(--border)]",
                  },
                }}
              />
            </SignedIn>
            <SignedOut>
              <div className="pill px-3 py-1 rounded-[8px] text-xs text-[var(--faint)] flex items-center gap-2">
                <UserIcon className="w-3.5 h-3.5" />
                <span>Guest Mode</span>
              </div>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="btn-primary interactive-btn h-8 px-3 rounded-[8px] text-xs font-semibold cursor-pointer"
                >
                  Sign in
                </button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full flex-1">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          {/* Left Column: Navigation Tabs & Profile Badge */}
          <div className="md:col-span-1 flex flex-col gap-4">
            {/* Identity Card */}
            <div className="craft-frame frame-card">
              <div className="craft-inner p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[9px] bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center font-bold text-white text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] shrink-0">
                    {user?.firstName?.charAt(0) || "1R"}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[var(--fg)] truncate">
                      {user?.fullName || "X Creator"}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--faint)] truncate">
                      Active Account
                    </div>
                  </div>
                </div>

                <div className="pt-2 hairline-t flex items-center justify-between text-xs">
                  <span className="text-[var(--muted)]">Status</span>
                  <span className="badge-good px-2 py-0.5 text-[9.5px] font-mono">
                    <span className="w-1 h-1 rounded-full bg-[var(--good)]" />
                    Synced
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="craft-frame frame-card">
              <div className="craft-inner p-1.5 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("overview")}
                  data-active={activeTab === "overview"}
                  className="seg-btn interactive-btn px-3 py-2 text-xs text-left flex items-center gap-2.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Account & Quota</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("voice")}
                  data-active={activeTab === "voice"}
                  className="seg-btn interactive-btn px-3 py-2 text-xs text-left flex items-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Voice Studio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("preferences")}
                  data-active={activeTab === "preferences"}
                  className="seg-btn interactive-btn px-3 py-2 text-xs text-left flex items-center gap-2.5 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Default Dials</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Active Tab Content */}
          <div className="md:col-span-3">
            {/* Tab 1: Overview & Quota */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* Generation Quota Card */}
                <div className="craft-frame frame-master">
                  <div className="craft-inner p-6 space-y-6">
                    <div className="flex items-start justify-between pb-3 hairline-b">
                      <div>
                        <span className="tag font-mono text-[10px] uppercase">Usage & Quota</span>
                        <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)] mt-1">
                          Daily Generation Allowance
                        </h2>
                        <p className="text-xs text-[var(--muted)] mt-0.5">
                          {userPlan === "pro"
                            ? "Pro plan includes unlimited fast draft generations."
                            : "Free plan includes 20 daily replies."}{" "}
                          Resets daily at midnight UTC.
                        </p>
                      </div>

                      <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
                        {remaining} left
                      </span>
                    </div>

                    {/* Quota Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-[var(--muted-strong)]">
                          {isLoadingUsage ? "Loading..." : `${usageCount} of ${dailyLimit} used today`}
                        </span>
                        <span className="text-[var(--good)] font-semibold">{percentage}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[var(--soft-bg)] border border-[var(--border)] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Pro Upgrade Callout */}
                    {userPlan !== "pro" && (
                      <div className="p-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <div className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Unlock OneReply Pro</span>
                          </div>
                          <p className="text-xs text-[var(--muted)] mt-0.5">
                            Unlimited drafts, full 90-post voice modeling, custom avoid-lists, and priority inference.
                          </p>
                        </div>
                        <Link
                          href="/#pricing"
                          className="btn-primary interactive-btn h-9 px-4 rounded-[10px] text-xs font-semibold shrink-0"
                        >
                          Upgrade for $15/mo
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Chrome Extension Connection */}
                <div className="craft-frame frame-master">
                  <div className="craft-inner p-6 space-y-5">
                    <div className="flex items-center justify-between pb-3 hairline-b">
                      <div className="flex items-center gap-2.5">
                        <Chrome className="w-4 h-4 text-[var(--accent)]" />
                        <div>
                          <h3 className="font-display font-bold text-sm text-[var(--fg)]">
                            Chrome Side Panel Pairing
                          </h3>
                          <span className="text-[11px] font-mono text-[var(--faint)]">
                            Auto-sync protocol active
                          </span>
                        </div>
                      </div>

                      {isExtensionSynced ? (
                        <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
                          Connected
                        </span>
                      ) : (
                        <span className="tag font-mono text-xs">
                          Ready for pairing
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      OneReply automatically synchronizes with your active browser session. Open the side panel on X.com anytime to draft with your authentic voice and daily quota.
                    </p>

                    {sessionToken ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              window.postMessage({ type: "ONEREPLY_AUTH_SYNC", token: sessionToken }, "*");
                              setSyncStatusText("Dispatched pairing signal to active extension tab...");
                              setTimeout(() => setSyncStatusText(""), 3000);
                            }}
                            className="btn-primary interactive-btn h-9 px-3.5 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Pair with Extension</span>
                          </button>

                          <CopyButton
                            value={sessionToken}
                            variant="label"
                            labels={{ copy: "Copy Session Token", copied: "Token Copied!", failed: "Failed" }}
                            size="sm"
                            className="h-9 rounded-[10px]"
                          />
                        </div>

                        {syncStatusText && (
                          <div className="text-xs font-mono text-indigo-400">
                            {syncStatusText}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] text-xs text-[var(--muted)]">
                        Sign in above with your Clerk account to link the Chrome Extension.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: My Voice Studio */}
            {activeTab === "voice" && (
              <div className="craft-frame frame-master">
                <div className="craft-inner p-6 space-y-6">
                  <div className="flex items-start justify-between pb-3 hairline-b">
                    <div>
                      <span className="tag font-mono text-[10px] uppercase">Voice Studio</span>
                      <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)] mt-1">
                        Authentic Stylometric Model
                      </h2>
                      <p className="text-xs text-[var(--muted)] mt-0.5">
                        Extracted from your actual posts and replies to preserve your rhythm, vocabulary, and punctuation.
                      </p>
                    </div>

                    <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
                      Active
                    </span>
                  </div>

                  {/* Free Wensity Voice Aurora Visualizer */}
                  <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex flex-col items-center justify-center text-center space-y-4">
                    <VoiceAuroraWave size={150} demo={true} label="Voice Cadence Visualizer" />
                    <div className="grid grid-cols-3 gap-3 w-full max-w-sm pt-2 hairline-t text-center font-mono">
                      <div className="p-2 rounded-lg bg-[var(--inner-bg)] border border-[var(--border)]">
                        <div className="text-sm font-bold text-[var(--fg)]">40</div>
                        <div className="text-[10px] text-[var(--faint)]">Original posts</div>
                      </div>
                      <div className="p-2 rounded-lg bg-[var(--inner-bg)] border border-[var(--border)]">
                        <div className="text-sm font-bold text-[var(--fg)]">50</div>
                        <div className="text-[10px] text-[var(--faint)]">Replies</div>
                      </div>
                      <div className="p-2 rounded-lg bg-[var(--inner-bg)] border border-[var(--border)]">
                        <div className="text-sm font-bold text-emerald-400">98%</div>
                        <div className="text-[10px] text-[var(--faint)]">Cadence Match</div>
                      </div>
                    </div>
                  </div>

                  {/* Profile Markdown Textarea */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-[var(--muted-strong)]">
                        Synthesized Stylometric Rules
                      </label>
                      <CopyButton
                        value={profileMarkdown || "No rules generated yet."}
                        variant="icon"
                        size="sm"
                      />
                    </div>
                    <textarea
                      rows={7}
                      value={profileMarkdown}
                      onChange={(e) => setProfileMarkdown(e.target.value)}
                      placeholder="Your synthesized voice profile will appear here once scanned in the extension..."
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] p-3 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-border)] transition-colors leading-relaxed"
                    />
                  </div>

                  {/* Custom Guidance Input */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-[var(--muted-strong)]">
                      Permanent Directives & Avoid-List
                    </label>
                    <input
                      type="text"
                      value={customGuidance}
                      onChange={(e) => setCustomGuidance(e.target.value)}
                      placeholder="e.g. Always sound skeptical of hype. Never use rocket emojis."
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] px-3 py-2 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-3 hairline-t">
                    <button
                      type="button"
                      onClick={handleSaveVoice}
                      className="btn-primary interactive-btn h-9 px-4 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Voice Profile</span>
                    </button>
                    {voiceSaveStatus && (
                      <span className="text-xs font-mono text-emerald-400 font-medium">
                        {voiceSaveStatus}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Writing Dials */}
            {activeTab === "preferences" && (
              <div className="craft-frame frame-master">
                <div className="craft-inner p-6 space-y-6">
                  <div className="flex items-start justify-between pb-3 hairline-b">
                    <div>
                      <span className="tag font-mono text-[10px] uppercase">Default Settings</span>
                      <h2 className="font-display text-xl font-bold tracking-tight text-[var(--fg)] mt-1">
                        Default Generation Dials
                      </h2>
                      <p className="text-xs text-[var(--muted)] mt-0.5">
                        These default preferences automatically synchronize across the extension and dashboard.
                      </p>
                    </div>

                    <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
                      Synced
                    </span>
                  </div>

                  {/* Dials Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[var(--muted-strong)]">
                        Default Style
                      </label>
                      <div className="seg grid-cols-3">
                        {(["Plain", "Sharp", "Expert"] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setStyle(s)}
                            data-active={style === s}
                            className="seg-btn interactive-btn py-1.5 text-xs text-center cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[var(--muted-strong)]">
                        Default Length
                      </label>
                      <div className="seg grid-cols-3">
                        {(["Short", "Medium", "Full"] as const).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => setLength(l)}
                            data-active={length === l}
                            className="seg-btn interactive-btn py-1.5 text-xs text-center cursor-pointer"
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Approach Strategy Pills */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--muted-strong)]">
                      Default Approach Strategy
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {[
                        { id: "auto", label: "Match post" },
                        { id: "value_first", label: "Agree & add" },
                        { id: "contrarian", label: "Contrarian" },
                        { id: "question", label: "Ask question" },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setApproach(item.id as any)}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            approach === item.id
                              ? "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-semibold shadow-sm"
                              : "border-[var(--border)] bg-[var(--soft-bg)] text-[var(--muted)] hover:text-white"
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Feature Toggles */}
                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allowEmoji}
                        onChange={(e) => setAllowEmoji(e.target.checked)}
                        className="rounded border-[var(--border)] bg-[var(--soft-bg)] text-indigo-500 focus:ring-0"
                      />
                      <span className="text-xs text-[var(--muted-strong)]">
                        Allow natural conversational emoji (e.g. 😭, 💀, 🫡)
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={humanTone}
                        onChange={(e) => setHumanTone(e.target.checked)}
                        className="rounded border-[var(--border)] bg-[var(--soft-bg)] text-indigo-500 focus:ring-0"
                      />
                      <span className="text-xs text-[var(--muted-strong)]">
                        Strict anti-AI rhythm & zero rhetorical tropes
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={contextAware}
                        onChange={(e) => setContextAware(e.target.checked)}
                        className="rounded border-[var(--border)] bg-[var(--soft-bg)] text-indigo-500 focus:ring-0"
                      />
                      <span className="text-xs text-[var(--muted-strong)]">
                        Thread Context Awareness (analyze room vibe & quoted context)
                      </span>
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-3 hairline-t">
                    <button
                      type="button"
                      onClick={handleSavePreferences}
                      className="btn-primary interactive-btn h-9 px-4 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Default Dials</span>
                    </button>
                    {prefsSaveStatus && (
                      <span className="text-xs font-mono text-emerald-400 font-medium">
                        {prefsSaveStatus}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
