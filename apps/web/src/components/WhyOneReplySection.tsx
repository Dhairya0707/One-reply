"use client";

import * as React from "react";
import { X, Check, MessageSquareQuote } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/wensity/card";
import { Badge } from "@/components/wensity/badge";

const GENERIC_POINTS = [
  "Opens with empty flattery people spot immediately",
  "Invents generic takeaways or facts you never said",
  "Forces constant copy-pasting between browser tabs",
] as const;

const ONEREPLY_POINTS = [
  "Polishes only your own note without inventing facts",
  "Matches sentence rhythm learned from 3 to 5 of your posts",
  "Sits beside your feed and waits for you to hit send",
] as const;

export function WhyOneReplySection() {
  return (
    <section
      id="why-onereply"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 scroll-mt-10 sm:scroll-mt-8"
    >
      <div className="max-w-[600px] mb-10">
        <h2 className="text-title text-[clamp(1.7rem,3.2vw,2.35rem)] text-[var(--fg)]">
          Why not just copy-paste into ChatGPT?
        </h2>
        <p className="text-body mt-3 text-[var(--muted-foreground)]">
          Generic AI guesses what a smart reply looks like and ends up sounding like everyone else. OneReply starts with your own rough note and shapes it into words you would actually send.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {/* Left: Why Generic AI Fails */}
        <div className="craft-frame frame-card">
          <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[12px] font-medium text-[var(--primitive-destructive)]">
                  Generic AI &amp; ChatGPT tabs
                </span>
                <Badge variant="danger" size="sm">
                  Sounds automated
                </Badge>
              </div>
              <CardTitle className="text-[18px]">
                Impersonal praise, zero context
              </CardTitle>
              <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-1">
                Without your personal voice or quick note, generic models reach for the same predictable filler.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-2 space-y-4">
              <div className="rounded-xl border border-[var(--primitive-destructive-border)] bg-[var(--primitive-destructive-surface)] p-3.5 text-[13.5px] leading-relaxed text-[var(--muted-strong)]">
                &quot;Spot on! Moving to Postgres for idempotency is such a game-changer for reliability and scale. Congrats on shipping!&quot;
              </div>

              <ul className="space-y-2.5 text-[13.5px] text-[var(--muted-foreground)]">
                {GENERIC_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <X className="size-4 shrink-0 text-[var(--primitive-destructive)] mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Right: How OneReply Preserves Your Voice */}
        <div className="craft-frame frame-master">
          <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[12px] font-medium text-[var(--good)]">
                  OneReply Side Panel
                </span>
                <Badge variant="success" size="sm">
                  Sounds like you
                </Badge>
              </div>
              <CardTitle className="text-[18px]">
                Your quick note, clearly phrased
              </CardTitle>
              <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-1">
                You jot &quot;idempotency in pg saved me twice last month&quot;. OneReply keeps your facts intact and strips the AI cadence.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-2 space-y-4">
              <div className="rounded-xl border border-[var(--good-border)] bg-[var(--good-bg)] p-3.5 text-[13.5px] leading-relaxed text-[var(--fg)]">
                &quot;Postgres idempotency keys saved me twice last month alone. Keeping retries boring in the database beats holding state in memory.&quot;
              </div>

              <ul className="space-y-2.5 text-[13.5px] text-[var(--muted-strong)]">
                {ONEREPLY_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check className="size-4 shrink-0 text-[var(--good)] mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quiet Builder Trust Strip */}
      <div className="mt-5 craft-frame frame-card">
        <div className="craft-inner px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--muted-foreground)]">
          <div className="flex items-center gap-2.5 text-[var(--fg)] font-medium">
            <MessageSquareQuote className="size-4 text-[var(--accent)] shrink-0" />
            <span>Built by an indie builder for founders, engineers, and designers active on X.</span>
          </div>
          <span className="text-[12.5px] text-[var(--muted-foreground)]">
            20 free daily drafts · 100% manual send
          </span>
        </div>
      </div>
    </section>
  );
}
