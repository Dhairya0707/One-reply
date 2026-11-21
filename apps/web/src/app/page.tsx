"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { MascotPip } from "@/components/MascotPip";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Sliders,
  Feather,
  Copy,
  ExternalLink,
} from "lucide-react";

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"before" | "after">("after");

  return (
    <div className="flex flex-col min-h-screen bg-[#0D0E11] text-zinc-100 font-sans selection:bg-purple-600/30">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[#0D0E11]/80 border-b border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
              1R
            </div>
            <span className="font-bold text-base tracking-tight text-white">OneReply</span>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
              Copilot
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-xs text-zinc-400 hover:text-white transition-colors"
            >
              Dashboard
            </Link>
            <a
              href="#demo"
              className="text-xs text-zinc-400 hover:text-white transition-colors"
            >
              How it works
            </a>
            <SignedIn>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-lg transition-all"
              >
                Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition-all"
                >
                  Sign In
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-6 max-w-5xl mx-auto text-center flex flex-col items-center">
        {/* Pip Mascot with speech interaction */}
        <div className="mb-6">
          <MascotPip
            size={120}
            interactive={true}
            reaction="neutral"
            speechBubble="Meet Pip — your anti-slop copilot!"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Zero em dashes. Zero corporate flattery. Real peer voice.</span>
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-3xl leading-[1.12]">
          Your thoughts. Your voice. <br />
          <span className="bg-gradient-to-r from-purple-400 via-indigo-300 to-blue-400 bg-clip-text text-transparent">
            Better replies on X.
          </span>
        </h1>

        <p className="mt-6 text-base md:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          OneReply hooks into the actual premise, media, links, and thread sentiment of the tweet
          in front of you. It crafts one sharp, human reply that compels the author to write back.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center gap-4">
          <a
            href="https://chromewebstore.google.com"
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 font-semibold text-sm text-white shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 transition-all"
          >
            Install Chrome Extension
            <ExternalLink className="w-4 h-4" />
          </a>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 font-semibold text-sm text-zinc-300 flex items-center justify-center gap-2 transition-all"
          >
            Open Web Studio
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Trust Badges */}
        <div className="mt-12 flex flex-wrap justify-center items-center gap-6 text-xs text-zinc-500">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Never Auto-Posts (User in Control)
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Sub-Second Inference (Groq LPUs)
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Stylometric Voice Matching
          </span>
        </div>
      </section>

      {/* Interactive Demonstration Section */}
      <section id="demo" className="py-16 px-6 max-w-4xl mx-auto w-full">
        <div className="concentric-outer">
          <div className="concentric-inner p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-6 border-b border-zinc-800 gap-4">
              <div>
                <span className="text-[11px] font-mono text-purple-400 uppercase tracking-wider">
                  Live Demonstration
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  How OneReply Thinks Differently
                </h3>
              </div>

              {/* Toggle switch between Generic AI vs OneReply */}
              <div className="inline-flex p-1 bg-zinc-900 rounded-lg border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveTab("before")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === "before"
                      ? "bg-red-500/10 text-red-400 border border-red-500/20"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Generic AI Tools
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("after")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === "after"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  OneReply Copilot
                </button>
              </div>
            </div>

            {/* Target Tweet Simulation */}
            <div className="bg-zinc-900/60 rounded-xl p-4 border border-zinc-800 mb-6 text-left">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                  C
                </div>
                <span className="text-xs font-bold text-zinc-200">Chandu</span>
                <span className="text-xs text-zinc-500">@chanduuu_cs</span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                &ldquo;If AGI can think like a Human. What would ASI look like ?&rdquo;
              </p>
              <div className="mt-3 flex gap-2">
                <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded">
                  Question
                </span>
                <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20">
                  Target context
                </span>
              </div>
            </div>

            {/* Generated Output Comparison */}
            <div className="text-left">
              {activeTab === "before" ? (
                <div className="bg-red-950/20 border border-red-900/40 rounded-xl p-5">
                  <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wider block mb-2">
                    Generic AI (Robotic, Lecture & Em Dashes)
                  </span>
                  <p className="text-sm text-red-200/90 font-mono leading-relaxed">
                    &ldquo;Great post! ✨ It&apos;s not just about thinking faster—it&apos;s about
                    navigating a multidimensional cognitive landscape that serves as a testament
                    to human evolution. What are your thoughts on this pivotal milestone? 🚀&rdquo;
                  </p>
                  <div className="mt-3 text-xs text-red-400/80">
                    ⚠️ 4 robotic tells: hollow praise, em dash, &ldquo;not just X but Y&rdquo;,
                    unwanted counter-question.
                  </div>
                </div>
              ) : (
                <div className="bg-purple-950/20 border border-purple-900/40 rounded-xl p-5">
                  <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider block mb-2">
                    OneReply Draft (1-Beat Sharp Analogy)
                  </span>
                  <p className="text-sm text-purple-100 font-sans leading-relaxed">
                    &ldquo;Probably something we can&apos;t even simulate in our heads 💀 At that
                    point it solves problems we don&apos;t even know exist yet.&rdquo;
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-purple-400/90">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Zap className="w-3.5 h-3.5 text-yellow-400" /> Done in 0.3s
                    </span>
                    <span>·</span>
                    <span className="text-[11px] font-mono">112 / 280 chars</span>
                    <span>·</span>
                    <span className="text-[11px] font-mono text-emerald-400">Freshness: 100%</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 px-6 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            Designed Exclusively for X Conversational Culture
          </h2>
          <p className="text-sm text-zinc-400 mt-2">
            One reply that actually works is better than ten interchangeable summaries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="craft-card p-6 text-left">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Deterministic Anti-AI Law</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Regex linter rigorously purges em dashes, &ldquo;at its core&rdquo;, &ldquo;delve&rdquo;,
              and corporate buzzwords. Your replies never read like a ChatGPT draft.
            </p>
          </div>

          <div className="craft-card p-6 text-left">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
              <Feather className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Stylometric Voice Matching</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Adopt your authentic rhythm from past tweets. OneReply mirrors your sentence brevity,
              humor, and cadence without regurgitating old topics.
            </p>
          </div>

          <div className="craft-card p-6 text-left">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">1-Tap Refinements</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Instantly dial your reply shorter, punchier, witty, bolder, or softer pitch with a single
              click. Insert directly into X without copy-pasting.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-zinc-800/80 text-center text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span>© 2026 OneReply.</span>
            <span>·</span>
            <span>Crafted with Pip the Finch.</span>
          </div>
          <div className="flex gap-4">
            <Link href="/dashboard" className="hover:text-zinc-300 transition-colors">
              Dashboard
            </Link>
            <a href="https://x.com" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              X / Twitter
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
