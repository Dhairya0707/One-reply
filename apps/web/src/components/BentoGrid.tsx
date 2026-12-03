"use client";

import React from "react";
import {
  Fingerprint,
  Layers,
  ShieldAlert,
  Command,
  CheckCircle,
  FileText,
  ExternalLink,
  Zap,
} from "lucide-react";
import { useShortcutLabels } from "@/lib/platform";

export function BentoGrid() {
  const { insert } = useShortcutLabels();

  return (
    <section id="features" className="py-16 sm:py-20 scroll-mt-20 w-full">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="tag font-mono text-[10.5px]">Core Architecture</span>
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--fg)] mt-3 leading-tight">
          Engineered to stop generic AI slop before it posts
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-2 leading-relaxed">
          Four dedicated engines operating synchronously inside your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        {/* Card 1: Stylometric Voice Fingerprint (7 cols) */}
        <div className="group md:col-span-7 craft-frame frame-master transition-all duration-200 ease-[cubic-bezier(.23,1,.32,1)] hover:border-white/[0.22] hover:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
          <div className="craft-inner p-6 sm:p-8 flex flex-col justify-between h-full space-y-6 transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover:-translate-y-0.5">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.25)] flex items-center justify-center shrink-0">
                  <Fingerprint className="w-5 h-5 text-indigo-400" strokeWidth={1.75} />
                </div>
                <span className="badge-good px-2.5 py-0.5 text-[10px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" />
                  Dual-Track Model
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.035em] text-[var(--fg)]">
                Learns your actual rhythm from genuine posts
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Scans up to 40 posts and 50 replies directly on X to extract vocabulary, punctuation habits, and cadence.
              </p>
            </div>

            {/* Micro Visualization: Voice Studio Match */}
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--fg)]">40</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5 font-mono">Posts parsed</div>
                </div>
                <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--fg)]">50</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5 font-mono">Replies parsed</div>
                </div>
                <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] text-center">
                  <div className="font-mono text-base font-bold text-[var(--good)]">98%</div>
                  <div className="text-[10px] text-[var(--faint)] mt-0.5 font-mono">Cadence match</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 px-1">
                <span className="text-[11px] text-[var(--muted)]">Adjective density: <strong className="text-[var(--good)] font-mono">0.12 (Ultra-low)</strong></span>
                <span className="text-[11px] text-[var(--muted)] font-mono">Periods · No exclamation</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Deterministic Anti-AI Linter (5 cols) */}
        <div className="group md:col-span-5 craft-frame frame-master transition-all duration-200 ease-[cubic-bezier(.23,1,.32,1)] hover:border-white/[0.22] hover:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
          <div className="craft-inner p-6 sm:p-8 flex flex-col justify-between h-full space-y-6 transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover:-translate-y-0.5">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.25)] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-rose-400" strokeWidth={1.75} />
                </div>
                <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20 font-semibold">
                  Zero Tolerance
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.035em] text-[var(--fg)]">
                Purges corporate AI tropes & em dashes
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Deterministic rules strip ChatGPT giveaways before drafts ever hit your screen.
              </p>
            </div>

            {/* Visual Token Stripper */}
            <div className="space-y-2 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
                <span className="line-through">Fascinating perspective!</span>
                <span className="text-[10px] uppercase font-semibold text-rose-400">Blocked</span>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
                <span className="line-through">Em dashes (—)</span>
                <span className="text-[10px] uppercase font-semibold text-rose-400">Blocked</span>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center justify-between">
                <span>"Honestly, this broke our staging."</span>
                <span className="text-[10px] uppercase font-semibold text-emerald-400">Passed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Deep Thread & Media Context (5 cols) */}
        <div className="group md:col-span-5 craft-frame frame-master transition-all duration-200 ease-[cubic-bezier(.23,1,.32,1)] hover:border-white/[0.22] hover:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
          <div className="craft-inner p-6 sm:p-8 flex flex-col justify-between h-full space-y-6 transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover:-translate-y-0.5">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.25)] flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 text-sky-400" strokeWidth={1.75} />
                </div>
                <span className="tag font-mono text-[10px]">Deep Hook</span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.035em] text-[var(--fg)]">
                Hooks into links, images & threads
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Extracts quoted tweets, linked blog articles, and parent discussions in real time.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Linked article cards parsed</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Quoted tweet context resolved</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--muted-strong)]">Thread sentiment extracted</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Ambient Chrome Flow (7 cols) */}
        <div className="group md:col-span-7 craft-frame frame-master transition-all duration-200 ease-[cubic-bezier(.23,1,.32,1)] hover:border-white/[0.22] hover:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
          <div className="craft-inner p-6 sm:p-8 flex flex-col justify-between h-full space-y-6 transition-transform duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover:-translate-y-0.5">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.25)] flex items-center justify-center shrink-0">
                  <Command className="w-5 h-5 text-indigo-400" strokeWidth={1.75} />
                </div>
                <span className="badge-good px-2.5 py-0.5 text-[10px] font-mono">
                  1 Keystroke
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.035em] text-[var(--fg)]">
                Lives in Chrome side panel. {insert} to insert.
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 leading-relaxed">
                Click reply on X. The sidepanel detects context and drafts in the background. Press {insert} to drop it into the composer.
              </p>
            </div>

            {/* Keyboard shortcut callout */}
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <kbd className="keycap px-3.5 py-1.5 text-xs font-bold font-mono">{insert}</kbd>
                <div>
                  <div className="text-xs font-semibold text-[var(--fg)]">Auto-insert shortcut</div>
                  <div className="text-[11px] text-[var(--faint)]">Drops text into active composer</div>
                </div>
              </div>
              <span className="tag font-mono text-xs">
                Zero Tab Switching
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
