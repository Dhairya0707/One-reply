"use client";

import React from "react";
import {
  Mic,
  Fingerprint,
  Layers,
  ShieldAlert,
  Zap,
  CheckCircle,
  XCircle,
  Command,
  ArrowUpRight,
} from "lucide-react";

export function BentoGrid() {
  return (
    <section id="features" className="py-20 scroll-mt-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
          Architecture & craft
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mt-2">
          Engineered to stop generic AI slop before it posts
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-3 leading-relaxed">
          Four dedicated engines working synchronously inside your browser to produce replies peers actually read and respect.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Card 1: Stylometric Voice Fingerprint (7 cols) */}
        <div className="md:col-span-7 craft-frame frame-master">
          <div className="craft-inner p-6 sm:p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="tag font-mono text-[10.5px]">01 · Voice Synthesis</span>
                <span className="badge-good px-2 py-0.5 text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
                  Dual-track model
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--fg)] tracking-tight">
                Learns your actual rhythm from genuine posts and replies
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Most AI tools ask you for a "tone prompt" like "witty founder". OneReply scans up to 40 of your original posts and 50 replies directly on X, extracting your vocabulary, punctuation habits, and cadence.
              </p>
            </div>

            {/* Micro Visualization: Voice Studio Match */}
            <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--fg)]">40</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5">Posts parsed</div>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--fg)]">50</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5">Replies parsed</div>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--good)]">98%</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5">Cadence match</div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--muted)]">Adjective density</span>
                  <span className="font-mono text-[var(--good)]">Ultra-low (0.12)</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--muted)]">Punctuation pattern</span>
                  <span className="font-mono text-[var(--accent)]">Periods · No exclamation</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Deterministic Anti-AI Linter (5 cols) */}
        <div className="md:col-span-5 craft-frame frame-master">
          <div className="craft-inner p-6 sm:p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="tag font-mono text-[10.5px]">02 · The Anti-Slop Filter</span>
                <span className="text-[10px] font-mono text-rose-400 font-medium">Zero tolerance</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--fg)] tracking-tight">
                Purges corporate AI tropes and em dashes
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                A hardcoded rule engine strips typical ChatGPT giveaways before you ever see the draft.
              </p>
            </div>

            {/* Visual Token Stripper */}
            <div className="space-y-2 text-xs font-mono">
              <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
                <span className="line-through">Fascinating perspective!</span>
                <span className="text-[10px] uppercase font-semibold text-rose-400">Blocked</span>
              </div>
              <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
                <span className="line-through">Em dashes (—)</span>
                <span className="text-[10px] uppercase font-semibold text-rose-400">Blocked</span>
              </div>
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center justify-between">
                <span>"Honestly, this broke our staging."</span>
                <span className="text-[10px] uppercase font-semibold text-emerald-400">Passed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Deep Thread & Media Context (5 cols) */}
        <div className="md:col-span-5 craft-frame frame-master">
          <div className="craft-inner p-6 sm:p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="tag font-mono text-[10.5px]">03 · Context Parser</span>
                <span className="text-[10px] font-mono text-[var(--accent)] font-medium">Deep hook</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--fg)] tracking-tight">
                Hooks into links, images, and full thread history
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Never replies to just a headline. The extension extracts quote tweets, link card titles, image OCR text, and parent thread sentiment so replies reflect the full conversation.
              </p>
            </div>

            <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Link preview cards parsed</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Quoted tweet context resolved</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Image descriptions extracted</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Ambient Chrome Flow (7 cols) */}
        <div className="md:col-span-7 craft-frame frame-master">
          <div className="craft-inner p-6 sm:p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="tag font-mono text-[10.5px]">04 · Ambient Extension Flow</span>
                <span className="text-[10px] font-mono text-[var(--fg)] font-medium">Zero context switching</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--fg)] tracking-tight">
                Lives in the Chrome side panel. 1 keystroke to insert.
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Click reply on any post on X.com. The sidepanel automatically scans context and drafts in the background. Press ⌘↵ to drop it directly into the X composer.
              </p>
            </div>

            {/* Keyboard shortcut callout */}
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <kbd className="keycap px-2.5 py-1 text-xs">⌘↵</kbd>
                <div>
                  <div className="text-xs font-semibold text-[var(--fg)]">Auto-insert shortcut</div>
                  <div className="text-[11px] text-[var(--faint)]">Inserts text & keeps focus on X</div>
                </div>
              </div>
              <span className="badge-good px-2.5 py-1 text-xs font-mono">
                0.2s latency
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
