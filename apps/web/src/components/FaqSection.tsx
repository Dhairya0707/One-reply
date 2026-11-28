"use client";

import * as React from "react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/wensity/accordion";

const FAQS = [
  {
    id: "voice",
    question: "How does OneReply match my voice?",
    answer:
      "Paste a few of your real X posts or write simple rules in Voice Studio. Every reply drafted in the side panel follows those rules.",
  },
  {
    id: "autopost",
    question: "Does OneReply auto-post on my account?",
    answer:
      "No. It only drafts inside the Chrome side panel and inserts text when you click Insert. You always review and post yourself.",
  },
  {
    id: "privacy",
    question: "What happens to the posts I reply to?",
    answer:
      "Only the open post you ask to reply to is used to draft your response. Your data is never sold.",
  },
  {
    id: "pricing",
    question: "What is included in the Free plan?",
    answer:
      "20 reply drafts every day (resetting at midnight UTC) with tone and length presets, no credit card required.",
  },
  {
    id: "shortcut",
    question: "Are there keyboard shortcuts?",
    answer:
      "Yes. Press Command+Enter (or Ctrl+Enter on Windows and Linux) inside the side panel to draft.",
  },
  {
    id: "cancel",
    question: "Can I cancel Creator anytime?",
    answer:
      "Yes. Creator is $4.99/month with no lock-in and can be canceled anytime from your dashboard.",
  },
] as const;

export function FaqSection() {
  return (
    <section
      id="faq"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 scroll-mt-10 sm:scroll-mt-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <h2 className="text-title text-[clamp(1.7rem,3vw,2.2rem)] text-[var(--fg)]">
            Questions and answers
          </h2>
          <p className="text-body mt-3 text-[var(--muted-foreground)]">
            Quick answers on voice setup, privacy, and plans.
          </p>
        </div>

        <div className="lg:col-span-8">
          <Accordion type="single" variant="faq" collapsible defaultValue="voice">
            {FAQS.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
