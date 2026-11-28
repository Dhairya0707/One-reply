"use client";

import * as React from "react";
import Link from "next/link";
import { OneReplyMark } from "@/components/OneReplyMark";
import { Marker } from "@/components/wensity/marker";
import { UnderlineAnimation } from "@/components/wensity/underline-animation";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="space-y-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[var(--fg)]"
            >
              <OneReplyMark size={17} />
              <span className="font-display text-[15px] font-bold tracking-[-0.02em]">
                OneReply
              </span>
            </Link>
            <p className="text-[13.5px] text-[var(--muted-foreground)] max-w-[36ch]">
              A Chrome Side Panel reply partner for X that preserves your voice.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] text-[var(--muted-foreground)]">
            <Link href="/dashboard" className="hover:text-[var(--fg)] transition-colors">
              <UnderlineAnimation variant="slide" thickness={1}>
                Dashboard
              </UnderlineAnimation>
            </Link>
            <Link href="/privacy" className="hover:text-[var(--fg)] transition-colors">
              <UnderlineAnimation variant="slide" thickness={1}>
                Privacy
              </UnderlineAnimation>
            </Link>
            <Link href="/terms" className="hover:text-[var(--fg)] transition-colors">
              <UnderlineAnimation variant="slide" thickness={1}>
                Terms
              </UnderlineAnimation>
            </Link>
            <a
              href="mailto:support@onereply.app"
              className="hover:text-[var(--fg)] transition-colors"
            >
              <UnderlineAnimation variant="slide" thickness={1}>
                Support
              </UnderlineAnimation>
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12.5px] text-[var(--muted-foreground)]">
          <span>© {new Date().getFullYear()} OneReply. All rights reserved.</span>
          <Marker
            variant="status"
            tone="success"
            size="sm"
            label="All systems operational"
          />
        </div>
      </div>
    </footer>
  );
}
