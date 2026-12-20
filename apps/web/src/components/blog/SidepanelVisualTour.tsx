"use client";

import * as React from "react";
import {
  History,
  Link2,
  MessageSquare,
  Moon,
  PenLine,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useShortcutLabels } from "@/lib/platform";

type ZoneId = "header" | "context" | "canvas" | "chips" | "dock" | "angle";

interface ZoneMeta {
  id: ZoneId;
  num: number;
  name: string;
  subtitle: string;
  details: string[];
}

const ZONES: ZoneMeta[] = [
  {
    id: "header",
    num: 1,
    name: "Account, Credits & Theme Bar",
    subtitle: "Top bar · Always visible",
    details: [
      "Shows your active plan (Free or Creator) and remaining daily AI actions (resets at midnight UTC).",
      "Click the avatar or credits pill to open Account Settings: toggle Auto-generate on open, Show inline OneReply button, Sync Session, or Reply Memory.",
      "Jump straight into Voice Studio via the Voice pill or switch between Dark and Light themes.",
    ],
  },
  {
    id: "context",
    num: 2,
    name: "Expandable Context Strip",
    subtitle: "Auto-detected from active X tab",
    details: [
      "Displays the post author, @handle, and post snippet; expand it to see the full text, media thumbnail, shared link card (domain + title), and visible thread reply count.",
      "Automatically captures quoted tweets and parent thread posts so your draft responds to the actual conversation.",
      "Use the Rescan button anytime you switch threads or expand replies on X.",
    ],
  },
  {
    id: "canvas",
    num: 3,
    name: "Draft Canvas, 280 Ring & Revision History",
    subtitle: "Live editable workspace",
    details: [
      "Edit the generated reply directly inside the canvas with a live 280-character circular SVG meter and Freshness score.",
      "Every generation and refinement pushes a snapshot to Undo / Redo history with a live revision counter (e.g., 2/4).",
      "Supports direct keyboard shortcuts for undo and redo so you never lose a stronger earlier version.",
    ],
  },
  {
    id: "chips",
    num: 4,
    name: "7 Refinement Chips & Reply Rating",
    subtitle: "1-tap polish + adaptive feedback",
    details: [
      "Tap Shorter, More direct, Humanize, Add humor, Less promo, Assertive, or + Question to reshape the current draft in one click.",
      "Rate any draft with Helpful (👍) or Needs work (👎) and optional reason tags (like Sounds AI-generated or Too long) to train Reply Memory.",
    ],
  },
  {
    id: "dock",
    num: 5,
    name: "Preset Pill, Adjust Sheet & Insert Dock",
    subtitle: "Controls & safe insertion",
    details: [
      "The Preset Pill (e.g., Plain · Casual · Short) opens the slide-up Adjust sheet for Style, Length, Tone, Approach, and 6 Generation options.",
      "Insert into reply drops the draft into X's reply composer and verifies placement; Copy and Regenerate sit right beside it.",
    ],
  },
  {
    id: "angle",
    num: 6,
    name: "Angle Steering Bar & Suggestion Tray",
    subtitle: "Your thought comes first",
    details: [
      "Type a rough 4–5 word note (e.g., 'postgres keys saved me twice') and press Enter to steer the reply around your real experience.",
      "Contextual chips appear above the bar—pre-draft angles (Personal experience, Nuanced pushback) and post-draft nudges (Punchier, No emojis, Understated).",
    ],
  },
];

/** Interactive side-panel anatomy diagram with clickable UI zones. */
export function SidepanelVisualTour() {
  const [selected, setSelected] = React.useState<ZoneId>("canvas");
  const { insert, modifier, redo } = useShortcutLabels();
  const activeZone = ZONES.find((z) => z.id === selected) ?? ZONES[2];

  const zoneButtonClass = (id: ZoneId) =>
    cn(
      "w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer",
      selected === id
        ? "border-[var(--accent)] bg-[var(--accent-bg)] ring-1 ring-[var(--accent)]/40"
        : "border-[var(--border)] bg-[var(--inner-bg)] hover:border-[var(--border-strong)]",
    );

  const badgeNum = (num: number, id: ZoneId) => (
    <span
      className={cn(
        "size-5 rounded-full font-mono text-[10.5px] font-bold inline-flex items-center justify-center shrink-0",
        selected === id
          ? "bg-[var(--accent)] text-white"
          : "bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--fg)]",
      )}
    >
      {num}
    </span>
  );

  return (
    <div className="not-prose my-6 craft-frame frame-master">
      <div className="craft-inner p-4 sm:p-5 bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[var(--border)]">
          <div>
            <div className="text-[14px] font-semibold text-[var(--fg)]">
              Interactive Chrome Side Panel anatomy
            </div>
            <div className="text-[12px] text-[var(--muted-foreground)]">
              Click any numbered region of the panel to inspect how it works
            </div>
          </div>
          <span className="font-mono text-[11px] rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-0.5 text-[var(--muted-strong)]">
            Zone {activeZone.num} of 6
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Miniature Chrome Side Panel */}
          <div className="lg:col-span-6 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-3 space-y-2 shadow-sm">
            {/* Zone 1: Header */}
            <button
              type="button"
              onClick={() => setSelected("header")}
              aria-pressed={selected === "header"}
              className={zoneButtonClass("header")}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {badgeNum(1, "header")}
                  <span className="size-5 rounded-md bg-indigo-600 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                    <User className="size-3" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-[var(--fg)] truncate">
                    Free · 18 left
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--muted-strong)]">
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-[var(--good)]" />
                    Voice
                  </span>
                  <Moon className="size-3.5" aria-hidden="true" />
                </div>
              </div>
            </button>

            {/* Zone 2: Context Strip */}
            <button
              type="button"
              onClick={() => setSelected("context")}
              aria-pressed={selected === "context"}
              className={zoneButtonClass("context")}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {badgeNum(2, "context")}
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-[var(--fg)] truncate">
                      Maya Lin <span className="font-normal text-[var(--muted-foreground)]">@mayalin_builds</span>
                    </div>
                    <p className="text-[11px] text-[var(--muted-strong)] truncate">
                      Moving idempotency keys into Postgres made retries boring...
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[10px] font-mono text-[var(--muted-foreground)]">
                      <span className="inline-flex items-center gap-1">
                        <Link2 className="size-2.5" aria-hidden="true" /> link card
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="size-2.5" aria-hidden="true" /> 14 replies
                      </span>
                    </div>
                  </div>
                </div>
                <RefreshCw className="size-3.5 text-[var(--muted-foreground)] shrink-0 mt-0.5" aria-hidden="true" />
              </div>
            </button>

            {/* Zone 3: Draft Canvas */}
            <button
              type="button"
              onClick={() => setSelected("canvas")}
              aria-pressed={selected === "canvas"}
              className={zoneButtonClass("canvas")}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <div className="flex items-center gap-1.5">
                    {badgeNum(3, "canvas")}
                    <span className="text-[var(--muted-foreground)]">Replying to</span>
                    <span className="font-semibold text-[var(--accent)]">@mayalin_builds</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[var(--muted-strong)]">
                    <span className="inline-flex items-center gap-1">
                      <History className="size-3" aria-hidden="true" /> 2/3
                    </span>
                    <span>96/280</span>
                  </div>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[var(--fg)]">
                  Idempotency keys in Postgres saved our checkout twice too. Memory works until a deploy lands mid-retry.
                </p>
              </div>
            </button>

            {/* Zone 4: Chips + Feedback */}
            <button
              type="button"
              onClick={() => setSelected("chips")}
              aria-pressed={selected === "chips"}
              className={zoneButtonClass("chips")}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <div className="flex items-center gap-1.5">
                    {badgeNum(4, "chips")}
                    <span className="font-medium text-[var(--muted-strong)]">Refinement chips &amp; rating</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--muted-foreground)]">
                    <ThumbsUp className="size-3 text-[var(--good)]" aria-hidden="true" />
                    <ThumbsDown className="size-3" aria-hidden="true" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {["Shorter", "More direct", "Humanize", "Add humor", "+ Question"].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-strong)]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </button>

            {/* Zone 5: Bottom Dock */}
            <button
              type="button"
              onClick={() => setSelected("dock")}
              aria-pressed={selected === "dock"}
              className={zoneButtonClass("dock")}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10.5px]">
                  <div className="flex items-center gap-1.5">
                    {badgeNum(5, "dock")}
                    <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[var(--muted-strong)]">
                      Plain · Casual · Short
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[var(--fg)] font-medium">
                    <SlidersHorizontal className="size-3" aria-hidden="true" /> Adjust
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="flex-1 rounded-lg bg-[var(--cta-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--cta-fg)] inline-flex items-center justify-center gap-1.5">
                    <Send className="size-3" aria-hidden="true" />
                    <span>Insert into reply</span>
                    <kbd className="font-mono text-[9.5px] opacity-85">{insert}</kbd>
                  </span>
                  <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] text-[var(--muted-strong)]">
                    Copy
                  </span>
                  <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] text-[var(--muted-strong)]">
                    Regen
                  </span>
                </div>
              </div>
            </button>

            {/* Zone 6: Angle Bar */}
            <button
              type="button"
              onClick={() => setSelected("angle")}
              aria-pressed={selected === "angle"}
              className={zoneButtonClass("angle")}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  {badgeNum(6, "angle")}
                  <PenLine className="size-3 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <span className="text-[var(--muted-foreground)] truncate">
                    Add your angle (optional)…
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[var(--muted-foreground)] shrink-0">
                  Enter ↵
                </span>
              </div>
            </button>
          </div>

          {/* Right: Zone Inspector */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelected(z.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer",
                    selected === z.id
                      ? "border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--fg)]"
                      : "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--muted-foreground)] hover:text-[var(--fg)]",
                  )}
                >
                  <span className="font-mono text-[10px] font-bold">{z.num}</span>
                  <span>{z.name.split(",")[0]}</span>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--accent)]">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {activeZone.subtitle}
                </span>
                <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                  {modifier}Z / {redo}
                </span>
              </div>

              <h3 className="font-display text-[18px] font-bold text-[var(--fg)] leading-snug">
                {activeZone.num}. {activeZone.name}
              </h3>

              <ul className="space-y-2 text-[13.5px] leading-relaxed text-[var(--muted-strong)]">
                {activeZone.details.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="size-1.5 rounded-full bg-[var(--accent)] mt-2 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
