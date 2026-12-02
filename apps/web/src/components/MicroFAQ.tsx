"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FAQItem {
  q: string;
  a: string;
}

const FAQS: FAQItem[] = [
  {
    q: "Does OneReply auto-post replies on X without my approval?",
    a: "Never. OneReply is strictly a drafting companion. It drops suggested text into the active reply composer so you have 100% human control before publishing.",
  },
  {
    q: "How does the dual-track voice profiling engine work?",
    a: "OneReply can scan up to 40 of your original posts and 50 genuine replies from your own X profile. The samples stay in Chrome local storage until you choose Synthesize voice profile; that action sends the selected samples to OneReply's API and its AI providers to generate the profile.",
  },
  {
    q: "Why does OneReply ban em dashes and generic praise?",
    a: "Em dashes and openings like 'Fascinating perspective!' are the single biggest dead giveaways of robotic AI text. OneReply's deterministic linter purges these tropes before drafts reach your screen.",
  },
  {
    q: "How does the Chrome side panel connect to my web account?",
    a: "When you sign in on the website with the extension installed, the dashboard creates an extension session token through Clerk and sends it to the extension with a page message. The extension stores the token in Chrome local storage.",
  },
  {
    q: "What happens if I exceed my daily generation quota?",
    a: "Free accounts are configured for 20 generations per UTC day, reset at midnight UTC. Creator accounts are configured for 500 per UTC day. Billing is not connected yet, so a Creator subscription cannot currently be purchased in the app.",
  },
  {
    q: "Can I customize specific vocabulary or banned words?",
    a: "Yes. In the Voice Studio tab (or Dashboard), you have a 400-character custom rules editor where you can forbid specific phrases, enforce lowercase styling, or steer toward engineering tradeoffs.",
  },
];

export function MicroFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-16 sm:py-20 scroll-mt-20 w-full">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="tag font-mono text-[10.5px]">Clear Answers</span>
        <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--fg)] mt-3 leading-tight">
          Frequently asked questions
        </h2>
        <p className="text-sm sm:text-base text-[var(--muted)] mt-2 leading-relaxed">
          Everything you need to know about privacy, voice calibration, and the extension.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 w-full items-start">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx} className="craft-frame frame-card">
              <div className="craft-inner">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 sm:p-6 flex items-start justify-between text-left gap-4 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Beveled Squircle Inset Icon Tile */}
                    <span className="relative inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-[8px] text-white bg-gradient-to-b from-indigo-500 to-indigo-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] mt-0.5">
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                      <span className="text-[10.5px] font-bold font-mono">?</span>
                    </span>
                    <span className="font-display font-bold text-sm sm:text-[14.5px] text-[var(--fg)] tracking-tight leading-snug">
                      {faq.q}
                    </span>
                  </div>

                  <div
                    className={`tile w-6 h-6 rounded-md shrink-0 flex items-center justify-center transition-transform duration-200 mt-0.5 ${
                      isOpen ? "rotate-180 text-[var(--fg)]" : "text-[var(--muted)]"
                    }`}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-0 text-xs sm:text-sm text-[var(--muted)] leading-relaxed animate-in fade-in duration-200 pl-14">
                    <p className="pt-2 hairline-t">{faq.a}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
