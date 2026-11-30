"use client";

import * as React from "react";
import Image from "next/image";
import {
  ArrowUp,
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  Feather,
  MessageSquareText,
  PenLine,
  Pencil,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CHATGPT_STEPS = [
  { num: 1, label: "Copy post", Icon: Copy },
  { num: 2, label: "Open ChatGPT", Icon: ExternalLink },
  { num: 3, label: "Explain context", Icon: MessageSquareText },
  { num: 4, label: "Write prompt", Icon: PenLine },
  { num: 5, label: "Copy and edit", Icon: Pencil },
] as const;

const ONEREPLY_STEPS = [
  { num: 1, label: "Add your thought", Icon: Feather },
  { num: 2, label: "Generate and insert", Icon: Sparkles },
] as const;

const STEP_MS = 400; // Same speed per step: OneReply finishes at ~800ms, ChatGPT at ~2000ms
const TOTAL_RACE_MS = CHATGPT_STEPS.length * STEP_MS + 150;

export function WhyOneReplySection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const raceRef = React.useRef<HTMLDivElement>(null);
  const [inView, setInView] = React.useState(false);
  const [raceStarted, setRaceStarted] = React.useState(false);
  const [raceMs, setRaceMs] = React.useState(0);
  const [picked, setPicked] = React.useState<"generic" | "onereply" | null>(
    null
  );

  React.useEffect(() => {
    const el = sectionRef.current;
    const raceEl = raceRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setInView(true);
      setRaceStarted(true);
      setRaceMs(TOTAL_RACE_MS);
      return;
    }

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          sectionObserver.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    sectionObserver.observe(el);

    let raceObserver: IntersectionObserver | null = null;
    if (raceEl) {
      raceObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setRaceStarted(true);
            raceObserver?.disconnect();
          }
        },
        { threshold: 0.55, rootMargin: "0px 0px -10% 0px" }
      );
      raceObserver.observe(raceEl);
    }

    return () => {
      sectionObserver.disconnect();
      raceObserver?.disconnect();
    };
  }, []);

  React.useEffect(() => {
    if (!raceStarted) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setRaceMs(TOTAL_RACE_MS);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= TOTAL_RACE_MS) {
        setRaceMs(TOTAL_RACE_MS);
        return;
      }
      setRaceMs(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [raceStarted]);

  const chatgptProgress = Math.min(1, raceMs / (CHATGPT_STEPS.length * STEP_MS));
  const onereplyProgress = Math.min(
    1,
    raceMs / (ONEREPLY_STEPS.length * STEP_MS)
  );
  const chatgptActiveCount = Math.min(
    CHATGPT_STEPS.length,
    Math.floor(raceMs / STEP_MS) + (raceStarted && raceMs > 0 ? 1 : 0)
  );
  const onereplyActiveCount = Math.min(
    ONEREPLY_STEPS.length,
    Math.floor(raceMs / STEP_MS) + (raceStarted && raceMs > 0 ? 1 : 0)
  );
  const onereplyDone = onereplyProgress >= 1;

  return (
    <section
      ref={sectionRef}
      id="why-onereply"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-24 pb-12 sm:pb-16 lg:pb-24 scroll-mt-24"
    >
      {/* Subtle chapter transition hairline from Product Demo */}
      <div
        aria-hidden="true"
        className="mx-auto max-w-[240px] h-px bg-gradient-to-r from-transparent via-[var(--border)] to-transparent mb-8 sm:mb-10"
      />

      {/* 1. Centered Header */}
      <div className="mx-auto max-w-[700px] text-center mb-6 sm:mb-7">
        <h2
          className="text-title text-[clamp(1.6rem,2.9vw,2.25rem)] leading-[1.15] text-[var(--fg)] tracking-tight"
          style={{ textWrap: "balance" }}
        >
          Your replies should sound like you. Not like AI.
        </h2>
        <p
          className="text-body mx-auto mt-3.5 max-w-[580px] text-[15px] text-[var(--muted-foreground)]"
          style={{ textWrap: "balance" }}
        >
          Same post. Same thoughts. A more natural way to join the
          conversation.
        </p>
      </div>

      {/* 2. Slim Shared Input Strip + Short Connector Stub */}
      <div
        className={cn(
          "mx-auto max-w-[840px] transition-all duration-500 motion-reduce:transition-none",
          inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2.5"
        )}
      >
        <div className="craft-frame frame-card">
          <div className="craft-inner px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex-1 min-w-0 flex items-center gap-2.5">
              <Image
                src="/demo/avatar-devon.jpg"
                alt="Devon Brooks"
                width={32}
                height={32}
                className="size-8 rounded-full object-cover shrink-0 border border-[var(--border)] select-none"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12px] leading-none">
                  <span className="font-semibold text-[var(--fg)] truncate">
                    Devon Brooks
                  </span>
                  <span className="text-[var(--muted-foreground)] truncate">
                    @devon_builds
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-snug text-[var(--fg)] line-clamp-2 sm:line-clamp-1">
                  Moving idempotency keys out of memory into Postgres made
                  retries boring again.
                </p>
              </div>
            </div>

            <div className="sm:max-w-[330px] shrink-0 rounded-lg border border-dashed border-[var(--border)] bg-[var(--inner-bg)] px-3 py-1.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wider text-[var(--muted-foreground)] select-none">
                <span className="size-1.5 rounded-full bg-[var(--accent)]" />
                <span>Rough note</span>
              </div>
              <p className="mt-0.5 text-[12.5px] italic leading-snug text-[var(--fg)]">
                &ldquo;same here, idempotency in pg saved me twice last
                month&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Short Split Connector Stub */}
        <div
          aria-hidden="true"
          className="relative mx-auto h-5 sm:h-6 w-full max-w-[560px]"
        >
          <div className="sm:hidden mx-auto h-full w-px bg-[var(--border)]" />
          <svg
            viewBox="0 0 560 24"
            fill="none"
            className="hidden sm:block w-full h-full overflow-visible"
            preserveAspectRatio="none"
          >
            <path
              d="M280 0 V10 C280 12 278 12 276 12 H130 C128 12 126 14 126 16 V24"
              stroke="var(--border)"
              strokeWidth="1.25"
            />
            <path
              d="M280 0 V10 C280 12 282 12 284 12 H430 C432 12 434 14 434 16 V24"
              stroke="var(--border)"
              strokeWidth="1.25"
            />
            <circle cx="280" cy="2" r="2" fill="var(--muted-foreground)" />
            <circle cx="126" cy="22" r="2" fill="var(--muted-foreground)" />
            <circle cx="434" cy="22" r="2" fill="var(--accent)" />
          </svg>
        </div>
      </div>

      {/* 3. Two Equal-Height X-Style Reply Cards */}
      <div
        className={cn(
          "transition-all duration-500 delay-75 motion-reduce:transition-none",
          inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2.5"
        )}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Left: Generic AI (readable flow, subtle red underlines + secondary legend) */}
          <div
            className={cn(
              "craft-frame frame-card h-full opacity-90 transition-all",
              picked === "generic" && "ring-1 ring-[var(--border)]"
            )}
          >
            <div className="craft-inner h-full p-4 sm:p-5 bg-[var(--surface)] flex flex-col justify-start gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-7 rounded-full border border-[var(--border)] bg-[var(--inner-bg)] flex items-center justify-center shrink-0 text-[var(--muted-foreground)] select-none">
                    <Bot className="size-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="text-[12.5px] font-semibold text-[var(--muted-strong)] truncate select-none">
                      Generic AI
                    </div>
                    <div className="text-[11px] text-[var(--muted-foreground)] truncate select-none">
                      Replying to @devon_builds
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)] shrink-0 select-none">
                  <span className="size-1.5 rounded-full bg-rose-500/70" />
                  Generic output
                </span>
              </div>

              <p className="text-[14px] leading-[1.6] text-[var(--muted-strong)]">
                <span className="underline decoration-dotted decoration-rose-500/65 underline-offset-4">
                  Spot on!
                </span>{" "}
                Moving to Postgres for idempotency is{" "}
                <span className="underline decoration-dotted decoration-rose-500/65 underline-offset-4">
                  such a game-changer for reliability and scale.
                </span>{" "}
                Congrats on shipping!
              </p>

              <div className="mt-auto pt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted-foreground)]">
                <span>Could&apos;ve been sent by anyone. Probably was.</span>
                <span className="inline-flex items-center gap-2 text-[11px] text-rose-700/90 dark:text-rose-300/90 select-none">
                  <span className="underline decoration-dotted decoration-rose-500/65 underline-offset-2">
                    empty praise
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="underline decoration-dotted decoration-rose-500/65 underline-offset-2">
                    generic claim
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: OneReply (stronger emphasis, purple highlight from note, prominent "In your voice") */}
          <div
            className={cn(
              "craft-frame frame-master h-full transition-all",
              picked === "onereply" && "ring-1 ring-[var(--accent)]/60"
            )}
          >
            <div className="craft-inner h-full p-4 sm:p-5 border border-[var(--accent)]/40 bg-[var(--surface)] flex flex-col justify-start gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Image
                    src="/demo/avatar-user.jpg"
                    alt="Your account"
                    width={28}
                    height={28}
                    className="size-7 rounded-full object-cover border border-[var(--accent)]/40 shrink-0 select-none"
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-[12.5px] font-semibold text-[var(--fg)] truncate select-none">
                      OneReply
                    </div>
                    <div className="text-[11px] text-[var(--muted-foreground)] truncate select-none">
                      Replying to @devon_builds
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/45 bg-[var(--accent)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg)] shrink-0 select-none">
                  <Sparkles className="size-3 text-[var(--accent)]" />
                  In your voice
                </span>
              </div>

              <p className="text-[15px] leading-[1.6] text-[var(--fg)] font-normal">
                Idempotency keys in Postgres{" "}
                <span className="rounded bg-[var(--accent)]/12 px-1 py-0.5 underline decoration-dotted decoration-[var(--accent)]/80 underline-offset-4">
                  saved me twice last month
                </span>{" "}
                too.
              </p>

              <div className="mt-auto pt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted-foreground)]">
                <span>Your thought, your rhythm. You hit send.</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] select-none">
                  <span className="size-1.5 rounded-full bg-[var(--accent)]" />
                  from your note
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Centered tap interaction directly under the cards */}
        <div className="mt-2.5 hidden sm:flex items-center justify-center gap-2 text-[12px] text-[var(--muted-foreground)] select-none">
          <span>Which one would you reply back to?</span>
          <button
            type="button"
            onClick={() => setPicked("generic")}
            aria-pressed={picked === "generic"}
            className={cn(
              "rounded-md border px-2 py-0.5 text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
              picked === "generic"
                ? "border-[var(--border)] bg-[var(--inner-bg)] text-[var(--fg)]"
                : "border-[var(--border)] hover:text-[var(--fg)]"
            )}
          >
            Generic AI
          </button>
          <button
            type="button"
            onClick={() => setPicked("onereply")}
            aria-pressed={picked === "onereply"}
            className={cn(
              "rounded-md border px-2 py-0.5 text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
              picked === "onereply"
                ? "border-[var(--accent)]/45 bg-[var(--accent)]/10 text-[var(--fg)] font-medium"
                : "border-[var(--border)] hover:text-[var(--fg)]"
            )}
          >
            OneReply
          </button>
          {picked === "onereply" && (
            <span className="text-[var(--accent)] font-medium">
              Yeah, us too.
            </span>
          )}
          {picked === "generic" && (
            <span className="text-[var(--muted-foreground)]">
              Fair, though most scroll past it.
            </span>
          )}
        </div>
      </div>

      {/* 4. Refined Workflow Visualization (5 steps vs 2 steps) */}
      <div
        ref={raceRef}
        className="mt-5 mx-auto max-w-[920px] craft-frame frame-card select-none"
      >
        <div className="craft-inner p-4 sm:p-5 space-y-3.5">
          {/* Header row */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--fg)]">
              From post to reply
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--muted-foreground)]">
              <span>5 steps</span>
              <span aria-hidden="true">→</span>
              <span className="text-[var(--accent)] font-semibold">2 steps</span>
            </span>
          </div>

          <div className="space-y-3">
            {/* Track 1: Generic AI / ChatGPT (5 steps, muted neutral) */}
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div className="flex items-center justify-between md:w-[116px] shrink-0">
                <span className="text-[12.5px] font-medium text-[var(--muted-foreground)]">
                  Generic AI
                </span>
                <span className="md:hidden text-[11px] text-[var(--muted-foreground)]">
                  5 steps
                </span>
              </div>

              <div className="relative flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 items-center">
                {/* Horizontal track line on md+ */}
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[2px] bg-[var(--border)]/70 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-[var(--muted-foreground)]/50 rounded-full"
                    style={{ width: `${chatgptProgress * 100}%` }}
                  />
                </div>

                {CHATGPT_STEPS.map(({ num, label, Icon }, idx) => {
                  const active = idx < chatgptActiveCount;
                  return (
                    <div
                      key={label}
                      className={cn(
                        "relative z-10 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] bg-[var(--surface)] transition-colors",
                        active
                          ? "border-[var(--border)] text-[var(--fg)]"
                          : "border-[var(--border)]/60 text-[var(--muted-foreground)]"
                      )}
                    >
                      <span
                        className={cn(
                          "size-4 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 transition-colors",
                          active
                            ? "bg-[var(--inner-bg)] text-[var(--fg)] border border-[var(--border)]"
                            : "bg-[var(--inner-bg)] text-[var(--muted-foreground)]"
                        )}
                      >
                        {num}
                      </span>
                      <Icon
                        className="size-3.5 shrink-0 text-[var(--muted-foreground)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Track 2: OneReply (2 steps, purple accent + completion state) */}
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div className="flex items-center justify-between md:w-[116px] shrink-0">
                <span className="text-[12.5px] font-semibold text-[var(--fg)]">
                  OneReply
                </span>
                <span className="md:hidden text-[11px] font-semibold text-[var(--accent)]">
                  2 steps
                </span>
              </div>

              <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative w-full md:w-[40%] grid grid-cols-2 gap-2 items-center shrink-0">
                  {/* Horizontal accent track line on md+ */}
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[2px] bg-[var(--border)]/70 rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full bg-[var(--accent)] rounded-full"
                      style={{ width: `${onereplyProgress * 100}%` }}
                    />
                  </div>

                  {ONEREPLY_STEPS.map(({ num, label, Icon }, idx) => {
                    const active = idx < onereplyActiveCount;
                    return (
                      <div
                        key={label}
                        className={cn(
                          "relative z-10 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] bg-[var(--surface)] transition-colors",
                          active
                            ? "border-[var(--accent)]/50 text-[var(--fg)] font-medium"
                            : "border-[var(--border)] text-[var(--muted-foreground)]"
                        )}
                      >
                        <span
                          className={cn(
                            "size-4 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 transition-colors",
                            active
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--inner-bg)] text-[var(--muted-foreground)]"
                          )}
                        >
                          {num}
                        </span>
                        <Icon
                          className={cn(
                            "size-3.5 shrink-0",
                            active
                              ? "text-[var(--accent)]"
                              : "text-[var(--muted-foreground)]"
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-1 text-[12px] font-medium text-[var(--fg)] transition-opacity duration-300 motion-reduce:transition-none w-fit",
                    onereplyDone ? "opacity-100" : "opacity-0"
                  )}
                >
                  <CheckCircle2
                    className="size-3.5 text-[var(--accent)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Done. You hit send.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Closing Line + Quiet Demo Link */}
      <div className="mt-5 flex flex-col items-center text-center gap-1.5">
        <p className="text-[14px] font-medium text-[var(--fg)]">
          People reply back to people.
        </p>
        <a
          href="#demo"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors underline underline-offset-4 decoration-[var(--border)] hover:decoration-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          <span>See it in the demo</span>
          <ArrowUp className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
