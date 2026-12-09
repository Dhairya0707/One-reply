"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type EnhanceAction =
  | "grammar"
  | "shorter"
  | "longer"
  | "rephrase"
  | "casual"
  | "witty"
  | "professional"
  | "bolder";

const ACTIONS: Array<{ id: EnhanceAction; label: string; note: string; output: string }> = [
  {
    id: "grammar",
    label: "Fix grammar",
    note: "Fixes spelling and punctuation while keeping your exact wording and casing.",
    output: "Same here, putting idempotency keys in Postgres saved our checkout twice last month.",
  },
  {
    id: "shorter",
    label: "Shorter",
    note: "Cuts extra words while keeping your core point intact.",
    output: "Idempotency keys in Postgres saved our checkout twice last month too.",
  },
  {
    id: "longer",
    label: "Longer",
    note: "Clarifies your existing point without inventing new facts or fake stories.",
    output:
      "Same here. Moving idempotency keys into Postgres saved our checkout twice last month because duplicate webhook retries stopped racing in memory.",
  },
  {
    id: "rephrase",
    label: "Rephrase",
    note: "Uses a cleaner sentence structure to express the exact same thought.",
    output: "Moving idempotency keys to Postgres saved our checkout twice last month as well.",
  },
  {
    id: "casual",
    label: "Casual",
    note: "Lightest edit so it reads like a quick, natural reply on X.",
    output: "same here, postgres idempotency keys saved our checkout twice last month",
  },
  {
    id: "witty",
    label: "Witty",
    note: "Adds a playful turn of phrase without forcing a joke or changing your stance.",
    output: "Postgres idempotency keys saved our checkout twice last month. Memory is great until it forgets.",
  },
  {
    id: "professional",
    label: "Professional",
    note: "Polished, concise, and respectful wording for industry or client threads.",
    output:
      "We saw the same benefit. Storing idempotency keys in Postgres prevented duplicate checkout issues for us twice last month.",
  },
  {
    id: "bolder",
    label: "Bolder",
    note: "Expresses the same view with direct, confident phrasing.",
    output:
      "Postgres idempotency keys saved our checkout twice last month. Keeping them in memory is asking for retries to break.",
  },
];

export function InlineComposerShowcase() {
  const [selected, setSelected] = React.useState<EnhanceAction>("shorter");
  const current = ACTIONS.find((a) => a.id === selected) ?? ACTIONS[1];

  return (
    <div className="not-prose my-6 craft-frame frame-card">
      <div className="craft-inner p-3.5 sm:p-4 space-y-3 bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--fg)]">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-[var(--accent-bg)] border border-[var(--accent-border)] text-[var(--accent)]">
              <Sparkles className="size-3.5" aria-hidden="true" />
            </span>
            <span>Enhance My Draft (inside X&apos;s reply box)</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--good)]">
            <span className="size-1.5 rounded-full bg-[var(--good)]" />
            Post context included
          </span>
        </div>

        {/* Starting draft */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-3.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
            Your rough draft typed in X
          </div>
          <p className="mt-1.5 text-[14px] text-[var(--fg)]">
            same here, putting idempotency keys in postgres honestly saved our checkout like twice last month lol
          </p>
        </div>

        {/* 8 Enhancement chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label="Enhancement actions">
          {ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={() => setSelected(action.id)}
              aria-pressed={selected === action.id}
              className={cn(
                "px-2.5 py-2 rounded-lg border text-[12px] font-medium transition-colors cursor-pointer text-center",
                selected === action.id
                  ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)] font-semibold"
                  : "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
              )}
            >
              {action.label}
            </button>
          ))}
        </div>

        {/* Result preview */}
        <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-semibold text-[var(--fg)]">
              Preview ({current.label})
            </span>
            <span className="text-[var(--muted-foreground)]">
              Apply or Dismiss
            </span>
          </div>
          <p className="text-[14.5px] leading-relaxed text-[var(--fg)]">
            {current.output}
          </p>
          <p className="text-[12px] text-[var(--muted-strong)] pt-1">
            {current.note}
          </p>
        </div>
      </div>
    </div>
  );
}
