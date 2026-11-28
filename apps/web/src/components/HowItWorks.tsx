import * as React from "react";
import { Marker } from "@/components/wensity/marker";

const STEPS = [
  {
    number: 1,
    title: "Read the post",
    description:
      "Open the side panel on any X thread to bring the post and quote into context.",
  },
  {
    number: 2,
    title: "Shape the angle",
    description:
      "Jot a quick thought and pick your tone, length, or Voice Studio rules.",
  },
  {
    number: 3,
    title: "Insert into X",
    description:
      "Review the clean draft and drop it into the X reply box in one click.",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 scroll-mt-10 sm:scroll-mt-8"
    >
      <div className="max-w-[520px] mb-12">
        <h2 className="text-title text-[clamp(1.7rem,3.2vw,2.35rem)] text-[var(--fg)]">
          Three steps, zero tab switching
        </h2>
        <p className="text-body mt-3 text-[var(--muted-foreground)]">
          Sits beside your feed so replying stays fast and sounds like you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[var(--border)]">
        {STEPS.map((step, index) => (
          <div
            key={step.number}
            className={`pt-7 pb-6 md:py-8 ${
              index > 0
                ? "border-t md:border-t-0 md:border-l border-[var(--border)] md:pl-8"
                : ""
            } ${index < STEPS.length - 1 ? "md:pr-8" : ""}`}
          >
            <div className="flex items-center gap-3 mb-3">
              <Marker
                variant="numbered"
                number={step.number}
                tone="brand"
                size="md"
              />
              <h3 className="text-heading text-[18px] text-[var(--fg)]">
                {step.title}
              </h3>
            </div>
            <p className="text-body text-[15px] text-[var(--muted-foreground)] leading-relaxed">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
