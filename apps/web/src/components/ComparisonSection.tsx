"use client";

import React from "react";
import { XCircle, CheckCircle2 } from "lucide-react";

export function ComparisonSection() {
  return (
    <section className="py-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
          Anti-slop standard
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mt-2">
          Why generic AI replies destroy your reputation on X
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-3 leading-relaxed">
          X creators spot ChatGPT bots in seconds. OneReply produces drafts that sound like a thoughtful peer who actually read the post.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {/* Left: Generic AI Tool */}
        <div className="craft-frame frame-master">
          <div className="craft-inner p-6 space-y-5 border-rose-500/20">
            <div className="flex items-center justify-between pb-3 hairline-b">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-400" />
                <span className="font-display font-bold text-sm text-rose-300">
                  Generic AI Writing Extensions
                </span>
              </div>
              <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                Gets muted
              </span>
            </div>

            {/* Typical Slop Sample */}
            <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 font-sans text-xs text-rose-200/90 leading-relaxed italic">
              "Fascinating perspective! It's truly a game-changer how modern teams streamline workflows — especially when leveraging cutting-edge architectures. What are your key takeaways? 🚀🔥 #TechGrowth"
            </div>

            <ul className="space-y-2.5 text-xs text-[var(--muted)]">
              <li className="flex items-start gap-2">
                <span className="text-rose-400 mt-0.5">✕</span>
                <span>Starts with generic, patronizing praise ("Fascinating perspective!")</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 mt-0.5">✕</span>
                <span>Riddled with em dashes, fire emojis, and marketing buzzwords</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 mt-0.5">✕</span>
                <span>Asks shallow, generic counter-questions nobody answers</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 mt-0.5">✕</span>
                <span>Ignores links, quoted threads, and actual code context</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right: OneReply */}
        <div className="craft-frame frame-master">
          <div className="craft-inner p-6 space-y-5 border-emerald-500/20">
            <div className="flex items-center justify-between pb-3 hairline-b">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-display font-bold text-sm text-emerald-300">
                  OneReply Companion
                </span>
              </div>
              <span className="badge-good px-2 py-0.5 text-[10px]">
                Peer approved
              </span>
            </div>

            {/* Genuine OneReply Output */}
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 font-sans text-xs text-emerald-200/90 leading-relaxed">
              "Cold starts on serverless were adding 300ms to every checkout query for us. Moving to a single $40 Hetzner box cut latency by 80% without touching client code."
            </div>

            <ul className="space-y-2.5 text-xs text-[var(--muted-strong)]">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">✓</span>
                <span>Speaks with genuine operator tone, numbers, and war stories</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">✓</span>
                <span>Strict anti-AI linter purges em dashes and corporate clichés</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">✓</span>
                <span>Hooks directly into linked blogs, code repositories, and media</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">✓</span>
                <span>Respects your personal vocabulary and punctuation habits</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
