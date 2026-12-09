import * as React from "react";
import { ArrowRight, Bot, CheckCircle2, Copy, ExternalLink, Feather, MessageSquareText, PenLine, Pencil, Sparkles } from "lucide-react";

const CHATGPT_STEPS = [
  { num: 1, label: "Copy post", Icon: Copy },
  { num: 2, label: "Open ChatGPT", Icon: ExternalLink },
  { num: 3, label: "Explain context", Icon: MessageSquareText },
  { num: 4, label: "Write prompt", Icon: PenLine },
  { num: 5, label: "Copy and edit", Icon: Pencil },
] as const;

const ONEREPLY_STEPS = [
  { num: 1, label: "Add your thought", Icon: Feather },
  { num: 2, label: "Generate & insert", Icon: Sparkles },
] as const;

export function WorkflowCompare() {
  return (
    <div className="not-prose my-6 space-y-3">
      <div className="craft-frame frame-card">
        <div className="craft-inner p-3.5 sm:p-4 space-y-3 bg-[var(--surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--fg)]">
              From reading a post to inserting a reply
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--muted-foreground)]">
              <span>5 steps</span>
              <ArrowRight className="size-3" aria-hidden="true" />
              <span className="text-[var(--accent)] font-semibold">2 steps</span>
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div className="md:w-[116px] shrink-0 text-[12.5px] font-medium text-[var(--muted-foreground)]">
                Manual ChatGPT
              </div>
              <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {CHATGPT_STEPS.map(({ num, label, Icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-1.5 text-[12px] text-[var(--muted-strong)]"
                  >
                    <span className="size-4 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[10px] font-semibold flex items-center justify-center shrink-0">
                      {num}
                    </span>
                    <Icon className="size-3.5 shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div className="md:w-[116px] shrink-0 text-[12.5px] font-semibold text-[var(--fg)]">
                OneReply
              </div>
              <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="grid grid-cols-2 gap-2 md:w-[46%]">
                  {ONEREPLY_STEPS.map(({ num, label, Icon }) => (
                    <div
                      key={label}
                      className="flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-bg)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--fg)]"
                    >
                      <span className="size-4 rounded-full bg-[var(--accent)] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                        {num}
                      </span>
                      <Icon className="size-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </div>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--good-border)] bg-[var(--good-bg)] px-3 py-1 text-[12px] font-medium text-[var(--fg)] w-fit">
                  <CheckCircle2 className="size-3.5 text-[var(--good)] shrink-0" aria-hidden="true" />
                  <span>You review and hit Reply</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="craft-frame frame-card">
          <div className="craft-inner h-full p-4 sm:p-5 bg-[var(--surface)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--muted-strong)]">
                <Bot className="size-4 text-[var(--muted-foreground)]" aria-hidden="true" />
                <span>Unprompted generic AI</span>
              </div>
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-300">
                Typical tells
              </span>
            </div>
            <p className="text-[14px] leading-relaxed text-[var(--muted-strong)]">
              &ldquo;Spot on! Moving to Postgres for idempotency is such a game-changer for
              reliability and scale. Congrats on shipping!&rdquo;
            </p>
            <div className="mt-auto pt-2 border-t border-[var(--border)] text-[12px] text-[var(--muted-foreground)]">
              Empty praise opener, generic claim, nothing from your actual experience.
            </div>
          </div>
        </div>

        <div className="craft-frame frame-master">
          <div className="craft-inner h-full p-4 sm:p-5 bg-[var(--surface)] border border-[var(--accent-border)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--fg)]">
                <Sparkles className="size-4 text-[var(--accent)]" aria-hidden="true" />
                <span>OneReply + your rough note</span>
              </div>
              <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg)]">
                In your voice
              </span>
            </div>
            <p className="text-[14.5px] leading-relaxed text-[var(--fg)]">
              &ldquo;Idempotency keys in Postgres saved me twice last month too.&rdquo;
            </p>
            <div className="mt-auto pt-2 border-t border-[var(--border)] text-[12px] text-[var(--muted-strong)]">
              Direct, specific to the post, zero invented claims.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
