"use client";

import * as React from "react";
import {
  CheckCircle2,
  Chrome,
  Feather,
  Link2,
  MessageSquareText,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useShortcutLabels } from "@/lib/platform";

interface StepConfig {
  id: number;
  shortTitle: string;
  title: string;
  summary: string;
  badge: string;
}

const STEPS: StepConfig[] = [
  {
    id: 1,
    shortTitle: "Install & Sync",
    title: "1. Install from Chrome Web Store & pair once",
    summary:
      "Add OneReply in Chrome, sign in on the web, and open your Dashboard once. Chrome messaging pairs your account automatically (or paste your session token manually).",
    badge: "One-time setup",
  },
  {
    id: 2,
    shortTitle: "Open on X",
    title: "2. Open from any post or the inline X button",
    summary:
      "Click the OneReply toolbar icon or the subtle inline button next to Share on any post. Even with no post open, Standby mode lists open X tabs and a 4-tone sandbox.",
    badge: "x.com & twitter.com",
  },
  {
    id: 3,
    shortTitle: "Context + Angle",
    title: "3. Read context, add your angle & set dials",
    summary:
      "The Context Strip captures the post, quoted tweet, link card, media, and thread replies. Type a 5-word note in the angle bar or tap a suggestion chip.",
    badge: "Voice + Context",
  },
  {
    id: 4,
    shortTitle: "Refine & Insert",
    title: "4. Polish, check freshness & insert into X",
    summary:
      "Tap 1-click refinement chips, step back with Undo/Redo, rate replies to teach Reply Memory, and press the insert shortcut. You always hit Reply yourself.",
    badge: "Human control",
  },
];

/** Interactive 4-step visual pipeline walking through the full OneReply loop. */
export function WorkflowPipeline() {
  const [activeStep, setActiveStep] = React.useState(1);
  const { insert, modifier } = useShortcutLabels();
  const current = STEPS.find((s) => s.id === activeStep) ?? STEPS[0];

  return (
    <div className="not-prose my-6 craft-frame frame-master">
      <div className="craft-inner p-4 sm:p-5 space-y-4 bg-[var(--surface)]">
        {/* Step Navigation Pills */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-2"
          role="tablist"
          aria-label="OneReply workflow steps"
        >
          {STEPS.map((step) => {
            const active = step.id === activeStep;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStep(step.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)]"
                    : "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                )}
              >
                <span
                  className={cn(
                    "size-5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0",
                    active
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--surface)] border border-[var(--border)] text-[var(--muted-strong)]",
                  )}
                >
                  {step.id}
                </span>
                <span className="text-[12.5px] font-semibold truncate">
                  {step.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Visual Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-4 sm:p-5">
          {/* Left Explanation */}
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--accent)]">
              {current.badge}
            </span>
            <h3 className="font-display text-[17px] sm:text-[18px] font-bold leading-snug text-[var(--fg)]">
              {current.title}
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[var(--muted-strong)]">
              {current.summary}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={activeStep === 1}
                onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
                className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[12px] font-medium text-[var(--fg)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={activeStep === 4}
                onClick={() => setActiveStep((s) => Math.min(4, s + 1))}
                className="px-2.5 py-1 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] text-[12px] font-semibold text-[var(--fg)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next step
              </button>
            </div>
          </div>

          {/* Right Live UI Preview */}
          <div className="lg:col-span-7">
            {activeStep === 1 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--fg)]">
                    <Chrome className="size-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Chrome Side Panel · Account Pairing</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--good-border)] bg-[var(--good-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--good)]">
                    <span className="size-1.5 rounded-full bg-[var(--good)]" />
                    Paired
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                      Auto-sync
                    </div>
                    <div className="text-[12.5px] font-semibold text-[var(--fg)]">
                      Web Dashboard → Extension
                    </div>
                    <p className="text-[11.5px] text-[var(--muted-strong)]">
                      Syncs session token, Style defaults, Voice Studio profile, and Reply Memory.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                      Manual fallback
                    </div>
                    <div className="font-mono text-[11.5px] text-[var(--accent)] truncate">
                      onereply_ext_••••••••••••
                    </div>
                    <p className="text-[11.5px] text-[var(--muted-strong)]">
                      Paste token anytime inside the side panel&apos;s Account menu.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[var(--fg)]">Maya Lin · @mayalin_builds</span>
                    <span className="font-mono text-[10.5px] text-[var(--muted-foreground)]">x.com/status</span>
                  </div>
                  <p className="text-[12.5px] text-[var(--muted-strong)]">
                    Moving idempotency keys out of memory into Postgres made retries boring again.
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-[11.5px] text-[var(--muted-foreground)]">
                    <span>💬 14 &nbsp; 🔁 8 &nbsp; ♥ 92</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                      <Sparkles className="size-3" aria-hidden="true" />
                      OneReply inline button
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--muted-strong)] px-1">
                  <span>Standby mode also surfaces:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["For You", "Mentions", "Bookmarks", "4-Tone Sandbox"].map((pill) => (
                      <span
                        key={pill}
                        className="rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2 py-0.5 text-[11px]"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[var(--fg)]">Detected Context Strip</span>
                    <span className="inline-flex items-center gap-1 text-[var(--muted-foreground)] font-mono text-[10.5px]">
                      <RefreshCw className="size-3" aria-hidden="true" /> Rescan
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted-strong)]">
                      <MessageSquareText className="size-3 text-[var(--accent)]" aria-hidden="true" />
                      14 thread replies
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted-strong)]">
                      <Link2 className="size-3 text-[var(--accent)]" aria-hidden="true" />
                      Link card + media alt
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted-strong)]">
                      <SlidersHorizontal className="size-3 text-[var(--accent)]" aria-hidden="true" />
                      Sharp · Direct · Short
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] p-3 space-y-2">
                  <div className="flex items-center gap-2 text-[12px] text-[var(--fg)]">
                    <Feather className="size-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[12px]">postgres keys saved me twice</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Personal experience", "Nuanced pushback", "Builder perspective"].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10.5px] text-[var(--muted-strong)]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeStep === 4 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--accent)]">Freshness 96% · Revision 2/2</span>
                    <span className="inline-flex items-center gap-2 font-mono text-[var(--muted-strong)]">
                      <Undo2 className="size-3" aria-hidden="true" /> {modifier}Z · 88/280
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[var(--fg)] leading-relaxed">
                    Idempotency keys in Postgres saved our checkout twice too. Memory works until a deploy lands mid-retry.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Shorter", "More direct", "Humanize", "+ Question"].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10.5px] text-[var(--muted-strong)]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--cta-fg)]">
                    <Send className="size-3" aria-hidden="true" />
                    <span>Insert into reply</span>
                    <kbd className="font-mono text-[10px] opacity-90">{insert}</kbd>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--good)]">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    You review and click Reply on X
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
