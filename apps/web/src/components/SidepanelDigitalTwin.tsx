"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Sliders,
  CheckCircle2,
  Undo2,
  Redo2,
  Send,
  ArrowLeft,
  Zap,
  RotateCcw,
  ShieldCheck,
  MessageSquare,
  Flame,
  Sun,
  Moon,
} from "lucide-react";
import { TextShimmer } from "@/components/wensity/text-shimmer";
import { VoiceAuroraWave } from "@/components/wensity/voice-aurora-wave";
import { ShimmeringSkeletonWrapper, SkeletonBox } from "@/components/wensity/shimmering-skeleton-wrapper";
import { CopyButton } from "@/components/wensity/copy-button";
import { useShortcutLabels } from "@/lib/platform";

interface TweetPreset {
  id: string;
  category: string;
  author: {
    name: string;
    handle: string;
    avatar: string;
    color: string;
  };
  snippet: string;
  fullText: string;
  linkPreview?: {
    domain: string;
    title: string;
  };
  defaultDraft: string;
  angles: string[];
}

const PRESETS: TweetPreset[] = [
  {
    id: "founder-pricing",
    category: "Founder Pricing",
    author: {
      name: "Marcus Vance",
      handle: "@marcus_builds",
      avatar: "M",
      color: "#6366f1",
    },
    snippet: "Just hit $8k MRR after 4 months. The hardest part wasn't building...",
    fullText:
      "Just hit $8k MRR after 4 months of grinding. The single hardest part wasn't building the product, it was learning how to price without apologetic discounting. Anyone else struggle with this early on?",
    linkPreview: {
      domain: "marcus.build/pricing-notes",
      title: "How doubling price dropped churn from 12% to 2.4%",
    },
    defaultDraft:
      "The day we stopped treating price as a barrier and doubled it, churn actually dropped. Early founders mistake price resistance for product friction.",
    angles: [
      "Ask about churn impact",
      "Share pricing shift",
      "Call out annual prepay",
    ],
  },
  {
    id: "monolith-debate",
    category: "Monolith Migration",
    author: {
      name: "Elena Rostova",
      handle: "@elenacodes",
      avatar: "E",
      color: "#059669",
    },
    snippet: "Rewrote our 14 microservices back into a modular monolith...",
    fullText:
      "Rewrote our 14 microservices back into a modular monolith this weekend. Cold starts dropped from 1.4s to 40ms, CI pipeline runs in 90 seconds instead of 14 minutes. Stop distributing things before you have team silos.",
    linkPreview: {
      domain: "github.com/elena/monolith",
      title: "Modular Go monolith migration architecture notes",
    },
    defaultDraft:
      "Most teams pay a 30% latency tax and infinite debugging overhead just to simulate Amazon's org chart with 4 engineers. Modular boundaries inside one repo win every time.",
    angles: [
      "Share personal counter-example",
      "Ask about deployment blast radius",
      "Agree on operational tax",
    ],
  },
  {
    id: "anti-slop-critique",
    category: "AI Slop Critique",
    author: {
      name: "Devon Chen",
      handle: "@devon_growth",
      avatar: "D",
      color: "#d97706",
    },
    snippet: "Can we please ban comments starting with 'Fascinating perspective!'...",
    fullText:
      "Can we please ban comments that start with 'Fascinating perspective!' or 'This is a game-changer'? You can spot a ChatGPT bot reply from 3 miles away. It completely kills the urge to reply to your own post.",
    defaultDraft:
      "The dead giveaway is unconditional praise with zero friction. Real peers disagree, ask for numbers, or bring a concrete war story.",
    angles: [
      "Highlight specific peer tone",
      "Call out em dash tell",
      "Suggest manual friction",
    ],
  },
];

export function SidepanelDigitalTwin() {
  const { modifier, redo, insert } = useShortcutLabels();
  const [activeView, setActiveView] = useState<"drafting" | "voice">("drafting");
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const preset = PRESETS[activePresetIndex];

  // Sidepanel state
  const [draftText, setDraftText] = useState(preset.defaultDraft);
  const [history, setHistory] = useState<string[]>([preset.defaultDraft]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isDrafting, setIsDrafting] = useState(false);
  const [contextExpanded, setContextExpanded] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [angleInput, setAngleInput] = useState("");
  const [toastText, setToastText] = useState<string | null>(null);
  const [isRescanning, setIsRescanning] = useState(false);
  const [panelTheme, setPanelTheme] = useState<"dark" | "light">("dark");

  // Dials
  const [style, setStyle] = useState<"Plain" | "Sharp" | "Expert">("Plain");
  const [length, setLength] = useState<"Short" | "Medium" | "Full">("Short");
  const [tone, setTone] = useState<"Casual" | "Warm" | "Witty" | "Direct">("Casual");
  const [approach, setApproach] = useState<"auto" | "value_first" | "contrarian" | "question">("auto");

  // Voice Studio View state
  const [voiceTab, setVoiceTab] = useState<"posts" | "replies" | "profile">("profile");
  const [customRules, setCustomRules] = useState("Sound skeptical of hype. Never use rocket emojis or em dashes.");

  // Sync draft when preset changes
  useEffect(() => {
    setDraftText(preset.defaultDraft);
    setHistory([preset.defaultDraft]);
    setHistoryIndex(0);
  }, [preset]);

  const triggerDraft = (newText: string) => {
    setIsDrafting(true);
    setTimeout(() => {
      setDraftText(newText);
      const newHistory = [...history.slice(0, historyIndex + 1), newText];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      setIsDrafting(false);
    }, 400);
  };

  const handleRefine = (type: string) => {
    let result = draftText;
    if (type === "shorter") {
      result = draftText.split(". ")[0] + ".";
    } else if (type === "humanize") {
      result = "Honestly, " + draftText.charAt(0).toLowerCase() + draftText.slice(1);
    } else if (type === "direct") {
      result = draftText.replace(/^The day we stopped /, "We stopped ").replace(/^Most teams /, "Teams ");
    } else if (type === "humor") {
      result = draftText + " (Learned this the hard way after breaking staging on a Friday).";
    } else if (type === "lessPromo") {
      result = draftText.replace(/product friction/g, "bad positioning").replace(/latency tax/g, "unnecessary delay");
    } else if (type === "assertive") {
      result = "There is zero debate here: " + draftText.charAt(0).toLowerCase() + draftText.slice(1);
    } else if (type === "question") {
      result = draftText + " What did your churn curve look like in month one?";
    }
    triggerDraft(result);
  };

  const handleApproach = (app: "auto" | "value_first" | "contrarian" | "question") => {
    setApproach(app);
    let result = preset.defaultDraft;
    if (app === "contrarian") {
      result = "The counter-intuitive part is that doing this backwards often works better. " + preset.defaultDraft;
    } else if (app === "value_first") {
      result = "Here is the exact math from our experience: " + preset.defaultDraft;
    } else if (app === "question") {
      result = preset.defaultDraft + " How did you handle pushback from existing users?";
    }
    triggerDraft(result);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setDraftText(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setDraftText(history[historyIndex + 1]);
    }
  };

  const handleRescan = () => {
    setIsRescanning(true);
    showToast("Scanning post context and quoted threads...");
    setTimeout(() => {
      setIsRescanning(false);
      showToast("Context refreshed (100% fit)");
    }, 600);
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  const charCount = draftText.length;
  const ringProgress = Math.min(charCount / 280, 1) * 47.12;

  return (
    <div id="demo" className="scroll-mt-24 w-full py-10">
      {/* Section Title & Philosophy */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="tag font-mono text-[10.5px]">Digital Twin</span>
            <span className="badge-good px-2 py-0.5 text-[9.5px] font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
              1:1 Extension Replication
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] text-[var(--fg)]">
            Experience the Chrome Side Panel in action
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1.5 max-w-xl leading-relaxed">
            Test the live context detector, polarity stream, revision controls, and voice studio exactly as they run inside Chrome.
          </p>
        </div>

        {/* Switch Scenario Presets */}
        <div className="seg grid-cols-3 max-w-md w-full md:w-auto">
          {PRESETS.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePresetIndex(idx)}
              data-active={activePresetIndex === idx}
              className="seg-btn interactive-btn px-3 py-1.5 text-xs text-center"
            >
              {p.category}
            </button>
          ))}
        </div>
      </div>

      {/* Main Double-Border Concentric Studio Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
        {/* Left Side (5 cols): Authentic X Context Card */}
        <div className="lg:col-span-5 craft-frame frame-master">
          <div className="craft-inner p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 hairline-b">
              <div className="flex items-center gap-2">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-inner"
                  style={{ backgroundColor: preset.author.color }}
                >
                  {preset.author.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--fg)]">
                      {preset.author.name}
                    </span>
                    <span className="text-sky-400 text-[10.5px]">✓</span>
                  </div>
                  <span className="text-[10.5px] font-mono text-[var(--faint)]">
                    {preset.author.handle} · 24m
                  </span>
                </div>
              </div>

              <span className="pill px-2.5 py-0.5 rounded-[6px] text-[10.5px] font-mono text-[var(--faint)]">
                Active X Tab
              </span>
            </div>

            <p className="text-[13px] text-[var(--fg)] leading-relaxed">
              {preset.fullText}
            </p>

            {preset.linkPreview && (
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[10.5px] text-[var(--accent)] font-semibold block truncate">
                    {preset.linkPreview.domain}
                  </span>
                  <span className="text-[11.5px] text-[var(--fg)] font-medium block truncate mt-0.5">
                    {preset.linkPreview.title}
                  </span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              </div>
            )}

            <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-300 font-semibold text-[11.5px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Context Extracted
                </span>
                <span className="badge-good px-2 py-0.5 text-[9.5px]">
                  High Fit 98%
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)] leading-tight">
                Author intent parsed: Seeking operator war stories, not corporate flattery.
              </p>
            </div>
          </div>
        </div>

        {/* Right Side (7 cols): The Full-Fidelity Chrome Side Panel Twin */}
        <div className="lg:col-span-7 craft-frame frame-master relative overflow-hidden">
          <div className="craft-inner min-h-[580px] flex flex-col justify-between p-4 sm:p-5 relative">
            {/* Floating Toast Notification */}
            {toastText && (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-[9px] text-[11.5px] font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-2 shadow-[0_8px_30px_rgba(0,0,0,0.7)] backdrop-blur-md animate-in fade-in slide-in-from-top-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                <span>{toastText}</span>
              </div>
            )}

            {/* =========================================================
                VIEW 1: DRAFTING ENGINE
               ========================================================= */}
            {activeView === "drafting" ? (
              <div className="flex flex-col h-full justify-between space-y-4">
                {/* 1. Top Account & Credits Bar */}
                <header className="flex items-center justify-between pb-2.5 hairline-b shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="avatar w-7 h-7 rounded-[8px] text-[11px] shrink-0 bg-indigo-600 font-bold flex items-center justify-center text-white shadow-inner relative">
                      D
                      <span className="status-dot absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-black" />
                    </div>
                    <div className="pill flex items-center h-7 gap-1.5 px-2.5 rounded-[8px] text-[11px] font-mono">
                      <span className="font-semibold text-[var(--fg)]">Free</span>
                      <span className="text-[var(--faint)]">·</span>
                      <span className="text-[var(--muted)]">20 left</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Voice Pill that flips to View 2 */}
                    <button
                      type="button"
                      onClick={() => setActiveView("voice")}
                      className="pill interactive-btn flex items-center h-7 gap-1.5 px-2.5 rounded-[8px] text-[11px] font-medium text-[var(--muted-strong)] hover:text-white cursor-pointer"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
                      <span>Voice Studio</span>
                      <Sparkles className="w-2.5 h-2.5 text-[var(--accent)]" />
                    </button>

                    {/* Theme Toggle Icon from extension */}
                    <button
                      type="button"
                      onClick={() => {
                        setPanelTheme(panelTheme === "dark" ? "light" : "dark");
                        showToast(`Previewing ${panelTheme === "dark" ? "light" : "dark"} palette`);
                      }}
                      title="Switch side panel theme"
                      className="tile interactive-btn w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--muted)] hover:text-white cursor-pointer"
                    >
                      {panelTheme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </header>

                {/* 2. Detected Post Context Strip */}
                <div className="craft-frame frame-card shrink-0">
                  <div className="craft-inner p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-white text-[10.5px] shrink-0"
                          style={{ backgroundColor: preset.author.color }}
                        >
                          {preset.author.avatar}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12px] font-semibold text-[var(--fg)] truncate">
                              {preset.author.name}
                            </span>
                            <span className="text-[10.5px] text-[var(--faint)] truncate font-mono">
                              {preset.author.handle}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                            {preset.snippet}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="badge-good px-2 py-0.5 text-[10px]">
                          High fit
                        </span>
                        <button
                          type="button"
                          onClick={handleRescan}
                          title="Rescan post context"
                          className="tile interactive-btn w-6 h-6 rounded-[7px] text-[var(--muted)] cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${isRescanning ? "animate-spin text-indigo-400" : ""}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setContextExpanded(!contextExpanded)}
                          className="tile interactive-btn w-6 h-6 rounded-[7px] text-[var(--muted)] cursor-pointer"
                        >
                          {contextExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* Expandable Context Tray */}
                    {contextExpanded && (
                      <div className="pt-2 mt-2 hairline-t space-y-2 animate-in fade-in">
                        <p className="text-xs text-[var(--muted)] leading-relaxed">
                          {preset.fullText}
                        </p>
                        {preset.linkPreview && (
                          <div className="p-2 rounded-lg bg-[var(--soft-bg)] border border-[var(--border)] flex items-center justify-between text-[11px]">
                            <span className="font-mono text-[10px] text-[var(--accent)] font-semibold truncate">
                              {preset.linkPreview.domain}
                            </span>
                            <span className="text-[var(--faint)] text-[10px]">1 link attached</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Main Draft Canvas */}
                <div className="craft-frame frame-card relative shrink-0">
                  <div className="craft-inner p-3.5 space-y-3">
                    {/* Header: To handle + char ring counter */}
                    <div className="flex items-center justify-between pb-2 hairline-b text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[var(--faint)]">To</span>
                        <span className="font-semibold text-[var(--accent)]">
                          {preset.author.handle}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10.5px] text-[var(--faint)]">
                          180ms latency
                        </span>
                        <div className="flex items-center gap-1.5" title="Character count">
                          <svg className="w-3.5 h-3.5 -rotate-90" viewBox="0 0 20 20">
                            <circle
                              cx="10"
                              cy="10"
                              r="7.5"
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity="0.12"
                              strokeWidth="2.2"
                            />
                            <circle
                              cx="10"
                              cy="10"
                              r="7.5"
                              fill="none"
                              stroke="var(--accent-strong)"
                              strokeWidth="2.2"
                              strokeDasharray="47.12"
                              strokeDashoffset={47.12 - ringProgress}
                              strokeLinecap="round"
                              className="transition-all duration-300"
                            />
                          </svg>
                          <span className="font-mono text-[11px] text-[var(--muted)]">
                            {charCount}/280
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Textarea with Polarity Shimmer Overlay */}
                    <div className="min-h-[104px] relative flex flex-col justify-center">
                      {isDrafting ? (
                        <ShimmeringSkeletonWrapper loading={true} className="space-y-2 py-2 w-full">
                          <SkeletonBox className="h-4 rounded w-3/4 bg-white/5" />
                          <SkeletonBox className="h-4 rounded w-full bg-white/5" />
                          <SkeletonBox className="h-4 rounded w-2/3 bg-white/5" />
                          <div className="pt-1 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-strong)] animate-pulse" />
                            <span className="text-[11px] font-mono text-[var(--accent)]">
                              Calibrating room vibe & peer angle...
                            </span>
                          </div>
                        </ShimmeringSkeletonWrapper>
                      ) : (
                        <textarea
                          rows={3}
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          className="w-full bg-transparent text-[14px] leading-relaxed text-[var(--fg)] resize-none focus:outline-none select-text"
                        />
                      )}
                    </div>

                    {/* Footer: Freshness label, History controls (undo/redo), 7 Refinement chips */}
                    <div className="pt-2 hairline-t space-y-2.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <div className="flex items-center gap-1.5 text-[var(--faint)]">
                          <span className="text-emerald-400">●</span>
                          <span>Fresh 100%</span>
                          <span>·</span>
                          <span>Peer reply</span>
                        </div>

                        {/* History Undo / Redo */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={handleUndo}
                            disabled={historyIndex <= 0}
                            title={`Undo revision (${modifier}Z)`}
                            className="tile w-6 h-6 rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3 text-[var(--muted)]" />
                          </button>
                          <span className="font-mono text-[10px] text-[var(--faint)] min-w-[28px] text-center select-none">
                            {historyIndex + 1}/{history.length}
                          </span>
                          <button
                            type="button"
                            onClick={handleRedo}
                            disabled={historyIndex >= history.length - 1}
                            title={`Redo revision (${redo})`}
                            className="tile w-6 h-6 rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Redo2 className="w-3 h-3 text-[var(--muted)]" />
                          </button>
                        </div>
                      </div>

                      {/* 7 Refinement Chips (Exact from Extension) */}
                      <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => handleRefine("shorter")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-1 rounded-full text-[11px]"
                        >
                          Shorter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("direct")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          More direct
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("humanize")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          Humanize
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("humor")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          Add humor
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("lessPromo")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          Less promo
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("assertive")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          Assertive
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRefine("question")}
                          className="refine-chip interactive-btn shrink-0 px-2.5 py-0.5 rounded-full text-[11px]"
                        >
                          + Question
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Bottom Dock: Preset summary pill, Adjust sheet trigger, Primary Insert shortcut */}
                <div className="space-y-2.5 shrink-0 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="pill flex min-w-0 items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] text-[var(--muted-strong)] font-mono">
                      <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[var(--accent-strong)]" />
                      <span className="truncate">{style} · {tone} · {length}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAdjustOpen(!adjustOpen)}
                      className="btn-ghost interactive-btn flex shrink-0 items-center gap-1.5 px-3 py-1 rounded-xl text-[11.5px] font-semibold cursor-pointer"
                    >
                      <Sliders className="w-3 h-3 text-[var(--muted)]" />
                      <span>Adjust</span>
                      {adjustOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                    </button>
                  </div>

                  {/* Main Actions Row */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => showToast(`Inserted into X reply composer (${insert})`)}
                      className="btn-primary interactive-btn flex-1 h-10 px-4 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <span>Insert into reply</span>
                      <kbd className="keycap">{insert}</kbd>
                    </button>

                    <CopyButton
                      value={draftText}
                      variant="icon"
                      size="sm"
                      className="w-10 h-10 rounded-[12px]"
                      labels={{ copy: "Copy draft", copied: "Copied" }}
                    />

                    <button
                      type="button"
                      onClick={() => triggerDraft(preset.defaultDraft)}
                      title="Regenerate draft"
                      className="tile interactive-btn w-10 h-10 rounded-[12px] shrink-0 text-[var(--muted-strong)] cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isDrafting ? "animate-spin" : ""}`} />
                    </button>
                  </div>

                  {/* Angle Steering Bar with Suggestions Tray */}
                  <div className="relative">
                    <div className="angle-bar flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)]">
                      <span className="text-[var(--accent)] text-xs font-mono">/</span>
                      <input
                        type="text"
                        value={angleInput}
                        onChange={(e) => setAngleInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && angleInput) {
                            triggerDraft(draftText + " " + angleInput);
                            setAngleInput("");
                          }
                        }}
                        placeholder="Add your angle or point..."
                        className="w-full text-xs bg-transparent text-[var(--fg)] placeholder:text-[var(--faint)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (angleInput) {
                            triggerDraft(draftText + " " + angleInput);
                            setAngleInput("");
                          }
                        }}
                        className="tile interactive-btn w-6 h-6 rounded-[7px] text-[var(--muted)] cursor-pointer"
                      >
                        <Send className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    {/* Quick suggestion chips */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {preset.angles.map((ang) => (
                        <button
                          key={ang}
                          type="button"
                          onClick={() => triggerDraft(draftText + " " + ang)}
                          className="px-2 py-0.5 rounded-full text-[10.5px] border border-[var(--border)] bg-[var(--pill-bg)] text-[var(--muted)] hover:text-white hover:border-[var(--border-strong)] transition-all cursor-pointer"
                        >
                          {ang}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* =========================================================
                    SLIDE-UP ADJUST SHEET
                   ========================================================= */}
                {adjustOpen && (
                  <div className="absolute inset-x-2 bottom-2 z-30 rounded-[18px] border border-[var(--border-strong)] bg-[var(--sheet-bg)]/98 backdrop-blur-2xl p-4 space-y-3.5 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
                    <div className="flex items-center justify-between pb-2 hairline-b">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[var(--fg)]">Adjust Dials</span>
                        <span className="badge-good px-2 py-0.2 text-[9.5px]">Live Sync</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAdjustOpen(false)}
                        className="tile w-6 h-6 rounded-[7px] text-[var(--muted)]"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="text-[11px] font-medium text-[var(--muted)] block mb-1">Style</label>
                        <div className="seg grid-cols-3">
                          {(["Plain", "Sharp", "Expert"] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setStyle(s);
                                triggerDraft(preset.defaultDraft);
                              }}
                              data-active={style === s}
                              className="seg-btn interactive-btn py-1 text-xs"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-[var(--muted)] block mb-1">Length</label>
                        <div className="seg grid-cols-3">
                          {(["Short", "Medium", "Full"] as const).map((l) => (
                            <button
                              key={l}
                              type="button"
                              onClick={() => {
                                setLength(l);
                                triggerDraft(preset.defaultDraft);
                              }}
                              data-active={length === l}
                              className="seg-btn interactive-btn py-1 text-xs"
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-[var(--muted)] block mb-1">Tone</label>
                        <div className="seg grid-cols-4">
                          {(["Casual", "Warm", "Witty", "Direct"] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setTone(t);
                                triggerDraft(preset.defaultDraft);
                              }}
                              data-active={tone === t}
                              className="seg-btn interactive-btn py-1 text-[11px]"
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-[var(--muted)] block mb-1">Approach Strategy</label>
                        <div className="grid grid-cols-2 gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => handleApproach("auto")}
                            className={`p-2 rounded-lg border text-left flex items-center gap-2 ${
                              approach === "auto" ? "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-semibold" : "border-[var(--border)] text-[var(--muted)]"
                            }`}
                          >
                            <span>● Match post</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproach("contrarian")}
                            className={`p-2 rounded-lg border text-left flex items-center gap-2 ${
                              approach === "contrarian" ? "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-semibold" : "border-[var(--border)] text-[var(--muted)]"
                            }`}
                          >
                            <span>⚡️ Contrarian</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproach("value_first")}
                            className={`p-2 rounded-lg border text-left flex items-center gap-2 ${
                              approach === "value_first" ? "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-semibold" : "border-[var(--border)] text-[var(--muted)]"
                            }`}
                          >
                            <span>+ Agree & add</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproach("question")}
                            className={`p-2 rounded-lg border text-left flex items-center gap-2 ${
                              approach === "question" ? "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-semibold" : "border-[var(--border)] text-[var(--muted)]"
                            }`}
                          >
                            <span>? Ask question</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAdjustOpen(false)}
                      className="btn-primary interactive-btn w-full h-8 rounded-lg text-xs font-semibold"
                    >
                      Close Dials
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* =========================================================
                  VIEW 2: VOICE STUDIO
                 ========================================================= */
              <div className="flex flex-col h-full justify-between space-y-4">
                {/* Header */}
                <header className="flex items-center justify-between pb-2.5 hairline-b shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveView("drafting")}
                      className="pill interactive-btn flex items-center h-7 gap-1 px-2.5 rounded-[8px] text-[11px] font-medium text-[var(--muted)] hover:text-white"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Back to Draft</span>
                    </button>
                    <span className="font-display font-bold text-sm text-[var(--fg)]">Voice Studio</span>
                  </div>

                  <span className="badge-good px-2 py-0.5 text-[9.5px]">Active</span>
                </header>

                {/* Segmented Voice Tabs */}
                <div className="seg grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setVoiceTab("posts")}
                    data-active={voiceTab === "posts"}
                    className="seg-btn interactive-btn py-1 text-xs"
                  >
                    Posts (40)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceTab("replies")}
                    data-active={voiceTab === "replies"}
                    className="seg-btn interactive-btn py-1 text-xs"
                  >
                    Replies (50)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceTab("profile")}
                    data-active={voiceTab === "profile"}
                    className="seg-btn interactive-btn py-1 text-xs"
                  >
                    Synthesis
                  </button>
                </div>

                {/* Voice Visualizer Orb with Wensity Primitive */}
                <div className="craft-frame frame-card">
                  <div className="craft-inner p-4 flex flex-col items-center justify-center text-center space-y-3">
                    <VoiceAuroraWave size={140} demo={true} label="Voice Cadence Visualizer" />
                    <div className="grid grid-cols-3 gap-2 w-full pt-2 hairline-t text-center font-mono">
                      <div>
                        <div className="text-sm font-bold text-[var(--fg)]">40</div>
                        <div className="text-[10px] text-[var(--faint)]">Original posts</div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[var(--fg)]">50</div>
                        <div className="text-[10px] text-[var(--faint)]">Replies</div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-emerald-400">98%</div>
                        <div className="text-[10px] text-[var(--faint)]">Cadence Match</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Instructions */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="text-[11px] font-medium text-[var(--muted-strong)]">Custom Rules</label>
                    <span className="text-[10px] font-mono text-[var(--faint)]">
                      {customRules.length}/400
                    </span>
                  </div>
                  <input
                    type="text"
                    value={customRules}
                    onChange={(e) => setCustomRules(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] px-3 py-1.5 text-xs text-[var(--fg)] focus:outline-none"
                  />
                </div>

                {/* Return button */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveView("drafting");
                    showToast("Custom rules applied to voice model");
                  }}
                  className="btn-primary interactive-btn w-full h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <span>Apply Voice Profile & Draft</span>
                  <kbd className="keycap">{insert}</kbd>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
