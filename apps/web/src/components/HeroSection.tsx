"use client";

import * as React from "react";
import Link from "next/link";
import { Chrome, ShieldCheck } from "lucide-react";
import { Button } from "@/components/wensity/button";
import { Kbd } from "@/components/wensity/kbd";

export function HeroSection() {
  return (
    <section className="relative mx-auto max-w-[1160px] pt-[124px] pb-2.5 sm:pt-[168px] sm:pb-3.5 lg:pt-[172px] px-4 sm:px-6 overflow-hidden">
      {/* Subtle Horizon Arc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-[300px] max-w-[920px] rounded-full opacity-55 blur-[96px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%, var(--accent-bg), transparent 72%)",
        }}
      />

      <div className="relative mx-auto max-w-[760px] text-center">
        <h1 className="text-display text-[clamp(2.1rem,4.3vw,3.35rem)] leading-[1.06] text-[var(--fg)]">
          Your thoughts. Your voice.
          <span className="block text-[var(--accent)] sm:mt-0.5">
            Better replies on X.
          </span>
        </h1>

        <p className="text-body mx-auto mt-3 max-w-[58ch] text-[15px] sm:text-[16px] text-[var(--muted-foreground)]">
          Drop a quick note on any post. Get one context-aware reply in your natural writing style. You hit send.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link href="/sign-up">
            <Button
              variant="default"
              size="md"
              leftIcon={<Chrome className="size-4" />}
              className="px-5 font-semibold"
            >
              Add to Chrome
            </Button>
          </Link>

          <a href="#why-onereply">
            <Button variant="secondary" size="md" className="px-4">
              Why not ChatGPT?
            </Button>
          </a>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--good-border)] bg-[var(--good-bg)] px-2.5 py-0.5 font-medium text-[var(--fg)]">
            <ShieldCheck className="size-3.5 text-[var(--good)]" />
            <span>No auto-posting</span>
          </span>
          <span aria-hidden="true" className="text-[var(--fg-faint)]">
            ·
          </span>
          <span>20 free replies/day</span>
          <span aria-hidden="true" className="text-[var(--fg-faint)]">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span>Draft with</span>
            <Kbd size="sm" keys={["⌘", "↵"]} className="text-[var(--muted-strong)]" />
          </span>
        </div>
      </div>
    </section>
  );
}
