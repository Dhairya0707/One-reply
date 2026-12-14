"use client";

import * as React from "react";
import Link from "next/link";
import { Waitlist } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function WaitlistPage() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col px-4 py-6 sm:px-6">
      <header className="mx-auto w-full max-w-[1160px] flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to OneReply</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center py-10">
        <div className="mb-4 flex items-center gap-2.5 text-[var(--fg)]">
          <OneReplyMark size={20} />
          <span className="font-display text-[17px] font-bold tracking-[-0.02em]">
            OneReply
          </span>
        </div>
        <p className="mb-6 max-w-md text-center text-[13.5px] text-[var(--muted-foreground)]">
          Open beta is live and billing is disabled for now. Join the waitlist
          for early access and a 1-month free Creator trial.
        </p>

        <div className="craft-frame frame-master p-2 sm:p-3">
          <div className="craft-inner p-2 sm:p-4">
            <Waitlist
              signInUrl="/sign-in"
              afterJoinWaitlistUrl="/"
              appearance={{
                elements: {
                  rootBox: "mx-auto",
                  card: "bg-transparent shadow-none border-0",
                  headerTitle: "text-[var(--fg)] font-display",
                  headerSubtitle: "text-[var(--muted-foreground)]",
                  formFieldLabel: "text-[var(--muted-strong)]",
                  formFieldInput:
                    "bg-[var(--soft-bg)] border-[var(--border-strong)] text-[var(--fg)]",
                  formButtonPrimary:
                    "bg-[var(--primitive-control-solid)] text-[var(--primitive-control-solid-foreground)] hover:opacity-90",
                  footerActionLink: "text-[var(--accent)]",
                },
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
