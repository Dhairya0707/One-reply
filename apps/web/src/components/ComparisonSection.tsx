"use client";

import React from "react";
import { XCircle, CheckCircle2 } from "lucide-react";

export function ComparisonSection() {
  return (
    <section className="py-16 sm:py-20 scroll-mt-20 w-full">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="tag font-mono text-[10.5px]">Anti-slop Standard</span>
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--fg)] mt-3 leading-tight">
          Why generic AI replies damage your reputation on X
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-2 leading-relaxed">
          X creators spot ChatGPT bots in seconds. OneReply produces drafts that sound like a thoughtful peer.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-7 w-full items-stretch">
        {/* Left: Generic AI Tool */}
        <div className="craft-frame frame-master">
          <div className="craft-inner p-7 sm:p-8 space-y-6 border-rose-500/25 bg-rose-500/[0.02] flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3.5 hairline-b">
                <div className="flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-400" />
                  <span className="font-display font-bold text-sm text-rose-300">
                    Generic AI Writing Extensions
                  </span>
                </div>
                <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
                  Gets muted on X
                </span>
              </div>

              {/* Typical Slop Sample */}
              <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 font-sans text-xs sm:text-[12.5px] text-rose-200/90 leading-relaxed italic">
                "Fascinating perspective! It is truly a game-changer how modern teams streamline workflows, especially when leveraging cutting-edge architectures. What are your key takeaways moving forward? 🚀🔥 #TechGrowth"
              </div>

              <ul className="space-y-3 text-xs sm:text-[13px] text-[var(--muted)] pt-1">
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold">✕</span>
                  <span>Starts with patronizing praise like "Fascinating perspective!"</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold">✕</span>
                  <span>Riddled with em dashes, fire emojis, and marketing buzzwords</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold">✕</span>
                  <span>Asks shallow counter-questions that authors ignore</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold">✕</span>
                  <span>Ignores links, quoted threads, and actual code context</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 hairline-t text-[11px] font-mono text-rose-400/80">
              Result: Creators mute your handle and algorithms drop your visibility.
            </div>
          </div>
        </div>

        {/* Right: OneReply */}
        <div className="craft-frame frame-master">
          <div className="craft-inner p-7 sm:p-8 space-y-6 border-emerald-500/25 bg-emerald-500/[0.02] flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3.5 hairline-b">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-display font-bold text-sm text-emerald-300">
                    OneReply Companion
                  </span>
                </div>
                <span className="badge-good px-2.5 py-0.5 text-[10px]">
                  Peer Approved
                </span>
              </div>

              {/* Genuine OneReply Output */}
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 font-sans text-xs sm:text-[12.5px] text-emerald-200/90 leading-relaxed">
                "Cold starts on serverless were adding 300ms to every checkout query for us. Moving to a single $40 Hetzner box cut latency by 80% without touching client code."
              </div>

              <ul className="space-y-3 text-xs sm:text-[13px] text-[var(--muted-strong)] pt-1">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Speaks with genuine operator tone, hard numbers, and war stories</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Strict anti-AI linter purges em dashes and corporate clichés</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Hooks directly into linked blogs, code repositories, and media</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Preserves your personal vocabulary and sentence length</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 hairline-t text-[11px] font-mono text-emerald-400/90">
              Result: Post authors reply back, follow you, and engage in real DMs.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
