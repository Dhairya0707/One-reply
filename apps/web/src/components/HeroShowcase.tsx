"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Check,
  Copy,
  RefreshCw,
  ExternalLink,
  MessageCircle,
  Repeat2,
  Heart,
  Bookmark,
  Share,
  Sliders,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export function HeroShowcase() {
  const [activeStyle, setActiveStyle] = useState<"Plain" | "Sharp" | "Expert">("Plain");
  const [activeLength, setActiveLength] = useState<"Short" | "Medium">("Short");
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [inserted, setInserted] = useState<boolean>(false);

  const replyVariations: Record<string, string> = {
    "Plain-Short":
      "The day we had zero signups for 3 weeks after launch. We killed our roadmap and spent 4 hours a day on cold X DMs instead.",
    "Plain-Medium":
      "The day we had zero signups for 3 weeks after launch. We killed our roadmap and spent 4 hours a day on cold X DMs instead. First 10 paying customers came from 1-on-1 conversations, not product polish.",
    "Sharp-Short":
      "Writing code is founder procrastination. If you can't sell a raw Google Doc over DMs, building another feature won't save you.",
    "Sharp-Medium":
      "Writing code is founder procrastination. If you can't sell a raw Google Doc over DMs, building another feature won't save you. Real distribution starts when you embrace manual embarrassment.",
    "Expert-Short":
      "CAC was 4x our monthly ARPU until we shifted from generic inbound to peer founder threads on X. Distribution is an engineering problem.",
    "Expert-Medium":
      "CAC was 4x our monthly ARPU until we shifted from generic inbound to peer founder threads on X. Distribution is an engineering problem—if your unit economics rely on virality, you don't have a business model yet.",
  };

  const key = `${activeStyle}-${activeLength}`;
  const currentText = replyVariations[key] || replyVariations["Plain-Short"];

  const handleStyleChange = (s: "Plain" | "Sharp" | "Expert") => {
    setActiveStyle(s);
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 280);
  };

  const handleLengthChange = (l: "Short" | "Medium") => {
    setActiveLength(l);
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 280);
  };

  const handleInsert = () => {
    setInserted(true);
    setTimeout(() => setInserted(false), 2500);
  };

  const charCount = currentText.length;
  const ringProgress = Math.min(charCount / 280, 1) * 47.12;

  return (
    <div className="relative w-full max-w-4xl mx-auto mt-12 mb-16">
      {/* Specular Radial Horizon Glow */}
      <div
        className="absolute -top-16 left-1/2 -translate-x-1/2 -z-10 w-[720px] h-[340px] pointer-events-none rounded-full bg-indigo-500/15 blur-[120px] opacity-75"
        aria-hidden="true"
      />

      {/* Floating Tactical Annotation Badges */}
      <div className="hidden sm:flex items-center justify-between px-6 mb-3 text-xs font-mono">
        <div className="pill px-3 py-1 rounded-full text-[11px] text-[var(--muted-strong)] flex items-center gap-2 shadow-lg backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Context Hook: 140ms</span>
          <span className="text-[var(--faint)]">·</span>
          <span className="text-emerald-400">High fit 98%</span>
        </div>

        <div className="pill px-3 py-1 rounded-full text-[11px] text-[var(--muted-strong)] flex items-center gap-2 shadow-lg backdrop-blur-md">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
          <span>Anti-AI Linter: 0 em dashes</span>
        </div>
      </div>

      {/* Main Glassmorphic Hardware Chassis */}
      <div className="craft-frame frame-master border-[var(--border-strong)] shadow-[0_32px_96px_-24px_rgba(0,0,0,0.85)]">
        <div className="craft-inner p-4 sm:p-6 bg-[var(--inner-bg)]/95 backdrop-blur-2xl">
          {/* Top Chassis Bar (Simulating Browser Context & Sidepanel Header) */}
          <div className="flex items-center justify-between pb-4 hairline-b gap-3">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white/10" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/10" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/10" />
              </div>
              <span className="text-[var(--faint)] text-xs ml-2 font-mono">x.com/post/18429184</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="badge-good px-2.5 py-0.5 text-[10px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
                Side Panel Connected
              </span>
            </div>
          </div>

          {/* Two-Pane Studio Interface */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-4 items-stretch">
            {/* Left: Active Tweet on X */}
            <div className="md:col-span-5 p-4 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shadow-inner">
                      A
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[var(--fg)]">Arvid Kahl</span>
                        <span className="text-sky-400 text-[10px]">✓</span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--faint)]">@arvidkahl · 18m</span>
                    </div>
                  </div>
                  <span className="text-xs text-[var(--faint)] font-mono">X</span>
                </div>

                <p className="text-xs text-[var(--fg)] leading-relaxed">
                  Most founders spend 6 months polishing features before talking to 5 real buyers. What was the exact moment you realized you had to kill the roadmap and switch to manual distribution?
                </p>
              </div>

              {/* Engagement counts */}
              <div className="pt-2 hairline-t flex items-center justify-between text-[10.5px] text-[var(--faint)]">
                <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> 89</span>
                <span className="flex items-center gap-1"><Repeat2 className="w-3 h-3" /> 34</span>
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> 412</span>
                <Bookmark className="w-3 h-3" />
              </div>
            </div>

            {/* Right: Live OneReply Chrome Side Panel Draft Engine */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--frame-bg)]">
              {/* Dials Bar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-mono text-[var(--faint)] uppercase">Style:</span>
                  <div className="seg seg-xs grid-cols-3">
                    {(["Plain", "Sharp", "Expert"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleStyleChange(s)}
                        data-active={activeStyle === s}
                        className="seg-btn interactive-btn px-2 py-0.5 text-[10.5px] text-center"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-mono text-[var(--faint)] uppercase">Length:</span>
                  <div className="seg seg-xs grid-cols-2">
                    {(["Short", "Medium"] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => handleLengthChange(l)}
                        data-active={activeLength === l}
                        className="seg-btn interactive-btn px-2 py-0.5 text-[10.5px] text-center"
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Draft Box with Character Ring */}
              <div className="craft-frame frame-card relative flex-1">
                <div className="craft-inner p-3.5 flex flex-col justify-between h-full space-y-2">
                  <div className="flex items-center justify-between text-xs pb-1.5 hairline-b">
                    <span className="text-[10.5px] font-mono text-[var(--accent)] font-semibold">
                      To @arvidkahl
                    </span>

                    <div className="flex items-center gap-1.5">
                      <svg className="w-3 h-3 -rotate-90" viewBox="0 0 20 20">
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
                      <span className="font-mono text-[10px] text-[var(--muted)]">{charCount}</span>
                    </div>
                  </div>

                  <div className="min-h-[56px] flex items-center">
                    {isTyping ? (
                      <div className="space-y-1.5 w-full animate-pulse">
                        <div className="h-3 bg-indigo-500/20 rounded w-3/4" />
                        <div className="h-3 bg-indigo-500/15 rounded w-5/6" />
                      </div>
                    ) : (
                      <p className="text-[12.5px] leading-relaxed text-[var(--fg)] font-sans">
                        {currentText}
                      </p>
                    )}
                  </div>

                  <div className="pt-1.5 hairline-t flex items-center justify-between text-[10px] text-[var(--faint)] font-mono">
                    <span>● Verified operator cadence</span>
                    <span>Zero AI flattery</span>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsert}
                  className="btn-primary interactive-btn flex-1 h-9 px-3 rounded-[9px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {inserted ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Inserted into composer!</span>
                    </>
                  ) : (
                    <>
                      <span>Insert into reply</span>
                      <kbd className="keycap">⌘↵</kbd>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
