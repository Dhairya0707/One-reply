"use client";

import React from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { ArrowRight, Chrome, Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-4 z-50 max-w-5xl mx-auto px-4 w-full">
      <div className="craft-frame frame-nav">
        <div className="craft-inner px-4 py-2.5 flex items-center justify-between gap-3">
          {/* Brand Logo & Pill */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 rounded-[8px] bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center font-mono font-bold text-white text-[12px] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_6px_rgba(79,70,229,0.35)] shrink-0 group-hover:scale-105 transition-transform">
              1R
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-[15px] tracking-tight text-[var(--fg)]">
                OneReply
              </span>
              <span className="badge-good px-2 py-0.5 text-[9.5px] font-mono font-medium">
                <span className="w-1 h-1 rounded-full bg-[var(--good)]" />
                Anti-slop
              </span>
            </div>
          </Link>

          {/* Navigation Anchors */}
          <nav className="hidden md:flex items-center gap-5 text-[12.5px] font-medium text-[var(--muted)]">
            <a
              href="#demo"
              className="hover:text-[var(--fg)] transition-colors"
            >
              Demo
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[var(--fg)] transition-colors"
            >
              How it works
            </a>
            <a
              href="#features"
              className="hover:text-[var(--fg)] transition-colors"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="hover:text-[var(--fg)] transition-colors"
            >
              Pricing
            </a>
            <Link
              href="/dashboard"
              className="hover:text-[var(--fg)] transition-colors"
            >
              Dashboard
            </Link>
          </nav>

          {/* Actions & Auth */}
          <div className="flex items-center gap-2.5">
            <SignedIn>
              <Link
                href="/dashboard"
                className="btn-primary interactive-btn h-8 px-3 rounded-[9px] text-[11.5px] font-semibold flex items-center gap-1.5"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    userButtonAvatarBox: "w-7 h-7 rounded-[8px] border border-[var(--border)]",
                  },
                }}
              />
            </SignedIn>

            <SignedOut>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="btn-ghost interactive-btn h-8 px-3 rounded-[9px] text-[11.5px] font-medium cursor-pointer"
                >
                  Sign in
                </button>
              </SignInButton>

              <a
                href="#demo"
                className="btn-primary interactive-btn h-8 px-3 rounded-[9px] text-[11.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Chrome className="w-3.5 h-3.5" />
                <span>Add to Chrome</span>
              </a>
            </SignedOut>
          </div>
        </div>
      </div>
    </header>
  );
}
