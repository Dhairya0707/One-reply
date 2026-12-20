"use client";

import * as React from "react";
import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { Chrome, Sparkles } from "lucide-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { Button } from "@/components/wensity/button";

export function CtaBanner() {
  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-24 pb-12 sm:pb-16 lg:pb-24">
      <div className="craft-frame frame-master relative overflow-hidden p-[1px]">
        {/* Subtle animated conic border shimmer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[100%] motion-reduce:hidden animate-[spin_9s_linear_infinite]"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, transparent 285deg, rgba(124, 92, 255, 0.55) 330deg, transparent 360deg)",
          }}
        />

        {/* Subtle accent gradient border along the card's top edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-10 z-20 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/60 to-transparent"
        />

        <div className="craft-inner relative z-10 overflow-hidden min-h-[330px] sm:min-h-[350px] px-5 py-8 sm:px-10 sm:py-10 flex flex-col items-center justify-center text-center bg-[var(--surface)]">
          {/* Top ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[190px]"
            style={{
              background:
                "radial-gradient(ellipse 62% 55% at 50% 0%, rgba(124, 92, 255, 0.13), transparent 72%)",
            }}
          />

          {/* Desktop Miniature Hero Composition (low opacity, soft far-edge blur, never overlapping text) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden lg:block select-none overflow-hidden"
          >
            {/* Dotted SVG connector behind edges */}
            <svg
              viewBox="0 0 1120 350"
              fill="none"
              className="absolute inset-0 w-full h-full opacity-45"
              preserveAspectRatio="none"
            >
              <path
                d="M 225 175 C 380 85, 740 85, 895 175"
                stroke="var(--border)"
                strokeWidth="1.25"
                strokeDasharray="4 6"
              />
              <circle
                r="3"
                fill="var(--accent)"
                className="motion-reduce:hidden opacity-80"
              >
                <animateMotion
                  dur="6s"
                  repeatCount="indefinite"
                  path="M 225 175 C 380 85, 740 85, 895 175"
                />
              </circle>
            </svg>

            {/* Left miniature rough note card */}
            <div className="absolute left-6 xl:left-10 top-1/2 -translate-y-1/2 -rotate-2 w-[205px] rounded-xl border border-dashed border-[var(--border)] bg-[var(--inner-bg)]/80 p-3 text-left opacity-45 blur-[0.4px] [mask-image:linear-gradient(to_right,transparent,black_25%,black)]">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                <span className="size-1.5 rounded-full bg-[var(--accent)]" />
                <span>Rough note</span>
              </div>
              <p className="mt-1.5 font-hand text-[14.5px] leading-snug text-[var(--fg)]">
                same here, idempotency in pg saved me twice last month
              </p>
            </div>

            {/* Right miniature polished reply card */}
            <div className="absolute right-6 xl:right-10 top-1/2 -translate-y-1/2 rotate-[1.5deg] w-[220px] rounded-xl border border-[var(--accent)]/30 bg-[var(--inner-bg)]/80 p-3 text-left opacity-45 blur-[0.4px] [mask-image:linear-gradient(to_left,transparent,black_25%,black)]">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--fg)]">
                  OneReply
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/30 px-1.5 py-0.5 text-[9.5px] text-[var(--fg)]">
                  <Sparkles className="size-2.5 text-[var(--accent)]" />
                  In your voice
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-snug text-[var(--fg)]">
                Idempotency keys in Postgres saved me twice last month too.
              </p>
            </div>
          </div>

          {/* Central CTA Copy & Controls */}
          <div className="relative z-10 mx-auto max-w-[540px]">
            <h2
              className="text-title text-[clamp(1.7rem,3.2vw,2.45rem)] leading-[1.12] text-[var(--fg)] tracking-tight"
              style={{ textWrap: "balance" }}
            >
              Write replies that{" "}
              <span className="text-[var(--accent)]">sound like you.</span>
            </h2>

            <p className="text-body mt-3 text-[14.5px] sm:text-[15px] text-[var(--muted-strong)]">
              Free to start. 20 replies a day. You always hit send.
            </p>

            <div className="mt-5 flex flex-col items-center gap-2.5">
              <SignedOut>
                <Button
                  asChild
                  variant="default"
                  size="lg"
                  className="h-11 px-7 text-[14.5px] font-semibold shadow-md"
                >
                  <a
                    href={CHROME_WEB_STORE_URL}
                    data-placement="closing_cta"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Chrome className="size-4.5" aria-hidden="true" />
                    <span>Add to Chrome</span>
                  </a>
                </Button>
              </SignedOut>
              <SignedIn>
                <Button
                  asChild
                  variant="default"
                  size="lg"
                  className="h-11 px-7 text-[14.5px] font-semibold shadow-md"
                >
                  <Link href="/dashboard">Open Dashboard</Link>
                </Button>
              </SignedIn>

              <Link
                href="/dashboard"
                className="text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors underline underline-offset-4 decoration-[var(--border)] hover:decoration-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
              >
                Already installed? Open dashboard
              </Link>
            </div>

            <p className="mt-3.5 text-[12px] text-[var(--muted-foreground)]">
              No auto-posting · Works on x.com
            </p>
          </div>

          {/* Mobile Miniature Note -> Reply Pair (stacked below buttons) */}
          <div
            aria-hidden="true"
            className="relative z-10 mt-5 w-full max-w-[290px] lg:hidden space-y-1.5 opacity-60 text-left select-none"
          >
            <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--inner-bg)] px-3 py-2">
              <p className="font-hand text-[13.5px] leading-snug text-[var(--fg)]">
                &ldquo;same here, idempotency in pg saved me twice last
                month&rdquo;
              </p>
            </div>
            <div className="mx-auto h-2.5 w-px bg-[var(--border)]" />
            <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--inner-bg)] px-3 py-2">
              <p className="text-[11.5px] leading-snug text-[var(--fg)]">
                Idempotency keys in Postgres saved me twice last month too.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
