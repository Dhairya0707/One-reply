"use client";

import * as React from "react";
import Link from "next/link";
import { Chrome, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/wensity/button";

export function CtaBanner() {
  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-6 sm:pt-8 pb-16 sm:pb-20">
      <div className="craft-frame frame-master">
        <div className="craft-inner relative overflow-hidden px-6 py-12 sm:px-12 sm:py-16 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-[220px] max-w-[720px] opacity-50 blur-[80px]"
            style={{
              background:
                "radial-gradient(ellipse at 50% 90%, var(--accent-bg), transparent 72%)",
            }}
          />

          <div className="relative mx-auto max-w-[580px]">
            <h2 className="text-title text-[clamp(1.75rem,3.4vw,2.6rem)] text-[var(--fg)]">
              Write replies that sound like you.
            </h2>
            <p className="text-body mt-3.5 text-[var(--muted-foreground)]">
              Install the Chrome Side Panel, connect your Voice Studio profile, and start with 20 free replies every day.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/sign-up">
                <Button
                  variant="default"
                  size="lg"
                  leftIcon={<Chrome className="size-4" />}
                  className="px-5 font-semibold"
                >
                  Add to Chrome
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button
                  variant="secondary"
                  size="lg"
                  rightIcon={<ArrowUpRight className="size-4" />}
                  rightIconMotion="arrow"
                  className="px-5"
                >
                  Open dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
