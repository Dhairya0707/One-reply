"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Check,
  ExternalLink,
  MessageCircle,
  Repeat2,
  Heart,
  Bookmark,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Zap,
  Sliders,
  Copy,
} from "lucide-react";
import { useShortcutLabels } from "@/lib/platform";

export function HeroShowcase() {
  const { insert } = useShortcutLabels();
  const [mode, setMode] = useState<"onereply" | "slop">("onereply");
  const [activeStyle, setActiveStyle] = useState<"Plain" | "Sharp" | "Expert">("Plain");
  const [activeLength, setActiveLength] = useState<"Short" | "Medium">("Short");
  const [inserted, setInserted] = useState(false);
  const [copied, setCopied] = useState(false);

  const oneReplyVariations: Record<string, { text: string; breakdown: { highlight: string; label: string }[] }> = {
    "Plain-Short": {
      text: "The day we had zero signups for 3 weeks after launch. We killed our roadmap and spent 4 hours a day on cold X DMs instead.",
      breakdown: [
        { highlight: "zero signups for 3 weeks", label: "Concrete metric" },
        { highlight: "killed our roadmap", label: "Direct operator stance" },
      ],
    },
    "Plain-Medium": {
      text: "The day we had zero signups for 3 weeks after launch. We killed our roadmap and spent 4 hours a day on cold X DMs instead. First 10 paying customers came from 1-on-1 conversations, not product polish.",
      breakdown: [
        { highlight: "zero signups for 3 weeks", label: "Concrete metric" },
        { highlight: "First 10 paying customers", label: "Hard outcome" },
      ],
    },
    "Sharp-Short": {
      text: "Writing code is founder procrastination. If you cannot sell a raw Google Doc over DMs, building another feature will not save you.",
      breakdown: [
        { highlight: "founder procrastination", label: "Pattern interrupt" },
        { highlight: "sell a raw Google Doc", label: "Practical proof" },
      ],
    },
    "Sharp-Medium": {
      text: "Writing code is founder procrastination. If you cannot sell a raw Google Doc over DMs, building another feature will not save you. Real distribution starts when you embrace manual embarrassment.",
      breakdown: [
        { highlight: "founder procrastination", label: "Pattern interrupt" },
        { highlight: "manual embarrassment", label: "Peer reality" },
      ],
    },
    "Expert-Short": {
      text: "CAC was 4x our monthly ARPU until we shifted from generic inbound to peer founder threads on X. Distribution is an engineering problem.",
      breakdown: [
        { highlight: "CAC was 4x ARPU", label: "Unit economics" },
        { highlight: "engineering problem", label: "Analytical thesis" },
      ],
    },
    "Expert-Medium": {
      text: "CAC was 4x our monthly ARPU until we shifted from generic inbound to peer founder threads on X. Distribution is an engineering problem; if your unit economics rely on virality, you have no business model.",
      breakdown: [
        { highlight: "CAC was 4x ARPU", label: "Unit economics" },
        { highlight: "rely on virality", label: "Flaw identification" },
      ],
    },
  };

  const key = `${activeStyle}-${activeLength}`;
  const currentVariant = oneReplyVariations[key];
  const charCount = mode === "onereply" ? currentVariant.text.length : 194;
  const ringProgress = Math.min(charCount / 280, 1) * 47.12;

  const handleInsert = () => {
    setInserted(true);
    setTimeout(() => setInserted(false), 2400);
  };

  const handleCopy = () => {
    const textToCopy = mode === "onereply" 
      ? currentVariant.text 
      : "Fascinating perspective! It is truly a game-changer how modern teams streamline workflows — especially when leveraging cutting-edge architectures. What are your key takeaways moving forward? 🚀🔥 #TechGrowth";
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative w-full mt-10 mb-16">
      {/* Specular Radial Horizon Glow */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 -z-10 w-[960px] h-[400px] pointer-events-none rounded-full bg-gradient-to-b from-indigo-500/20 via-indigo-600/10 to-transparent blur-[140px] opacity-80"
        aria-hidden="true"
      />

      {/* Mode Comparison Switcher Pill */}
      <div className="flex items-center justify-center mb-5">
        <div className="p-1 rounded-full border border-[var(--border)] bg-[var(--frame-bg)] backdrop-blur-xl shadow-lg flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("onereply")}
            className={`px-4 py-1.5 rounded-full flex items-center gap-2 transition-all cursor-pointer ${
              mode === "onereply"
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold shadow-[0_2px_12px_rgba(79,70,229,0.4)]"
                : "text-[var(--muted)] hover:text-white"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>OneReply Operator Mode</span>
            <span className="badge-good px-1.5 py-0.2 text-[9px]">High Signal</span>
          </button>

          <button
            type="button"
            onClick={() => setMode("slop")}
            className={`px-4 py-1.5 rounded-full flex items-center gap-2 transition-all cursor-pointer ${
              mode === "slop"
                ? "bg-rose-500/20 text-rose-300 font-semibold border border-rose-500/30 shadow-[0_2px_12px_rgba(244,63,94,0.3)]"
                : "text-[var(--muted)] hover:text-rose-400"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Generic ChatGPT Bot Mode</span>
            <span className="text-[9px] font-mono text-rose-400 bg-rose-500/10 px-1.5 py-0.2 rounded-full border border-rose-500/20">
              Slop
            </span>
          </button>
        </div>
      </div>

      {/* Hardware Frame Container */}
      <div className="craft-frame frame-master border-[var(--border-strong)] shadow-[0_32px_96px_-24px_rgba(0,0,0,0.85)] w-full">
        <div className="craft-inner p-4 sm:p-6 lg:p-7 bg-[var(--inner-bg)]/95 backdrop-blur-2xl">
          {/* Chrome Top Toolbar */}
          <div className="flex items-center justify-between pb-3.5 hairline-b gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
              </div>
              <div className="pill px-3 py-1 rounded-[7px] text-[11px] font-mono text-[var(--faint)] ml-2 flex items-center gap-2">
                <span className="text-zinc-600">https://</span>
                <span className="text-[var(--fg)]">x.com/arvidkahl/status/1892384</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="badge-good px-2.5 py-0.5 text-[10px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
                Side Panel Synced
              </span>
            </div>
          </div>

          {/* Two-Column Studio Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 items-stretch">
            {/* Left Column (5 cols): Active Tweet on X */}
            <div className="lg:col-span-5 p-5 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex flex-col justify-between space-y-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shadow-inner">
                      A
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[var(--fg)]">Arvid Kahl</span>
                        <span className="text-sky-400 text-[10.5px]">✓</span>
                      </div>
                      <span className="text-[10.5px] font-mono text-[var(--faint)]">@arvidkahl · 18m</span>
                    </div>
                  </div>
                  <span className="tag font-mono text-[10px]">Active Thread</span>
                </div>

                <p className="text-[13px] text-[var(--fg)] leading-relaxed">
                  Most founders spend 6 months polishing features before talking to 5 real buyers. What was the exact moment you realized you had to kill the roadmap and switch to manual distribution?
                </p>

                {/* Sub context extracted pill */}
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] flex items-center justify-between text-[11px]">
                  <span className="text-[var(--muted)] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    Thread Sentiment: Operator War Stories
                  </span>
                  <span className="font-mono text-[10px] text-[var(--faint)]">89 replies</span>
                </div>
              </div>

              {/* Engagement counts */}
              <div className="pt-3 hairline-t flex items-center justify-between text-[11px] text-[var(--faint)]">
                <span className="flex items-center gap-1.5 hover:text-sky-400 transition-colors">
                  <MessageCircle className="w-3.5 h-3.5" /> 89
                </span>
                <span className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
                  <Repeat2 className="w-3.5 h-3.5" /> 34
                </span>
                <span className="flex items-center gap-1.5 hover:text-rose-400 transition-colors">
                  <Heart className="w-3.5 h-3.5" /> 412
                </span>
                <span className="flex items-center gap-1.5 hover:text-indigo-400 transition-colors">
                  <Bookmark className="w-3.5 h-3.5" /> 68
                </span>
              </div>
            </div>

            {/* Right Column (7 cols): Live Sidepanel Draft Box */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-4 p-5 rounded-xl border border-[var(--border)] bg-[var(--frame-bg)]">
              {/* Dial segment controls */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-mono text-[var(--faint)] uppercase">Style:</span>
                  <div className="seg seg-xs grid-cols-3">
                    {(["Plain", "Sharp", "Expert"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setActiveStyle(s)}
                        data-active={activeStyle === s && mode === "onereply"}
                        className="seg-btn interactive-btn px-2.5 py-0.5 text-[11px] text-center"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-mono text-[var(--faint)] uppercase">Length:</span>
                  <div className="seg seg-xs grid-cols-2">
                    {(["Short", "Medium"] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setActiveLength(l)}
                        data-active={activeLength === l && mode === "onereply"}
                        className="seg-btn interactive-btn px-2.5 py-0.5 text-[11px] text-center"
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Draft Box with Status */}
              <div className={`craft-frame frame-card relative flex-1 ${mode === "slop" ? "border-rose-500/35 bg-rose-500/[0.03]" : ""}`}>
                <div className="craft-inner p-4 sm:p-5 flex flex-col justify-between h-full space-y-3.5">
                  <div className="flex items-center justify-between text-xs pb-2 hairline-b">
                    <span className="text-[11px] font-mono text-[var(--accent)] font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-strong)]" />
                      Draft for @arvidkahl
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-[var(--faint)]">
                        {mode === "onereply" ? "180ms latency" : "4.2s API wait"}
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
                            stroke={mode === "slop" ? "#f43f5e" : "var(--accent-strong)"}
                            strokeWidth="2.2"
                            strokeDasharray="47.12"
                            strokeDashoffset={47.12 - ringProgress}
                            strokeLinecap="round"
                            className="transition-all duration-300"
                          />
                        </svg>
                        <span className="font-mono text-[11px] text-[var(--muted)]">{charCount}/280</span>
                      </div>
                    </div>
                  </div>

                  {/* Main Draft Content */}
                  {mode === "onereply" ? (
                    <div className="space-y-3">
                      <p className="text-[13.5px] leading-relaxed font-sans text-[var(--fg)]">
                        {currentVariant.text}
                      </p>
                      {/* Stylometric Token Breakdown */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {currentVariant.breakdown.map((item, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-300 text-[10.5px] font-mono"
                          >
                            <span className="w-1 h-1 rounded-full bg-emerald-400" />
                            <span>"{item.highlight}": {item.label}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-[13px] leading-relaxed font-sans text-rose-200/95 italic bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
                        <span className="bg-rose-500/30 px-1 py-0.5 rounded text-rose-100 font-normal not-italic underline decoration-rose-400">
                          Fascinating perspective!
                        </span>{" "}
                        It is truly a{" "}
                        <span className="bg-rose-500/30 px-1 py-0.5 rounded text-rose-100 font-normal not-italic underline decoration-rose-400">
                          game-changer
                        </span>{" "}
                        how modern teams streamline workflows{" "}
                        <span className="bg-rose-500/40 px-1 py-0.5 rounded text-rose-100 font-semibold not-italic">
                          — especially
                        </span>{" "}
                        when leveraging cutting-edge architectures.{" "}
                        <span className="bg-rose-500/30 px-1 py-0.5 rounded text-rose-100 font-normal not-italic underline decoration-rose-400">
                          What are your key takeaways moving forward? 🚀🔥 #TechGrowth
                        </span>
                      </p>
                      {/* Flagged AI Tells */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 text-[10.5px] font-mono">
                          <XCircle className="w-3 h-3 text-rose-400" /> Em dash tell detected
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 text-[10.5px] font-mono">
                          <XCircle className="w-3 h-3 text-rose-400" /> Generic praise opening
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 text-[10.5px] font-mono">
                          <XCircle className="w-3 h-3 text-rose-400" /> Shallow counter-question
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Anti-Slop Audit Badges */}
                  <div className="pt-2.5 hairline-t flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                    {mode === "onereply" ? (
                      <>
                        <span className="text-emerald-400 flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Zero em dashes
                        </span>
                        <span className="text-emerald-400 flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Peer operator cadence
                        </span>
                        <span className="text-[var(--faint)]">Scanned in 180ms</span>
                      </>
                    ) : (
                      <>
                        <span className="text-rose-400 flex items-center gap-1 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" /> 4 AI Slop markers detected
                        </span>
                        <span className="text-rose-400 font-semibold">
                          Algorithms suppress this reply chain
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsert}
                  className="btn-primary interactive-btn flex-1 h-10 px-4 rounded-[11px] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_16px_rgba(79,70,229,0.3)]"
                >
                  {inserted ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Inserted directly into active X composer</span>
                    </>
                  ) : (
                    <>
                      <span>Insert into reply</span>
                      <kbd className="keycap">{insert}</kbd>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy draft to clipboard"
                  className="tile interactive-btn w-10 h-10 rounded-[11px] flex items-center justify-center text-[var(--muted)] hover:text-white cursor-pointer shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
