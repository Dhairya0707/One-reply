"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Chrome, Keyboard, Sparkles } from "lucide-react";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { useShortcutLabels } from "@/lib/platform";

const SETUP_STEPS = [
  {
    num: "01",
    title: "Add OneReply from the Chrome Web Store",
    detail: "Manifest V3 extension for desktop Chrome (v116+) across x.com and twitter.com.",
  },
  {
    num: "02",
    title: "Sign in & open your Dashboard once",
    detail: "Opening the Dashboard auto-pairs your extension session token (or paste it manually).",
  },
  {
    num: "03",
    title: "Pin the icon & open any X post",
    detail: "Click the toolbar icon or the subtle inline OneReply button next to Share.",
  },
] as const;

/** Quick-start installation banner paired with platform-aware keyboard shortcuts. */
export function InstallAndShortcutsCard() {
  const { insert, modifier, redo } = useShortcutLabels();

  const shortcuts = [
    { keys: insert, action: "Insert draft into X reply box" },
    { keys: `${modifier}Z`, action: "Undo draft revision" },
    { keys: redo, action: "Redo draft revision" },
    { keys: "Enter / ⇧↵", action: "Apply angle / add new line" },
  ];

  return (
    <div className="not-prose my-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left: Live Chrome Web Store Setup */}
      <div className="lg:col-span-7 craft-frame frame-master">
        <div className="craft-inner h-full p-4 sm:p-5 bg-[var(--surface)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="brand" size="sm" leftIcon={<Chrome className="size-3" />}>
                Live on Chrome Web Store
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--good)]">
                <span className="size-1.5 rounded-full bg-[var(--good)]" />
                Free plan · 20 AI actions/day
              </span>
            </div>

            <div className="space-y-2.5">
              {SETUP_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] px-3 py-2.5"
                >
                  <span className="font-mono text-[11px] font-semibold text-[var(--accent)] bg-[var(--accent-bg)] border border-[var(--accent-border)] rounded-md px-1.5 py-0.5 shrink-0 mt-0.5">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[var(--fg)] leading-snug">
                      {step.title}
                    </div>
                    <p className="text-[12px] text-[var(--muted-strong)] leading-snug mt-0.5">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild variant="default" size="md">
              <a
                href={CHROME_WEB_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Chrome className="size-4" aria-hidden="true" />
                <span>Add to Chrome — Free</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </Button>
            <Button asChild variant="secondary" size="md">
              <Link href="/dashboard">
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Open Dashboard</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Right: Keyboard Shortcuts Reference */}
      <div className="lg:col-span-5 craft-frame frame-card">
        <div className="craft-inner h-full p-4 sm:p-5 bg-[var(--surface)] flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--fg)]">
                <span className="tile size-7 rounded-lg flex items-center justify-center text-[var(--accent)]">
                  <Keyboard className="size-3.5" aria-hidden="true" />
                </span>
                <span>Keyboard shortcuts</span>
              </div>
              <span className="font-mono text-[10.5px] text-[var(--muted-foreground)]">
                Side panel
              </span>
            </div>

            <div className="space-y-2">
              {shortcuts.map((item) => (
                <div
                  key={item.action}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] px-3 py-2"
                >
                  <span className="text-[12.5px] text-[var(--muted-strong)] leading-snug">
                    {item.action}
                  </span>
                  <kbd className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] shrink-0">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--good-border)] bg-[var(--good-bg)] px-3 py-2 flex items-center gap-2 text-[12px] text-[var(--fg)]">
            <CheckCircle2 className="size-3.5 text-[var(--good)] shrink-0" aria-hidden="true" />
            <span>Zero auto-posting — you always review and hit Reply.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
