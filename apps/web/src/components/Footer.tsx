"use client";

import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--border)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-[var(--muted)]">
        {/* Brand & System Status */}
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-[6px] bg-indigo-600 flex items-center justify-center font-mono font-bold text-white text-[9px]">
            1R
          </div>
          <span className="font-display font-semibold text-[var(--fg)]">
            OneReply
          </span>
          <span className="text-[var(--faint)]">·</span>
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-emerald-400">All systems normal</span>
          </div>
        </div>

        {/* Links */}
        <div className="flex items-center gap-6">
          <a
            href="#demo"
            className="hover:text-[var(--fg)] transition-colors"
          >
            Demo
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
          <a
            href="https://x.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--fg)] transition-colors"
          >
            Twitter / X
          </a>
        </div>

        {/* Copyright */}
        <div className="font-mono text-[11px] text-[var(--faint)]">
          © {new Date().getFullYear()} OneReply. Anti-slop craft.
        </div>
      </div>
    </footer>
  );
}
