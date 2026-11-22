"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Sparkles, ArrowRight } from "lucide-react";

export function PricingSection() {
  const [annual, setAnnual] = useState<boolean>(true);

  return (
    <section id="pricing" className="py-20 scroll-mt-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
          Transparent pricing
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mt-2">
          Start free. Upgrade when your replies get traction.
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-3 leading-relaxed">
          No credit card required to start drafting. 20 free daily replies forever.
        </p>

        {/* Annual / Monthly Toggle */}
        <div className="mt-6 inline-flex items-center gap-2 p-1 rounded-full border border-[var(--border)] bg-[var(--soft-bg)] text-xs">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              !annual
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold"
                : "text-[var(--muted)] hover:text-white"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all cursor-pointer ${
              annual
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold"
                : "text-[var(--muted)] hover:text-white"
            }`}
          >
            <span>Annual</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded-full font-mono">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
        {/* Tier 1: Free */}
        <div className="craft-frame frame-master">
          <div className="craft-inner p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between pb-3 hairline-b">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--fg)]">
                    Free Tier
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    For founders and indie hackers exploring X
                  </p>
                </div>
                <span className="tag font-mono text-[10px] uppercase">Free forever</span>
              </div>

              <div className="mt-5">
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-[var(--fg)]">$0</span>
                  <span className="text-xs text-[var(--muted)] font-mono">/ month</span>
                </div>
                <p className="text-xs text-[var(--faint)] mt-1 font-mono">
                  20 free replies replenished every midnight UTC
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-xs text-[var(--muted-strong)]">
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>20 AI drafts daily</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Chrome side panel extension with ⌘↵ shortcut</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Standard voice calibration (up to 15 posts)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Strict anti-AI linter (zero em dashes)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Link preview and quote-tweet context parsing</span>
                </li>
              </ul>
            </div>

            <Link
              href="/dashboard"
              className="btn-ghost interactive-btn w-full h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <span>Get started free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Tier 2: Pro */}
        <div className="craft-frame frame-master border-[var(--accent-border)] shadow-[0_20px_50px_rgba(79,70,229,0.15)]">
          <div className="craft-inner p-7 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex items-center justify-between pb-3 hairline-b">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--fg)] flex items-center gap-2">
                    <span>OneReply Pro</span>
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    For active creators, executives and high-growth accounts
                  </p>
                </div>
                <span className="badge-good px-2.5 py-0.5 text-[10px] font-mono">
                  Recommended
                </span>
              </div>

              <div className="mt-5">
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-[var(--fg)]">
                    {annual ? "$15" : "$19"}
                  </span>
                  <span className="text-xs text-[var(--muted)] font-mono">/ month</span>
                </div>
                <p className="text-xs text-[var(--faint)] mt-1 font-mono">
                  {annual ? "Billed annually ($180/yr)" : "Billed monthly"}
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-xs text-[var(--fg)]">
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="font-semibold">Unlimited daily replies</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Full dual-track stylometric modeling (40 posts + 50 replies)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Custom instructions & account-level avoid-lists</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Priority low-latency inference (&lt; 400ms)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Contrarian & question strategy archetypes</span>
                </li>
              </ul>
            </div>

            <Link
              href="/dashboard"
              className="btn-primary interactive-btn w-full h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
            >
              <span>Upgrade to Pro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
