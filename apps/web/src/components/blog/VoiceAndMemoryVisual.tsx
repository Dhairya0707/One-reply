"use client";

import * as React from "react";
import { Brain, Check, FileText, MessageSquare, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";

const FEEDBACK_TAGS = [
  "Sounds AI-generated",
  "Too generic",
  "Too long",
  "Too formal",
  "Missed context",
  "Not my style",
  "Too many emojis",
] as const;

/** Dual-tab visual explainer for Voice Studio (scan + synthesis) and Reply Memory (feedback loop). */
export function VoiceAndMemoryVisual() {
  const [tab, setTab] = React.useState<"voice" | "memory">("voice");
  const [pickedTags, setPickedTags] = React.useState<string[]>(["Too long", "Too many emojis"]);

  const toggleTag = (tag: string) => {
    setPickedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  return (
    <div className="not-prose my-6 craft-frame frame-master">
      <div className="craft-inner p-4 sm:p-5 space-y-4 bg-[var(--surface)]">
        {/* Top Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="text-[14px] font-semibold text-[var(--fg)]">
              Personalization engine: Voice Studio + Reply Memory
            </div>
            <div className="text-[12px] text-[var(--muted-foreground)]">
              Switch tabs to inspect how OneReply learns your baseline voice and refines it over time
            </div>
          </div>

          <div
            className="inline-grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-1"
            role="tablist"
            aria-label="Personalization systems"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "voice"}
              onClick={() => setTab("voice")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5",
                tab === "voice"
                  ? "bg-[var(--surface)] text-[var(--fg)] ring-1 ring-[var(--accent-border)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--fg)]",
              )}
            >
              <Sparkles className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Voice Studio</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "memory"}
              onClick={() => setTab("memory")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5",
                tab === "memory"
                  ? "bg-[var(--surface)] text-[var(--fg)] ring-1 ring-[var(--accent-border)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:text-[var(--fg)]",
              )}
            >
              <Brain className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Reply Memory</span>
            </button>
          </div>
        </div>

        {tab === "voice" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Dual-track scan inputs */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted-foreground)]">
                    <span>Track 1 · Posts</span>
                    <span className="text-[var(--fg)] font-semibold">Up to 40</span>
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--fg)]">Original posts</div>
                  <p className="text-[11.5px] text-[var(--muted-strong)] leading-snug">
                    Captures vocabulary, topic framing, and sentence rhythm from your X profile.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--accent)]">
                    <span>Primary signal</span>
                    <span className="font-semibold">Up to 50</span>
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--fg)]">Your replies</div>
                  <p className="text-[11.5px] text-[var(--muted-strong)] leading-snug">
                    Captures reply length, openers, punctuation habits, and conversational tone.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-[var(--fg)] inline-flex items-center gap-1.5">
                    <FileText className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
                    How you think and write
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--muted-foreground)]">
                    Up to 5,000 chars
                  </span>
                </div>
                <p className="text-[12px] text-[var(--muted-strong)] leading-snug">
                  Add principles, decision habits, writing samples from outside X, or phrases to never use. Optionally check{" "}
                  <strong className="text-[var(--fg)]">Include Reply Memory</strong> before synthesizing.
                </p>
              </div>
            </div>

            {/* Synthesized Markdown Profile preview */}
            <div className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-[var(--fg)]">
                    Editable Markdown Voice Profile
                  </span>
                  <span className="rounded-full border border-[var(--good-border)] bg-[var(--good-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--good)]">
                    Synced across devices
                  </span>
                </div>
                <pre className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--muted-strong)] whitespace-pre-wrap">
{`## Voice & Cadence
- Short, concrete observations (1-2 sentences)
- Lowercase casual openers allowed; periods over !
- Lead with firsthand engineering or product detail

## Guardrails
- Never open with "Great post!" or "Spot on!"
- Avoid em dashes and corporate buzzwords`}
                </pre>
              </div>
              <p className="text-[11.5px] text-[var(--muted-foreground)]">
                Delete any individual scanned post or reply anytime, or edit the Markdown directly in the side panel or Web Dashboard.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Step 1: Rate & Tag */}
            <div className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--fg)]">
                  1. Rate replies inside the side panel
                </span>
                <div className="flex items-center gap-1.5 text-[11px] shrink-0">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted-strong)]">
                    <ThumbsUp className="size-3 text-[var(--good)]" aria-hidden="true" /> Helpful
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2 py-0.5 font-semibold text-[var(--fg)]">
                    <ThumbsDown className="size-3 text-[var(--accent)]" aria-hidden="true" /> Needs work
                  </span>
                </div>
              </div>

              <p className="text-[12px] text-[var(--muted-strong)]">
                Select why a draft missed the mark (click tags below to preview):
              </p>

              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TAGS.map((tag) => {
                  const active = pickedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11.5px] text-[var(--muted-strong)] flex items-center gap-2">
                <MessageSquare className="size-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                <span>
                  Selected signals: <strong className="text-[var(--fg)]">{pickedTags.join(", ") || "None"}</strong>
                </span>
              </div>
            </div>

            {/* Step 2: Dashboard Review & Active Rules */}
            <div className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-[var(--fg)]">
                    2. Review &amp; manage learned writing rules
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--muted-foreground)]">
                    Opt-in · Editable
                  </span>
                </div>

                <div className="space-y-1.5">
                  {[
                    { rule: "Keep replies concise (under 140 chars)", kind: "Manual" },
                    { rule: "Skip emojis unless explicitly enabled", kind: "Learned" },
                    { rule: "Avoid formal openings; start with the core point", kind: "Propose" },
                  ].map((item) => (
                    <div
                      key={item.rule}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px]"
                    >
                      <span className="inline-flex items-center gap-2 text-[var(--fg)] min-w-0">
                        <Check className="size-3.5 text-[var(--good)] shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.rule}</span>
                      </span>
                      <span className="font-mono text-[10px] rounded-md border border-[var(--border)] bg-[var(--inner-bg)] px-1.5 py-0.5 text-[var(--muted-strong)] shrink-0">
                        {item.kind}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11.5px] text-[var(--muted-foreground)]">
                Approve, merge, or dismiss proposals in the Dashboard&apos;s Reply Memory tab, or toggle personalization off anytime in the side panel Account menu.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
