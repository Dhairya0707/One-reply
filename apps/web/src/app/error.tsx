"use client";

import * as React from "react";
import Link from "next/link";
import { DaylightShell } from "@/components/DaylightShell";
import { Button } from "@/components/wensity/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <DaylightShell showFooterCta={false}>
      <div className="subpage-wrap flex items-center justify-center py-20 sm:py-28">
        <section className="subpage-card w-full max-w-[520px]">
          <p className="font-mono text-[13px] font-semibold text-[#1657a5]">
            ERROR
          </p>
          <h1 className="mt-2 !text-[32px] sm:!text-[36px] !leading-[1.1] !tracking-[-0.04em] text-[#112739]">
            We could not load this page
          </h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#465d70]">
            An unexpected error stopped this page from loading. Try again, or return to the homepage.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button type="button" className="ink-btn" onClick={reset}>
              Try again
            </Button>
            <Link href="/" className="paper-btn">
              Back to home
            </Link>
          </div>
        </section>
      </div>
    </DaylightShell>
  );
}
