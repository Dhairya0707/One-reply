"use client";

import * as React from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/wensity/accordion";

const FAQS = [
  {
    id: "voice",
    question: "1. How does OneReply match my voice?",
    answer:
      "Paste a few of your real X posts or write simple rules in Voice Studio. Every reply drafted in the side panel follows those rules.",
  },
  {
    id: "autopost",
    question: "2. Does OneReply auto-post on my account?",
    answer:
      "No. It only drafts inside the Chrome side panel and inserts text when you click Insert. You always review and post yourself.",
  },
  {
    id: "privacy",
    question: "3. What happens to the posts I reply to?",
    answer:
      "Only the open post you ask to reply to is used to draft your response. Your data is never sold.",
  },
  {
    id: "pricing",
    question: "4. What is included in the Free plan?",
    answer:
      "20 reply drafts every day (resetting at midnight UTC) with tone and length presets, no credit card required.",
  },
  {
    id: "shortcut",
    question: "5. Are there keyboard shortcuts?",
    answer:
      "Yes. Press Command+Enter (or Ctrl+Enter on Windows and Linux) inside the side panel to draft.",
  },
  {
    id: "cancel",
    question: "6. Can I cancel Creator anytime?",
    answer:
      "Yes. Creator is $4.99/month with no lock-in and can be canceled anytime from your dashboard.",
  },
] as const;

export function FaqSection() {
  return (
    <section
      id="faq"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 lg:py-24 scroll-mt-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Heading + Direct Contact Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div>
            <h2
              className="text-title text-[clamp(1.7rem,3vw,2.25rem)] leading-[1.12] text-[var(--fg)] tracking-tight"
              style={{ textWrap: "balance" }}
            >
              Frequently asked questions
            </h2>
            <p className="text-body mt-3 text-[15px] text-[var(--muted-foreground)] max-w-[380px]">
              Quick answers on voice setup, privacy, and plans before you
              install.
            </p>
          </div>

          <div className="craft-frame frame-card max-w-[380px]">
            <div className="craft-inner p-5 bg-[var(--surface)] relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-[var(--accent)]/12 blur-2xl"
              />

              <div className="relative z-10 space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] flex items-center justify-center shrink-0">
                    <OneReplyMark size={16} />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[13px] font-semibold text-[var(--fg)]">
                      OneReply Support
                    </div>
                    <div className="text-[11.5px] text-[var(--muted-foreground)]">
                      Built for X · Human replies
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--fg)]">
                    Still have a question?
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-[var(--muted-foreground)]">
                    Ask about Voice Studio, privacy, or plans and hear back from
                    us directly.
                  </p>
                </div>

                <a
                  href="mailto:support@onereply.app"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--inner-bg)] hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/10 px-3.5 py-2.5 text-[13px] font-medium text-[var(--fg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Mail className="size-3.5 text-[var(--accent)] shrink-0" />
                  <span>Email support@onereply.app</span>
                  <ArrowUpRight className="size-3.5 text-[var(--muted-foreground)] shrink-0" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Separated Pill-Card Accordion */}
        <div className="lg:col-span-7">
          <Accordion
            type="single"
            variant="faq"
            collapsible
            defaultValue="voice"
            className="flex flex-col gap-2.5"
          >
            {FAQS.map((item) => (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors duration-150 hover:border-[var(--accent)]/30 data-[open]:border-[var(--accent)]/45 data-[open]:bg-[var(--inner-bg)]/50"
              >
                <AccordionTrigger className="px-4 sm:px-5 py-4 text-[14.5px] sm:text-[15px] font-medium text-[var(--fg)] cursor-pointer hover:bg-transparent">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="[&>div]:p-0">
                  <div className="px-4 sm:px-5 pb-4 text-[14px] leading-relaxed text-[var(--muted-foreground)]">
                    {item.answer}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
