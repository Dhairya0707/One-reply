"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useUser, useAuth, UserButton, SignInButton, SignedIn, SignedOut } from "@clerk/nextjs";
import { MascotPip } from "@/components/MascotPip";
import {
  User as UserIcon,
  Sliders,
  Sparkles,
  Zap,
  Save,
  CheckCircle,
  ArrowLeft,
  RefreshCw,
  Copy,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8787";

export default function DashboardPage() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { getToken, isSignedIn } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "voice" | "preferences">("overview");

  // Dials & Preferences state
  const [tone, setTone] = useState("Friendly");
  const [style, setStyle] = useState("Plain");
  const [length, setLength] = useState("Short");
  const [allowEmoji, setAllowEmoji] = useState(true);
  const [algoMode, setAlgoMode] = useState(false);
  const [humanTone, setHumanTone] = useState(true);
  const [contextAware, setContextAware] = useState(true);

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
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [isExtensionDetected, setIsExtensionDetected] = useState<boolean>(false);
  const [isExtensionSynced, setIsExtensionSynced] = useState<boolean>(false);
  const [syncStatusText, setSyncStatusText] = useState<string>("");

  // Web-to-Extension postMessage listener & auto-sync
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "ONEREPLY_EXTENSION_READY" || event.data?.type === "TRIGGER_ONEREPLY_SYNC") {
        setIsExtensionDetected(true);
        if (sessionToken) {
          window.postMessage({ type: "ONEREPLY_AUTH_SYNC", token: sessionToken }, "*");
        }
      }
      if (event.data?.type === "ONEREPLY_AUTH_SYNC_ACK" && event.data?.success) {
        setIsExtensionSynced(true);
        setSyncStatusText("Extension automatically synchronized!");
        setTimeout(() => setSyncStatusText(""), 4000);
      }
    }

    window.addEventListener("message", handleMessage);
    // Ping to check if extension content script is already loaded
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
          // Request 90-day Long-Lived Extension Session Token from backend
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
          // Broadcast long-lived token to extension immediately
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
          tactic: "auto",
          pitch: "off",
          spin: "steady",
        }),
      });

      if (!res.ok) throw new Error("Failed to save dials");
      setPrefsSaveStatus("Dials saved to database!");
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
      setVoiceSaveStatus("Voice profile saved to database!");
    } catch (err: any) {
      setVoiceSaveStatus(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setVoiceSaveStatus(""), 3000);
    }
  };

  const handleCopyToken = () => {
    if (sessionToken) {
      navigator.clipboard.writeText(sessionToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    }
  };

  const remaining = Math.max(0, dailyLimit - usageCount);
  const percentage = Math.min(100, Math.round((usageCount / (dailyLimit || 20)) * 100));

  return (
    <div className="flex flex-col min-h-screen bg-[#0D0E11] text-zinc-100 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[#0D0E11]/80 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
            <span className="text-zinc-600">/</span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-white">OneReply Dashboard</span>
              <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {userPlan} Plan
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <SignedIn>
              <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{user?.primaryEmailAddress?.emailAddress || user?.username || "Authenticated"}</span>
              </div>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-400">
                <UserIcon className="w-3.5 h-3.5" />
                <span>Guest Mode (Local)</span>
              </div>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-xs font-semibold rounded-lg text-white transition-all"
                >
                  Sign In
                </button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-6xl mx-auto px-6 py-10 w-full flex-1">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Left Column: Mascot & Navigation */}
          <div className="md:col-span-1 flex flex-col gap-6">
            {/* Mascot Pip Studio Card */}
            <div className="craft-card p-6 flex flex-col items-center text-center">
              <MascotPip size={96} interactive={true} reaction="neutral" />
              <h3 className="font-bold text-sm text-white mt-3">Pip the Finch</h3>
              <p className="text-[11px] text-zinc-400 mt-1">
                Your anti-slop guardian. Watching your X replies!
              </p>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-col gap-1 bg-zinc-900/60 p-1.5 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-left transition-all ${
                  activeTab === "overview"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Account & Quota</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("voice")}
                className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-left transition-all ${
                  activeTab === "voice"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>My Voice Studio</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preferences")}
                className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-left transition-all ${
                  activeTab === "preferences"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Writing Dials</span>
              </button>
            </div>
          </div>

          {/* Right Column: Tab Content */}
          <div className="md:col-span-3">
            {/* Tab 1: Overview & Quota */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="craft-card p-6">
                  <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider">
                    Usage & Plan
                  </span>
                  <h2 className="text-xl font-bold text-white mt-1">Today&apos;s Generation Quota</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    {userPlan === "pro"
                      ? "Pro plan includes 500 draft generations per day."
                      : "Free plan includes 20 successful draft generations per day."}{" "}
                    Resets at midnight UTC.
                  </p>

                  <div className="mt-6">
                    <div className="flex justify-between text-xs font-mono mb-2">
                      <span className="text-zinc-300">
                        {isLoadingUsage ? "Loading..." : `${usageCount} / ${dailyLimit} drafts used`}
                      </span>
                      <span className="text-emerald-400 font-semibold">{remaining} remaining</span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-zinc-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">Upgrade to OneReply Pro</h4>
                      <p className="text-xs text-zinc-400">
                        500 daily generations, multi-voice profiles, and priority Groq inference.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-semibold rounded-lg text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all"
                    >
                      Upgrade for $12/mo
                    </button>
                  </div>
                </div>

                {/* Chrome Extension Connection & Auto-Sync */}
                <div className="craft-card p-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-white">Chrome Extension Connection</h3>
                    <div className="flex items-center gap-2">
                      {isExtensionSynced ? (
                        <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                          <CheckCircle className="w-3.5 h-3.5" /> Extension Synchronized
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> API: {API_BASE}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 mb-4">
                    OneReply extension automatically synchronizes with your active web session. Open the Chrome side panel on X anytime to draft with your authentic voice and daily quota.
                  </p>

                  {sessionToken ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            window.postMessage({ type: "ONEREPLY_AUTH_SYNC", token: sessionToken }, "*");
                            setSyncStatusText("Dispatched sync signal to extension...");
                            setTimeout(() => setSyncStatusText(""), 3000);
                          }}
                          className="px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-semibold rounded-lg text-white flex items-center gap-1.5 shadow transition-all"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Sync Extension Now
                        </button>

                        <button
                          type="button"
                          onClick={handleCopyToken}
                          className="px-3 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-lg flex items-center gap-1.5 transition-all"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedToken ? "Copied Token!" : "Copy Token (Fallback)"}
                        </button>
                      </div>

                      {syncStatusText && (
                        <div className="text-xs text-purple-400 font-medium mt-1">
                          {syncStatusText}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-xs text-zinc-400">
                      Sign in above with your Clerk account to link the Chrome Extension.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: My Voice Studio */}
            {activeTab === "voice" && (
              <div className="craft-card p-6 space-y-6">
                <div>
                  <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider">
                    Voice Studio
                  </span>
                  <h2 className="text-xl font-bold text-white mt-1">Authentic Stylometric Profile</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    This profile dictates rhythm, sentence brevity, and humor without forcing specific topics.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-2">
                    Synthesized Style Markdown
                  </label>
                  <textarea
                    rows={8}
                    value={profileMarkdown}
                    onChange={(e) => setProfileMarkdown(e.target.value)}
                    placeholder="Enter or synthesize your voice profile rules..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-zinc-200 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-2">
                    Custom Guidance & Permanent Directives
                  </label>
                  <input
                    type="text"
                    value={customGuidance}
                    onChange={(e) => setCustomGuidance(e.target.value)}
                    placeholder="e.g. Keep replies punchy and under 160 characters."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={handleSaveVoice}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-xs font-semibold rounded-lg text-white flex items-center gap-2 transition-all"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Voice Profile
                  </button>
                  {voiceSaveStatus && (
                    <span className="text-xs text-emerald-400 font-medium">{voiceSaveStatus}</span>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Writing Dials */}
            {activeTab === "preferences" && (
              <div className="craft-card p-6 space-y-6">
                <div>
                  <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider">
                    Generation Dials
                  </span>
                  <h2 className="text-xl font-bold text-white mt-1">Default Extension Settings</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    These defaults will automatically synchronize with your Chrome Extension.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Default Tone
                    </label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-200 focus:outline-none focus:border-purple-500"
                    >
                      <option>Friendly</option>
                      <option>Casual</option>
                      <option>Sharp</option>
                      <option>Witty</option>
                      <option>Bold</option>
                      <option>Empathetic</option>
                      <option>Pro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Default Length
                    </label>
                    <select
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-200 focus:outline-none focus:border-purple-500"
                    >
                      <option>Short</option>
                      <option>Medium</option>
                      <option>Full</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowEmoji}
                      onChange={(e) => setAllowEmoji(e.target.checked)}
                      className="rounded bg-zinc-800 border-zinc-700 text-purple-600 focus:ring-0"
                    />
                    <span className="text-xs text-zinc-300">Allow natural conversational emoji (e.g. 😭, 💀, 🫡)</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={humanTone}
                      onChange={(e) => setHumanTone(e.target.checked)}
                      className="rounded bg-zinc-800 border-zinc-700 text-purple-600 focus:ring-0"
                    />
                    <span className="text-xs text-zinc-300">Strict anti-AI rhythm & zero rhetorical tropes</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contextAware}
                      onChange={(e) => setContextAware(e.target.checked)}
                      className="rounded bg-zinc-800 border-zinc-700 text-purple-600 focus:ring-0"
                    />
                    <span className="text-xs text-zinc-300">Thread Context Awareness (analyze room vibe)</span>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-xs font-semibold rounded-lg text-white flex items-center gap-2 transition-all"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Dials
                  </button>
                  {prefsSaveStatus && (
                    <span className="text-xs text-emerald-400 font-medium">{prefsSaveStatus}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
