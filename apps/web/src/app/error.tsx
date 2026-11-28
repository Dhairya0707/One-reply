"use client";

import * as React from "react";
import Link from "next/link";
import { Alert } from "@/components/wensity/alert";
import { Button } from "@/components/wensity/button";
import { OneReplyMark } from "@/components/OneReplyMark";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 flex items-center gap-2.5 text-[var(--fg)]">
        <OneReplyMark size={20} />
        <span className="font-display text-[16px] font-bold tracking-[-0.02em]">
          OneReply
        </span>
      </div>

      <div className="craft-frame frame-card w-full max-w-[480px]">
        <div className="craft-inner p-6 space-y-5">
          <Alert
            variant="error"
            title="Something went wrong"
            description={
              error.message ||
              "An unexpected error occurred while rendering this page."
            }
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button type="button" variant="default" size="md" onClick={reset}>
              Try again
            </Button>
            <Link href="/">
              <Button variant="secondary" size="md">
                Back to home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
