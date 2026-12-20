"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type GuardCaseId = "ai_tropes" | "question_rule" | "emoji_pitch";

const GUARD_CASES: Array<{
  id: GuardCaseId;
  label: string;
  post: string;
  flagged: string;
  flaggedNote: string;
  cleaned: string;
  cleanedNote: string;
}> = [
  {
    id: "ai_tropes",
    label: "Anti-AI linter",
    post: "Moving idempotency keys out of memory into Postgres made retries boring again.",
    flagged:
      "Spot on! Moving idempotency to Postgres is not just cleaner — it's a total game-changer for reliability! 🚀 #Postgres",
    flaggedNote:
      "Stripped: hollow opener ('Spot on!'), 'not just X — it's Y' symmetry, em dash, buzzword ('game-changer'), hype rocket, and hashtag.",
    cleaned:
      "Idempotency keys in Postgres save you on the first restart mid-retry. Boring billing state is the best kind.",
    cleanedNote: "lintReply cleans recurring AI tells deterministically before the draft renders.",
  },
  {
    id: "question_rule",
    label: "Question Post Rule",
    post: "Anyone have tips for keeping webhook retries clean during traffic spikes?",
    flagged:
      "Great question! Have you tried storing event IDs in Postgres? What database are you currently using for billing?",
    flaggedNote:
      "Avoided: answering a question post with hollow praise and unrequested counter-questions.",
    cleaned:
      "Put webhook_event_id behind a unique index inside the same Postgres transaction as your state update so duplicate deliveries become a no-op.",
    cleanedNote:
      "When a post asks a question, OneReply prioritizes a direct answer unless you explicitly select Ask question or + Question.",
  },
  {
    id: "emoji_pitch",
    label: "Emoji & Soft Pitch control",
    post: "Spending way too much time writing thoughtful replies on X every morning.",
    flagged:
      "Totally relatable! 🙌 You should definitely check out our tool to 10x your X growth effortlessly!! ✨🔥",
    flaggedNote:
      "Blocked: unrequested self-promotion (Soft pitch is Off by default) and stacked hype emojis.",
    cleaned:
      "Keeping a short 15-minute list of accounts worth talking to makes daily replies feel way less noisy.",
    cleanedNote:
      "Turning Emojis off strips all pictographic icons deterministically; Soft pitch stays off unless you enable it for a relevant thread.",
  },
];

/** Visual before/after breakdown of OneReply's deterministic anti-AI guardrails. */
export function AntiAiLinterVisual() {
  const [selected, setSelected] = React.useState<GuardCaseId>("ai_tropes");
  const current = GUARD_CASES.find((c) => c.id === selected) ?? GUARD_CASES[0];

  return (
    <div className="not-prose my-6 craft-frame frame-card">
      <div className="craft-inner p-4 sm:p-5 space-y-4 bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--fg)]">
            <span className="tile size-7 rounded-lg flex items-center justify-center text-[var(--good)]">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <span>Deterministic guardrails before you even read the draft</span>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Guardrail examples">
            {GUARD_CASES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected === item.id}
                onClick={() => setSelected(item.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer",
                  selected === item.id
                    ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)] font-semibold"
                    : "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--muted-strong)]">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--muted-foreground)] mr-2">
            Original post:
          </span>
          <span className="text-[var(--fg)]">{current.post}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Blocked / Flagged */}
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5 space-y-2 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-rose-600 dark:text-rose-300">
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                <span>Caught by OneReply rules</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--muted-strong)] line-through decoration-rose-500/50">
                &ldquo;{current.flagged}&rdquo;
              </p>
            </div>
            <p className="text-[11.5px] leading-snug text-[var(--muted-foreground)] pt-2 border-t border-rose-500/15">
              {current.flaggedNote}
            </p>
          </div>

          {/* Clean Output */}
          <div className="rounded-xl border border-[var(--good-border)] bg-[var(--good-bg)] p-3.5 space-y-2 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--good)]">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                <span>Clean draft delivered</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--fg)] font-medium">
                &ldquo;{current.cleaned}&rdquo;
              </p>
            </div>
            <p className="text-[11.5px] leading-snug text-[var(--muted-strong)] pt-2 border-t border-[var(--good-border)]">
              {current.cleanedNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
