"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Sparkles,
  ArrowRight,
  Chrome,
  Zap,
  ShieldCheck,
  Sliders,
  FileCode,
  Layers,
  Infinity as InfinityIcon,
} from "lucide-react";

export function PricingSection() {
  const [annual, setAnnual] = useState<boolean>(true);

  return (
    <section id="pricing" className="py-16 sm:py-24 scroll-mt-20 w-full">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="tag font-mono text-[10.5px]">Transparent Pricing</span>
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--fg)] mt-3 leading-tight">
          Simple pricing for{" "}
          <span className="bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-100 bg-clip-text text-transparent">
            every stage.
          </span>
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-2.5 leading-relaxed">
          Start free. Upgrade when your replies earn real traction.
        </p>

        {/* Annual / Monthly Toggle */}
        <div className="mt-7 inline-flex items-center gap-1.5 p-1 rounded-full border border-white/[0.08] bg-[#0c0c0e] shadow-inner text-xs">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 rounded-full transition-all cursor-pointer ${
              !annual
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
                : "text-[var(--muted)] hover:text-white"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`px-4 py-1.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer ${
              annual
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
                : "text-[var(--muted)] hover:text-white"
            }`}
          >
            <span>Annual</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono font-medium">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* 2-Tier Pricing Cards (Wensity UI / Skimbly Split-Tone Architecture) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full items-stretch max-w-5xl mx-auto">
        {/* Tier 1: Free Tier */}
        <div className="group relative flex h-full flex-col rounded-[1.35rem] border border-white/[0.08] bg-[#09090b] p-[3px] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_8px_24px_rgba(0,0,0,0.6)] transition-all duration-300 ease-[cubic-bezier(.23,1,.32,1)] hover:border-white/[0.16] hover:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.85)]">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-white/[0.06] bg-[#0c0c0e] p-7 sm:p-8">
            {/* Specular Catchlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent)]"
            />

            <div>
              {/* Card Header */}
              <div className="flex items-center justify-between pb-4 hairline-b">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--fg)]">
                    Free Forever
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    For exploring X and dialing your voice
                  </p>
                </div>
                <span className="tag font-mono text-[10px] uppercase">
                  Free
                </span>
              </div>

              {/* Price Display */}
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--fg)] tracking-tight">
                  $0
                </span>
                <span className="text-xs text-[var(--muted)] font-mono">
                  / forever
                </span>
              </div>
              <p className="text-[11px] text-[var(--faint)] mt-1 font-mono">
                20 daily drafts replenished at midnight UTC
              </p>

              {/* Concise Feature Bullets */}
              <div className="mt-8 pt-6 hairline-t space-y-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--faint)] block">
                  Free Plan Includes
                </span>
                <ul className="space-y-3 text-xs sm:text-[13px] text-[var(--muted-strong)]">
                  <li className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>20 AI drafts daily</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>Chrome side panel with ⌘↵ insert</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>Strict anti-AI linter (zero em dashes)</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>Link preview & quote tweet context</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>Standard voice model (15 posts)</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Card CTA */}
            <div className="mt-9">
              <a
                href="#demo"
                className="btn-ghost interactive-btn w-full h-11 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer border border-white/[0.1] hover:border-white/[0.2]"
              >
                <Chrome className="w-4 h-4" />
                <span>Get Started for Free</span>
              </a>
            </div>
          </div>
        </div>

        {/* Tier 2: Pro Operator (Featured Wensity UI Radiant Gradient Card) */}
        <div className="group relative flex h-full flex-col rounded-[1.35rem] border border-indigo-500/40 bg-gradient-to-b from-indigo-500/20 via-indigo-900/10 to-transparent p-[3px] shadow-[0_0_0_1px_rgba(99,102,241,0.2),0_20px_60px_-16px_rgba(79,70,229,0.35)] transition-all duration-300 ease-[cubic-bezier(.23,1,.32,1)] hover:border-indigo-400/60 hover:shadow-[0_24px_72px_-16px_rgba(79,70,229,0.5)]">
          {/* Overlapping Pill Badge (centered on top edge) */}
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20">
            <div className="badge-good px-3.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider shadow-lg flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white border-0">
              <Sparkles className="w-3 h-3 text-indigo-200" />
              <span>Most Popular</span>
            </div>
          </div>

          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-indigo-500/25 bg-[#0c0c0e]">
            {/* Top Radiant Gradient Section */}
            <div className="relative p-7 sm:p-8 bg-gradient-to-b from-indigo-600/20 via-indigo-950/20 to-transparent pb-6">
              {/* Radial Top Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-64 h-24 bg-indigo-500/25 blur-2xl rounded-full"
              />

              {/* Specular Catchlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)]"
              />

              {/* Card Title & Sub */}
              <div className="flex items-center justify-between pb-4 hairline-b">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--fg)] flex items-center gap-2">
                    <span>Pro Operator</span>
                    <Zap className="w-4 h-4 text-indigo-400 fill-indigo-400" />
                  </h3>
                  <p className="text-xs text-indigo-200/70 mt-0.5">
                    For active founders and growth operators
                  </p>
                </div>
                <span className="pill px-2.5 py-0.5 rounded-[6px] text-[10px] font-mono text-indigo-300 border-indigo-500/30">
                  Priority Tier
                </span>
              </div>

              {/* Price Display */}
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--fg)] tracking-tight">
                  {annual ? "$15" : "$19"}
                </span>
                <span className="text-xs text-[var(--muted)] font-mono">
                  / month
                </span>
              </div>
              <p className="text-[11px] text-indigo-300/80 mt-1 font-mono">
                {annual ? "Billed annually ($180/yr) · Save 20%" : "Billed monthly · Cancel anytime"}
              </p>

              {/* Prominent High-Contrast Primary Button inside Radiant Zone */}
              <div className="mt-7">
                <Link
                  href="/dashboard"
                  className="btn-primary interactive-btn w-full h-11 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_24px_rgba(79,70,229,0.45)] hover:brightness-110"
                >
                  <span>Upgrade to Pro Operator</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Bottom Dark Section with Concise Bullets */}
            <div className="p-7 sm:p-8 pt-5 bg-[#09090b] flex-1 border-t border-white/[0.06]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--faint)] block mb-3.5">
                Pro Plan Includes
              </span>
              <ul className="space-y-3 text-xs sm:text-[13px] text-[var(--fg)]">
                <li className="flex items-center gap-2.5 font-medium">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Unlimited reply drafts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Sub-350ms high-priority inference</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Full Voice Studio & 400-char rules editor</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Deep link & GitHub repo context parsing</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span>Dual-track calibration (40 posts, 50 replies)</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
