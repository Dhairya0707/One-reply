"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { ArrowRight, Chrome, Menu, X, Sparkles } from "lucide-react";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-4 z-50 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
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

          {/* Navigation Anchors (Desktop) */}
          <nav className="hidden md:flex items-center gap-5 text-[12.5px] font-medium text-[var(--muted)]">
            <a
              href="#demo"
              className="hover:text-[var(--fg)] transition-colors"
            >
              Sidepanel Twin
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
          <div className="flex items-center gap-2">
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
                className="btn-primary interactive-btn h-8 px-3 rounded-[9px] text-[11.5px] font-semibold hidden sm:flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Chrome className="w-3.5 h-3.5" />
                <span>Add to Chrome</span>
              </a>
            </SignedOut>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="tile md:hidden w-8 h-8 rounded-[8px] text-[var(--muted)] cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileOpen && (
          <div className="md:hidden px-4 py-3 hairline-t space-y-2 bg-[var(--sheet-bg)]/95 backdrop-blur-xl animate-in slide-in-from-top-2">
            <nav className="flex flex-col gap-2 text-xs font-medium text-[var(--muted-strong)]">
              <a
                href="#demo"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                Sidepanel Twin
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                How it works
              </a>
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                Features
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                Pricing
              </a>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors text-indigo-300 font-semibold"
              >
                Control Plane Dashboard
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
