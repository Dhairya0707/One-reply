"use client";

import * as React from "react";
import { Check, MessageSquareText, SlidersHorizontal, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type StyleOption = "Plain" | "Sharp" | "Expert";
type ToneOption = "Casual" | "Warm" | "Witty" | "Direct";
type ApproachOption = "auto" | "value_first" | "contrarian" | "question";
type LengthOption = "Short" | "Medium" | "Long";

const STYLES: Array<{ id: StyleOption; hint: string }> = [
  { id: "Plain", hint: "Natural & conversational" },
  { id: "Sharp", hint: "Punchy, crisp & concise" },
  { id: "Expert", hint: "Insightful & authoritative" },
];

const TONES: Array<{ id: ToneOption; label: string; desc: string }> = [
  { id: "Casual", label: "Casual", desc: "Everyday peer texting on X" },
  { id: "Warm", label: "Warm", desc: "Empathetic, supportive camaraderie" },
  { id: "Witty", label: "Witty", desc: "Light humor or dry observation" },
  { id: "Direct", label: "Direct", desc: "High-conviction, straight to the point" },
];

const APPROACHES: Array<{ id: ApproachOption; label: string; desc: string }> = [
  { id: "auto", label: "Match post", desc: "Picks the best angle for the post" },
  { id: "value_first", label: "Agree & add", desc: "Leads with a concrete insight or experience" },
  { id: "contrarian", label: "Contrarian", desc: "Respectful pushback on an assumption" },
  { id: "question", label: "Ask question", desc: "Sharp question about a real tradeoff" },
];

const LENGTHS: Array<{ id: LengthOption; target: string }> = [
  { id: "Short", target: "Under 160 chars" },
  { id: "Medium", target: "Under 215 chars" },
  { id: "Long", target: "Under 270 chars" },
];

const BASE_REPLIES: Record<StyleOption, Record<ApproachOption, string>> = {
  Plain: {
    auto: "Once billing state lives in Postgres instead of memory, retries stop feeling fragile. Glad the rewrite settled things down.",
    value_first: "Putting idempotency keys in the same database transaction as the order record saved us from double charges twice last year.",
    contrarian: "Postgres keys handle retries well until webhook bursts start locking the row. A short TTL index keeps that table fast.",
    question: "Did you put the idempotency key check in middleware, or inside the same Postgres transaction as the billing update?",
  },
  Sharp: {
    auto: "In-memory idempotency keys fail on the first restart mid-retry. Postgres is where billing state belongs.",
    value_first: "Storing webhook_event_id with a unique constraint turns duplicate delivery from an incident into a single no-op.",
    contrarian: "Postgres solves durability, though high-volume webhooks still need a cleanup job so the idempotency table stays lean.",
    question: "What happens when two identical webhook retries hit within the same millisecond before the first commits?",
  },
  Expert: {
    auto: "Persisting idempotency keys in Postgres turns webhook edge cases into repeatable ACID transactions instead of process-memory guesswork.",
    value_first: "Binding the idempotency key to the same transaction as your ledger write eliminates the split-brain window between payment and state.",
    contrarian: "Database-backed idempotency is the right default, provided you separate lock acquisition from slow downstream provider calls.",
    question: "Are you expiring idempotency keys after a fixed retry window, or keeping them indefinitely as an audit trail?",
  },
};

function applyToneAndLength(
  base: string,
  tone: ToneOption,
  length: LengthOption,
  approach: ApproachOption,
): string {
  let out = base;

  if (tone === "Warm" && approach !== "contrarian") {
    out = `Three weeks on webhooks is rough. ${out}`;
  } else if (tone === "Witty") {
    if (approach === "question") {
      out = "In-memory idempotency works great right up until a deploy lands mid-retry. Did you end up using a unique constraint in Postgres?";
    } else if (approach === "contrarian") {
      out = "Postgres makes retries boring right up until someone forgets to prune a 40M-row idempotency table. Worth setting a TTL early.";
    } else {
      out = "In-memory idempotency keys work great until your server restarts at 2am. Boring Postgres retries are underrated.";
    }
  } else if (tone === "Direct") {
    out = out
      .replace(/^Once /, "")
      .replace(/^Three weeks on webhooks is rough\.\s*/, "")
      .replace(/Glad the rewrite settled things down\./, "")
      .trim();
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }

  if (length === "Short") {
    const firstSentence = out.split(/(?<=[.!?])\s+/)[0] ?? out;
    if (firstSentence.length <= 155) return firstSentence;
    return firstSentence.slice(0, 152).replace(/\s+\S*$/, "") + ".";
  }

  if (length === "Long" && out.length < 185) {
    if (approach === "question") {
      return `${out} Most teams skip the concurrency edge case until production traffic finds it for them.`;
    }
    if (approach === "contrarian") {
      return `${out} Partitioning by month makes cleanup instant without locking active writes.`;
    }
    return `${out} Keeping the whole check inside one database boundary removes an entire class of silent bugs.`;
  }

  return out;
}

export function StyleExplorer() {
  const [style, setStyle] = React.useState<StyleOption>("Plain");
  const [tone, setTone] = React.useState<ToneOption>("Casual");
  const [approach, setApproach] = React.useState<ApproachOption>("auto");
  const [length, setLength] = React.useState<LengthOption>("Medium");

  const reply = React.useMemo(
    () => applyToneAndLength(BASE_REPLIES[style][approach], tone, length, approach),
    [style, tone, approach, length],
  );

  const activeStyleMeta = STYLES.find((s) => s.id === style)!;
  const activeToneMeta = TONES.find((t) => t.id === tone)!;
  const activeApproachMeta = APPROACHES.find((a) => a.id === approach)!;
  const activeLengthMeta = LENGTHS.find((l) => l.id === length)!;

  return (
    <div className="not-prose my-6 craft-frame frame-master">
      <div className="craft-inner p-3.5 sm:p-4.5 space-y-3.5 bg-[var(--surface)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span className="tile size-8 rounded-lg flex items-center justify-center text-[var(--accent)]">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-[var(--fg)]">
                Interactive style, tone, and approach explorer
              </div>
              <div className="text-[12px] text-[var(--muted-foreground)]">
                Click any dial below to see how the same post produces a different reply
              </div>
            </div>
          </div>
          <span className="font-mono text-[11px] rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-1 text-[var(--fg)]">
            {style} · {tone} · {length}
          </span>
        </div>

        {/* Example Post */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="size-6 rounded-full bg-[#4f46e5] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              M
            </span>
            <span className="font-semibold text-[var(--fg)]">Maya Lin</span>
            <span className="text-[var(--muted-foreground)]">@mayalin_builds</span>
            <span className="ml-auto text-[11px] font-mono text-[var(--muted-foreground)]">
              Example post
            </span>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg)]">
            Shipped our billing rewrite after 3 weeks of fighting webhook edge cases. Moving
            idempotency keys out of memory into Postgres made retries boring again.
          </p>
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Style */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--fg)]">Style (voice density)</span>
              <span className="text-[var(--muted-foreground)]">{activeStyleMeta.hint}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)]">
              {STYLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStyle(item.id)}
                  aria-pressed={style === item.id}
                  className={cn(
                    "py-1.5 px-2 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer",
                    style === item.id
                      ? "bg-[var(--surface)] text-[var(--fg)] ring-1 ring-[var(--accent-border)] shadow-sm"
                      : "text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                  )}
                >
                  {item.id}
                </button>
              ))}
            </div>
          </div>

          {/* Length */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--fg)]">Length target</span>
              <span className="font-mono text-[11.5px] text-[var(--muted-foreground)]">
                {activeLengthMeta.target}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)]">
              {LENGTHS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLength(item.id)}
                  aria-pressed={length === item.id}
                  className={cn(
                    "py-1.5 px-2 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer",
                    length === item.id
                      ? "bg-[var(--surface)] text-[var(--fg)] ring-1 ring-[var(--accent-border)] shadow-sm"
                      : "text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                  )}
                >
                  {item.id}
                </button>
              ))}
            </div>
          </div>

          {/* Tone */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--fg)]">Tone (emotional register)</span>
              <span className="text-[var(--muted-foreground)]">{activeToneMeta.desc}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)]">
              {TONES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTone(item.id)}
                  aria-pressed={tone === item.id}
                  className={cn(
                    "py-1.5 px-2 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer",
                    tone === item.id
                      ? "bg-[var(--surface)] text-[var(--fg)] ring-1 ring-[var(--accent-border)] shadow-sm"
                      : "text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Approach */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--fg)]">Approach (conversational move)</span>
              <span className="text-[var(--muted-foreground)] truncate max-w-[220px]">
                {activeApproachMeta.desc}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {APPROACHES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setApproach(item.id)}
                  aria-pressed={approach === item.id}
                  className={cn(
                    "flex items-center gap-2 py-1.5 px-2.5 rounded-lg border text-[12px] font-medium text-left transition-colors cursor-pointer",
                    approach === item.id
                      ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)]"
                      : "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                  )}
                >
                  <span
                    className={cn(
                      "size-3.5 rounded-full flex items-center justify-center border shrink-0",
                      approach === item.id
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--border-strong)]",
                    )}
                  >
                    {approach === item.id && <Check className="size-2.5" strokeWidth={3} />}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Output Preview */}
        <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
              <Sparkles className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              Generated reply preview
            </span>
            <span className="font-mono text-[11.5px] text-[var(--muted-strong)] tabular-nums">
              {reply.length} / 280 chars
            </span>
          </div>
          <p className="text-[15px] leading-relaxed text-[var(--fg)] font-normal">{reply}</p>
          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[var(--muted-strong)]">
            <span className="inline-flex items-center gap-1">
              <MessageSquareText className="size-3 text-[var(--accent)]" aria-hidden="true" />
              No em dashes, zero generic praise
            </span>
            <span>·</span>
            <span>
              Mode: {activeStyleMeta.id} style, {activeToneMeta.label.toLowerCase()} tone,{" "}
              {activeApproachMeta.label.toLowerCase()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
