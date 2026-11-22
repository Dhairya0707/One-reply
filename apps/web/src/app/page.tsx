"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { HeroShowcase } from "@/components/HeroShowcase";
import { SidepanelDigitalTwin } from "@/components/SidepanelDigitalTwin";
import { BentoGrid } from "@/components/BentoGrid";
import { ComparisonSection } from "@/components/ComparisonSection";
import { PricingSection } from "@/components/PricingSection";
import { MicroFAQ } from "@/components/MicroFAQ";
import { BottomDock } from "@/components/BottomDock";
import { Footer } from "@/components/Footer";
import { TextShimmer } from "@/components/wensity/text-shimmer";
import {
  Chrome,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Sliders,
  ShieldCheck,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-transparent text-[var(--fg)] selection:bg-indigo-500/20 selection:text-indigo-300 relative">
      {/* Floating Island Header */}
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20 space-y-28 sm:space-y-36">
        {/* ==========================================================================
            MOVEMENT 1: COMMAND HERO (Doblique / Skimbly Cleanliness)
            ========================================================================== */}
        <section className="text-center flex flex-col items-center w-full space-y-6 pt-6 relative">
          {/* Status Pill with Wensity TextShimmer Primitive */}
          <div className="pill px-4 py-1.5 rounded-full text-xs font-medium text-[var(--muted-strong)] flex items-center gap-2 shadow-[0_4px_24px_rgba(79,70,229,0.2)] backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <TextShimmer
              text="Anti-slop reply companion for X"
              duration={2.5}
              className="text-xs font-medium text-[var(--fg)]"
            />
            <span className="text-[var(--faint)]">·</span>
            <span className="text-[var(--accent)] font-mono text-[11px]">v1.0 Live</span>
          </div>

          {/* Master Headline with Negative Display Tracking (-0.04em) & Descender-Safe Spans */}
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-[-0.04em] text-[var(--fg)] leading-[1.05] max-w-4xl">
            Your thoughts. Your voice. <br />
            <span className="inline-block pb-[0.2em] -mb-[0.2em] bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-100 bg-clip-text text-transparent drop-shadow-[0_2px_24px_rgba(129,140,248,0.35)]">
              Better replies on X.
            </span>
          </h1>

          {/* Subtitle: 2 lines max, airy, radical whitespace */}
          <p className="text-base sm:text-lg text-[var(--muted)] max-w-xl leading-relaxed">
            Sits in your Chrome side panel. Reads thread context, quoted tweets, and linked blogs to draft peer-grade replies in seconds.
          </p>

          {/* Primary Action Buttons with Tactile Top Catchlight */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full sm:w-auto">
            <a
              href="#demo"
              className="btn-primary interactive-btn h-12 px-7 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 w-full sm:w-auto cursor-pointer shadow-[0_10px_30px_rgba(79,70,229,0.3)] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Chrome className="w-4 h-4" />
              <span>Add to Chrome for Free</span>
              <kbd className="keycap ml-1 font-mono">⌘↵</kbd>
            </a>

            <a
              href="#demo"
              className="btn-ghost interactive-btn h-12 px-6 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer border border-white/[0.1] hover:border-white/[0.2]"
            >
              <span>Test Interactive Engine</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Minimal Value Proof Badges */}
          <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-5 text-xs font-mono text-[var(--faint)] pt-1">
            <span className="flex items-center gap-1.5 text-[var(--muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Zero em dashes</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1.5 text-[var(--muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Zero corporate flattery</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1.5 text-[var(--muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>20 free daily drafts</span>
            </span>
          </div>

          {/* Hero Live Chrome Side Panel Preview */}
          <HeroShowcase />
        </section>

        {/* ==========================================================================
            MOVEMENT 2: INTERACTIVE SANDBOX (THE SIDEPANEL DIGITAL TWIN)
            ========================================================================== */}
        <SidepanelDigitalTwin />

        {/* ==========================================================================
            MOVEMENT 3: WORKFLOW / HOW IT WORKS (Airy 3-Step Rhythm)
            ========================================================================== */}
        <section id="how-it-works" className="py-6 scroll-mt-20 w-full">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="tag font-mono text-[10.5px]">Native Workflow</span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] text-[var(--fg)] mt-2">
              How OneReply works on X
            </h2>
            <p className="text-sm sm:text-base text-[var(--muted)] mt-1.5 leading-relaxed">
              Zero cross-tab friction. Sits permanently accessible inside the Chrome side panel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 sm:p-7 space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="tag font-mono text-[10px]">STEP 01</span>
                  <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                    Click reply on any post
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                    OneReply extracts the author, quoted tweets, link titles, and full thread discussion in under 200ms.
                  </p>
                </div>
                <div className="pt-4 hairline-t text-[11px] font-mono text-[var(--faint)]">
                  Instant DOM listener
                </div>
              </div>
            </div>

            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 sm:p-7 space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="tag font-mono text-[10px]">STEP 02</span>
                  <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                    Calibrate angle & style
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                    Adjust length, tone, or type a custom angle. The engine drafts in your genuine stylometric voice.
                  </p>
                </div>
                <div className="pt-4 hairline-t text-[11px] font-mono text-[var(--faint)]">
                  Dual-track inference
                </div>
              </div>
            </div>

            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 sm:p-7 space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="tag font-mono text-[10px]">STEP 03</span>
                  <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                    Press ⌘↵ to insert
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                    The draft drops directly into the active X composer. 100% human review before publishing.
                  </p>
                </div>
                <div className="pt-4 hairline-t text-[11px] font-mono text-[var(--faint)]">
                  Zero auto-posting
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==========================================================================
            MOVEMENT 4: ASYMMETRIC BENTO ARCHITECTURE
            ========================================================================== */}
        <BentoGrid />

        {/* ==========================================================================
            MOVEMENT 5: ENCAPSULATED MASTER FRAME (ANTI-SLOP TERMINAL)
            ========================================================================== */}
        <ComparisonSection />

        {/* ==========================================================================
            MOVEMENT 6: TRANSPARENT PRICING (Wensity UI Radiant Split-Tone)
            ========================================================================== */}
        <PricingSection />

        {/* ==========================================================================
            MOVEMENT 7: MICRO-FAQ & TRUST
            ========================================================================== */}
        <MicroFAQ />

        {/* ==========================================================================
            FINAL CTA HORIZON BANNER (Parth Sharma Master Chassis)
            ========================================================================== */}
        <section className="craft-frame frame-master w-full">
          <div className="craft-inner p-8 sm:p-14 text-center flex flex-col items-center space-y-5 relative overflow-hidden">
            {/* Top Radial Specular Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-28 bg-indigo-500/20 blur-2xl rounded-full"
            />

            <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
              Chrome Extension Ready
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--fg)] max-w-2xl leading-tight">
              Ready to write replies people actually read and respect?
            </h2>
            <p className="text-xs sm:text-base text-[var(--muted)] max-w-xl leading-relaxed">
              Install OneReply for free. Calibrate your voice profile in 60 seconds and start participating in high-value conversations on X.
            </p>
            <div className="pt-3">
              <a
                href="#demo"
                className="btn-primary interactive-btn h-12 px-8 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer shadow-[0_12px_36px_rgba(79,70,229,0.35)]"
              >
                <Chrome className="w-4 h-4" />
                <span>Add to Chrome for Free</span>
                <kbd className="keycap ml-1">⌘↵</kbd>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Floating Bottom Dock (Action Console) */}
      <BottomDock />

      {/* Minimalist Craft Footer */}
      <Footer />
    </div>
  );
}
