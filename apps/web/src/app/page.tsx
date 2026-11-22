"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { HeroShowcase } from "@/components/HeroShowcase";
import { InteractiveDemo } from "@/components/InteractiveDemo";
import { BentoGrid } from "@/components/BentoGrid";
import { ComparisonSection } from "@/components/ComparisonSection";
import { PricingSection } from "@/components/PricingSection";
import { Footer } from "@/components/Footer";
import {
  Chrome,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Sliders,
  Terminal,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-transparent text-[var(--fg)] selection:bg-indigo-500/20 selection:text-indigo-300">
      {/* Floating Island Header */}
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 w-full pt-12 sm:pt-20 space-y-24">
        {/* ==========================================================================
            HERO SECTION
            ========================================================================== */}
        <section className="text-center flex flex-col items-center max-w-4xl mx-auto space-y-6 pt-4 relative">
          {/* Status Pill with Pulsing Dot */}
          <div className="pill px-3.5 py-1.5 rounded-full text-xs font-medium text-[var(--muted-strong)] flex items-center gap-2 shadow-[0_4px_20px_rgba(79,70,229,0.15)] backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Anti-slop reply companion for X</span>
            <span className="text-[var(--faint)]">·</span>
            <span className="text-[var(--accent)] font-mono text-[11px]">v1.0 Live</span>
          </div>

          {/* Master Headline in Cabinet Grotesk */}
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-[var(--fg)] leading-[1.08]">
            Your thoughts. Your voice. <br />
            <span className="bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-100 bg-clip-text text-transparent drop-shadow-[0_2px_24px_rgba(129,140,248,0.35)]">
              Better replies on X.
            </span>
          </h1>

          {/* Subtitle strictly following anti-slop copy rules */}
          <p className="text-base sm:text-lg text-[var(--muted)] max-w-2xl leading-relaxed">
            Stop sounding like a ChatGPT bot. OneReply sits inside your Chrome side panel, hooks into full thread sentiment and linked blogs, and drafts peer-grade responses with a single keystroke.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full sm:w-auto">
            <a
              href="#demo"
              className="btn-primary interactive-btn h-11 px-5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer shadow-[0_10px_30px_rgba(79,70,229,0.3)]"
            >
              <Chrome className="w-4 h-4" />
              <span>Add to Chrome for Free</span>
              <kbd className="keycap ml-1">⌘↵</kbd>
            </a>

            <a
              href="#demo"
              className="btn-ghost interactive-btn h-11 px-5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer"
            >
              <span>Test Interactive Engine</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Value Proof Badges */}
          <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-4 text-xs font-mono text-[var(--faint)] pt-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero em dashes</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero corporate flattery</span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>20 free daily drafts</span>
            </span>
          </div>

          {/* Hero Live Chrome Side Panel Showcase */}
          <HeroShowcase />
        </section>

        {/* ==========================================================================
            INTERACTIVE ENGINE SHOWCASE
            ========================================================================== */}
        <InteractiveDemo />

        {/* ==========================================================================
            HOW IT WORKS (PRODUCT JOURNEY)
            ========================================================================== */}
        <section id="how-it-works" className="py-16 scroll-mt-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
              Workflow
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] mt-2">
              How OneReply works on X
            </h2>
            <p className="text-sm sm:text-base text-[var(--muted)] mt-3 leading-relaxed">
              No copying and pasting across tabs. Zero friction inside your active browser session.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 space-y-3 h-full">
                <span className="tag font-mono text-[10px]">STEP 01</span>
                <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                  Click reply on any post
                </h3>
                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                  OneReply automatically extracts the author, quoted tweets, link titles, and full thread discussion in under 200ms.
                </p>
              </div>
            </div>

            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 space-y-3 h-full">
                <span className="tag font-mono text-[10px]">STEP 02</span>
                <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                  Pick an angle or dial
                </h3>
                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                  Calibrate length, style, or type your own rough angle. The engine drafts in your genuine stylometric voice.
                </p>
              </div>
            </div>

            <div className="craft-frame frame-card">
              <div className="craft-inner p-6 space-y-3 h-full">
                <span className="tag font-mono text-[10px]">STEP 03</span>
                <h3 className="font-display text-lg font-bold text-[var(--fg)]">
                  Press ⌘↵ to insert
                </h3>
                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                  The draft drops directly into the active X composer. Review, tweak if desired, and publish with confidence.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==========================================================================
            BENTO ARCHITECTURE GRID
            ========================================================================== */}
        <BentoGrid />

        {/* ==========================================================================
            COMPARISON SECTION (ANTI-SLOP)
            ========================================================================== */}
        <ComparisonSection />

        {/* ==========================================================================
            PRICING TIERS
            ========================================================================== */}
        <PricingSection />

        {/* ==========================================================================
            FINAL CTA HORIZON BANNER
            ========================================================================== */}
        <section className="craft-frame frame-master">
          <div className="craft-inner p-8 sm:p-12 text-center flex flex-col items-center space-y-5">
            <span className="badge-good px-2.5 py-0.5 text-xs font-mono">
              Chrome Extension Ready
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)] max-w-xl">
              Ready to write replies people actually read and respect?
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] max-w-lg leading-relaxed">
              Install OneReply for free. Calibrate your voice profile in 60 seconds and start participating in high-value conversations on X.
            </p>
            <div className="pt-2">
              <a
                href="#demo"
                className="btn-primary interactive-btn h-11 px-6 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Chrome className="w-4 h-4" />
                <span>Add to Chrome for Free</span>
                <kbd className="keycap">⌘↵</kbd>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Minimalist Craft Footer */}
      <Footer />
    </div>
  );
}
