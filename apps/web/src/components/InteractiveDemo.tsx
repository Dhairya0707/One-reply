"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  CornerDownLeft,
  ExternalLink,
  Sliders,
  CheckCircle2,
  Share,
  MessageCircle,
  Repeat2,
  Heart,
  Bookmark,
} from "lucide-react";

interface TweetPreset {
  id: string;
  category: string;
  author: {
    name: string;
    handle: string;
    avatar: string;
    color: string;
    verified: boolean;
  };
  time: string;
  text: string;
  linkPreview?: {
    domain: string;
    title: string;
  };
  defaultAngle: string;
  angles: string[];
  replies: Record<string, string>;
}

const PRESETS: TweetPreset[] = [
  {
    id: "saas-launch",
    category: "SaaS Launch",
    author: {
      name: "Marcus Vance",
      handle: "@marcus_builds",
      avatar: "M",
      color: "#6366f1",
      verified: true,
    },
    time: "24m",
    text: "Just hit $8k MRR after 4 months of grinding. The single hardest part wasn't building the product, it was learning how to price without apologetic discounting. Anyone else struggle with this early on?",
    defaultAngle: "Share pricing shift",
    angles: [
      "Share pricing shift",
      "Ask about churn impact",
      "Call out annual plans",
    ],
    replies: {
      "Share pricing shift":
        "The day we stopped treating price as a barrier and doubled it, churn actually dropped. Early founders mistake price resistance for product friction.",
      "Ask about churn impact":
        "Did you see any immediate pushback on existing cohort renewals, or did you grandfather them in?",
      "Call out annual plans":
        "Annual upfront cashflow was what saved our runway. Monthly discounting is a trap before you hit PMF.",
    },
  },
  {
    id: "tech-architecture",
    category: "Tech Debate",
    author: {
      name: "Elena Rostova",
      handle: "@elenacodes",
      avatar: "E",
      color: "#059669",
      verified: true,
    },
    time: "1h",
    text: "Rewrote our 14 microservices back into a modular monolith this weekend. Cold starts dropped from 1.4s to 40ms, CI pipeline runs in 90 seconds instead of 14 minutes. Stop distributing things before you have team silos.",
    linkPreview: {
      domain: "github.com/elena/monolith",
      title: "Modular Go monolith migration architecture notes",
    },
    defaultAngle: "Share personal counter-example",
    angles: [
      "Share personal counter-example",
      "Ask about deployment blast radius",
      "Agree on operational tax",
    ],
    replies: {
      "Share personal counter-example":
        "Most teams pay a 30% latency tax and infinite debugging overhead just to simulate Amazon's org chart with 4 engineers. Modular boundaries inside one repo win every time.",
      "Ask about deployment blast radius":
        "How are you isolating worker failures now—in-process queues or separate systemd boundaries?",
      "Agree on operational tax":
        "100%. Distributed tracing tools are mostly compensation for premature network hops.",
    },
  },
  {
    id: "ai-slop-critique",
    category: "Creator Voice",
    author: {
      name: "Devon Chen",
      handle: "@devon_growth",
      avatar: "D",
      color: "#d97706",
      verified: true,
    },
    time: "3h",
    text: "Can we please ban comments that start with 'Fascinating perspective!' or 'This is a game-changer'? You can spot a ChatGPT bot reply from 3 miles away. It completely kills the urge to reply to your own post.",
    defaultAngle: "Highlight specific peer tone",
    angles: [
      "Highlight specific peer tone",
      "Call out em dash tell",
      "Suggest manual friction",
    ],
    replies: {
      "Highlight specific peer tone":
        "The dead giveaway is unconditional praise with zero friction. Real peers disagree, ask for numbers, or bring a concrete war story.",
      "Call out em dash tell":
        "Also the classic double em dash sandwich. If a reply sounds like an earnest marketing brochure, it gets muted immediately.",
      "Suggest manual friction":
        "If you can't be bothered to write two genuine sentences, you don't deserve the profile click.",
    },
  },
];

export function InteractiveDemo() {
  const [selectedPreset, setSelectedPreset] = useState<TweetPreset>(PRESETS[0]);
  const [activeAngle, setActiveAngle] = useState<string>(PRESETS[0].defaultAngle);
  const [customAngle, setCustomAngle] = useState<string>("");
  const [style, setStyle] = useState<"Plain" | "Sharp" | "Expert">("Plain");
  const [length, setLength] = useState<"Short" | "Medium" | "Long">("Short");
  const [tone, setTone] = useState<"Casual" | "Warm" | "Witty" | "Direct">("Casual");
  const [isDrafting, setIsDrafting] = useState<boolean>(false);
  const [currentDraft, setCurrentDraft] = useState<string>(
    PRESETS[0].replies[PRESETS[0].defaultAngle]
  );
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Trigger simulated drafting effect
  const handleTriggerDraft = (angle: string, newLength = length, newStyle = style) => {
    setIsDrafting(true);
    setActiveAngle(angle);

    setTimeout(() => {
      let baseReply = selectedPreset.replies[angle] || selectedPreset.replies[selectedPreset.defaultAngle];

      if (newLength === "Short") {
        baseReply = baseReply.split(". ")[0] + ".";
      } else if (newLength === "Long") {
        baseReply = baseReply + " The difference between momentum and stalled growth is simply conviction in your customer segment.";
      }

      if (newStyle === "Sharp") {
        baseReply = baseReply.replace("The day we stopped", "Never apologize for").replace("100%.", "Unpopular truth:");
      }

      setCurrentDraft(baseReply);
      setIsDrafting(false);
    }, 420);
  };

  const handlePresetChange = (preset: TweetPreset) => {
    setSelectedPreset(preset);
    setActiveAngle(preset.defaultAngle);
    setCustomAngle("");
    setIsDrafting(true);
    setTimeout(() => {
      setCurrentDraft(preset.replies[preset.defaultAngle]);
      setIsDrafting(false);
    }, 350);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    setToastMessage("Inserted directly into X reply composer");
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRefine = (action: string) => {
    setIsDrafting(true);
    setTimeout(() => {
      if (action === "shorter") {
        setCurrentDraft(currentDraft.split(" ").slice(0, 14).join(" ") + ".");
      } else if (action === "humanize") {
        setCurrentDraft("Honestly, " + currentDraft.charAt(0).toLowerCase() + currentDraft.slice(1));
      } else if (action === "humor") {
        setCurrentDraft(currentDraft + " (Learned this the hard way with 3 angry Slack notifications).");
      } else if (action === "assertive") {
        setCurrentDraft(currentDraft.replace("Most teams", "Every single team").replace("Did you see", "The only metric that matters is"));
      }
      setIsDrafting(false);
    }, 300);
  };

  const charCount = currentDraft.length;
  const maxChars = 280;
  const ringProgress = Math.min(charCount / maxChars, 1) * 47.12;

  return (
    <div id="demo" className="relative scroll-mt-24">
      {/* Floating Simulated Extension Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-[10px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2 shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-md animate-in fade-in slide-in-from-top-3">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Preset Scenario Selector */}
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div>
          <span className="text-xs font-mono text-[var(--muted)] uppercase tracking-wider">
            Live interactive engine
          </span>
          <h3 className="font-display text-xl font-bold text-[var(--fg)] tracking-tight mt-0.5">
            Test the anti-slop sidepanel directly in your browser
          </h3>
        </div>

        <div className="seg grid-cols-3 max-w-md w-full sm:w-auto">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetChange(preset)}
              data-active={selectedPreset.id === preset.id}
              className="seg-btn interactive-btn px-3 py-1.5 text-xs text-center"
            >
              {preset.category}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Split: Realistic X Post vs OneReply Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Authentic X Post Card */}
        <div className="lg:col-span-5 craft-frame frame-master">
          <div className="craft-inner p-5 space-y-4">
            {/* Header / Author */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0 border border-white/20 shadow-inner"
                  style={{ backgroundColor: selectedPreset.author.color }}
                >
                  {selectedPreset.author.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-[var(--fg)] tracking-tight">
                      {selectedPreset.author.name}
                    </span>
                    {selectedPreset.author.verified && (
                      <span className="text-[#1d9bf0] text-xs">✓</span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--faint)] font-mono">
                    {selectedPreset.author.handle} · {selectedPreset.time}
                  </span>
                </div>
              </div>

              {/* X Logo */}
              <svg className="w-4 h-4 text-[var(--muted)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </div>

            {/* Post Text */}
            <p className="text-sm text-[var(--fg)] leading-relaxed">
              {selectedPreset.text}
            </p>

            {/* Optional Link Preview */}
            {selectedPreset.linkPreview && (
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex items-center justify-between text-xs">
                <div className="min-w-0 pr-3">
                  <span className="font-mono text-[10px] text-[var(--accent)] font-semibold block truncate">
                    {selectedPreset.linkPreview.domain}
                  </span>
                  <span className="text-[var(--muted-strong)] text-xs truncate block mt-0.5">
                    {selectedPreset.linkPreview.title}
                  </span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              </div>
            )}

            {/* Simulated X Engagement Bar */}
            <div className="pt-2 hairline-t flex items-center justify-between text-[var(--faint)] text-xs px-1">
              <span className="flex items-center gap-1.5 hover:text-sky-400 cursor-pointer transition-colors">
                <MessageCircle className="w-3.5 h-3.5" /> 84
              </span>
              <span className="flex items-center gap-1.5 hover:text-emerald-400 cursor-pointer transition-colors">
                <Repeat2 className="w-3.5 h-3.5" /> 29
              </span>
              <span className="flex items-center gap-1.5 hover:text-rose-400 cursor-pointer transition-colors">
                <Heart className="w-3.5 h-3.5" /> 342
              </span>
              <span className="flex items-center gap-1.5 hover:text-amber-400 cursor-pointer transition-colors">
                <Bookmark className="w-3.5 h-3.5" /> 58
              </span>
              <Share className="w-3.5 h-3.5 cursor-pointer hover:text-white transition-colors" />
            </div>

            {/* Context Extraction Status */}
            <div className="p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-300 font-medium text-[11.5px]">
                  Thread context & premise extracted
                </span>
              </div>
              <span className="badge-good px-2 py-0.5 text-[9.5px]">
                High fit
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: OneReply Sidepanel Interface */}
        <div className="lg:col-span-7 craft-frame frame-master">
          <div className="craft-inner p-5 space-y-4">
            {/* Side Panel Header */}
            <div className="flex items-center justify-between pb-3 hairline-b">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-[7px] bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white">
                  1R
                </div>
                <div>
                  <span className="text-xs font-bold text-[var(--fg)] tracking-tight">
                    OneReply Side Panel
                  </span>
                  <span className="text-[10.5px] text-[var(--faint)] block">
                    Active draft for {selectedPreset.author.handle}
                  </span>
                </div>
              </div>

              {/* Dials Pill */}
              <div className="pill px-2.5 py-1 rounded-[8px] text-[11px] font-mono text-[var(--muted-strong)] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-strong)]" />
                <span>{style} · {length} · {tone}</span>
              </div>
            </div>

            {/* Dial Segment Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {/* Style Dial */}
              <div className="space-y-1">
                <label className="text-[10.5px] font-medium text-[var(--muted)]">Style</label>
                <div className="seg grid-cols-3">
                  {(["Plain", "Sharp", "Expert"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setStyle(s);
                        handleTriggerDraft(activeAngle, length, s);
                      }}
                      data-active={style === s}
                      className="seg-btn interactive-btn py-1 text-[11px] text-center"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Length Dial */}
              <div className="space-y-1">
                <label className="text-[10.5px] font-medium text-[var(--muted)]">Length</label>
                <div className="seg grid-cols-3">
                  {(["Short", "Medium", "Long"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        setLength(l);
                        handleTriggerDraft(activeAngle, l, style);
                      }}
                      data-active={length === l}
                      className="seg-btn interactive-btn py-1 text-[11px] text-center"
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tone Dial */}
              <div className="space-y-1">
                <label className="text-[10.5px] font-medium text-[var(--muted)]">Tone</label>
                <div className="seg grid-cols-2">
                  {(["Casual", "Direct"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      data-active={tone === t}
                      className="seg-btn interactive-btn py-1 text-[11px] text-center"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Angle Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[10.5px] font-medium text-[var(--muted)]">
                Angle steering chips (click to redraft)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedPreset.angles.map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => handleTriggerDraft(angle)}
                    className={`interactive-btn px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                      activeAngle === angle
                        ? "border border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent)] font-semibold"
                        : "border border-[var(--border)] bg-[var(--pill-bg)] text-[var(--muted-strong)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {angle}
                  </button>
                ))}
              </div>
            </div>

            {/* Draft Canvas Area */}
            <div className="craft-frame frame-card relative">
              <div className="craft-inner p-4 space-y-3">
                {/* Draft Header: To handle + char counter ring */}
                <div className="flex items-center justify-between text-xs pb-2 hairline-b">
                  <div className="flex items-center gap-1.5 font-medium">
                    <span className="text-[var(--faint)]">To</span>
                    <span className="text-[var(--accent)] font-semibold">
                      {selectedPreset.author.handle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] font-mono text-[var(--good)]">
                      Peer voice active
                    </span>
                    <div className="flex items-center gap-1" title="Character count">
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
                        {charCount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Main Text Output */}
                <div className="min-h-[88px] relative flex flex-col justify-center">
                  {isDrafting ? (
                    <div className="space-y-2 animate-pulse py-2">
                      <div className="h-3.5 bg-indigo-500/20 rounded w-3/4" />
                      <div className="h-3.5 bg-indigo-500/15 rounded w-full" />
                      <div className="h-3.5 bg-indigo-500/10 rounded w-2/3" />
                      <div className="text-[11px] font-mono text-[var(--accent)] mt-2">
                        Calibrating room vibe & anti-slop linter...
                      </div>
                    </div>
                  ) : (
                    <p className="text-[14px] leading-relaxed text-[var(--fg)] font-sans select-text">
                      {currentDraft}
                    </p>
                  )}
                </div>

                {/* Refinement Chips */}
                <div className="pt-2 hairline-t flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[10px] text-[var(--faint)] font-mono uppercase tracking-wider shrink-0 mr-1">
                    Refine:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRefine("shorter")}
                    className="refine-chip interactive-btn px-2 py-0.5 rounded-full text-[11px] shrink-0"
                  >
                    Shorter
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRefine("humanize")}
                    className="refine-chip interactive-btn px-2 py-0.5 rounded-full text-[11px] shrink-0"
                  >
                    Humanize
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRefine("humor")}
                    className="refine-chip interactive-btn px-2 py-0.5 rounded-full text-[11px] shrink-0"
                  >
                    Add humor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRefine("assertive")}
                    className="refine-chip interactive-btn px-2 py-0.5 rounded-full text-[11px] shrink-0"
                  >
                    Assertive
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Action Dock: Insert, Copy, Regenerate */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleInsert}
                className="btn-primary interactive-btn flex-1 h-10 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Insert into reply</span>
                <kbd className="keycap">⌘↵</kbd>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                title="Copy draft"
                className="tile interactive-btn w-10 h-10 rounded-xl shrink-0 cursor-pointer text-[var(--muted-strong)] hover:text-white"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => handleTriggerDraft(activeAngle)}
                title="Regenerate draft"
                className="tile interactive-btn w-10 h-10 rounded-xl shrink-0 cursor-pointer text-[var(--muted-strong)] hover:text-white"
              >
                <RefreshCw className={`w-4 h-4 ${isDrafting ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
