import * as React from "react";
import { Check, Info, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Badge } from "@/components/wensity/badge";

const SHOTS = {
  hero: {
    dark: "/blog/screens/dark/screenshot-1-hero.png",
    light: "/blog/screens/light/screenshot-1-hero.png",
    alt: "OneReply Chrome side panel open alongside an X thread showing detected post context, generated reply, and refinement chips",
  },
  workflow: {
    dark: "/blog/screens/dark/screenshot-2-workflow.png",
    light: "/blog/screens/light/screenshot-2-workflow.png",
    alt: "OneReply three-step side panel workflow: read post context, shape your angle, and insert into the X reply composer",
  },
  adjust: {
    dark: "/blog/screens/dark/screenshot-3-personalization.png",
    light: "/blog/screens/light/screenshot-3-personalization.png",
    alt: "OneReply Adjust sheet displaying Style, Length, Tone, and Approach controls",
  },
  authentic: {
    dark: "/blog/screens/dark/screenshot-4-authentic.png",
    light: "/blog/screens/light/screenshot-4-authentic.png",
    alt: "Comparison of a generic AI reply versus a reply drafted with OneReply from a rough personal note",
  },
  capabilities: {
    dark: "/blog/screens/dark/screenshot-5-experience.png",
    light: "/blog/screens/light/screenshot-5-experience.png",
    alt: "Overview of OneReply Voice Studio, anti-AI output checks, thread context awareness, and keyboard shortcut insertion",
  },
} as const;

export function ProductShot({
  variant,
  caption,
}: {
  variant: keyof typeof SHOTS;
  caption?: string;
}) {
  const shot = SHOTS[variant];
  return (
    <figure className="not-prose my-6">
      <div className="craft-frame frame-card">
        <div className="craft-inner overflow-hidden bg-[var(--inner-bg)]">
          <img
            src={shot.dark}
            alt={shot.alt}
            width={1280}
            height={800}
            loading="lazy"
            className="w-full h-auto block [html.light_&]:hidden"
          />
          <img
            src={shot.light}
            alt={shot.alt}
            width={1280}
            height={800}
            loading="lazy"
            className="w-full h-auto hidden [html.light_&]:block"
          />
        </div>
      </div>
      {caption ? (
        <figcaption className="mt-2 text-center text-[12.5px] text-[var(--muted-foreground)]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: "note" | "tip" | "control";
  title?: string;
  children: React.ReactNode;
}) {
  const styles =
    type === "control"
      ? "border-[var(--good-border)] bg-[var(--good-bg)]"
      : "border-[var(--accent-border)] bg-[var(--accent-bg)]";
  const Icon = type === "control" ? ShieldCheck : type === "tip" ? Sparkles : Info;

  return (
    <div className={`not-prose my-5 rounded-xl border p-3.5 sm:p-4 ${styles}`}>
      <div className="flex items-start gap-2.5">
        <Icon
          className={`size-4 shrink-0 mt-0.5 ${
            type === "control" ? "text-[var(--good)]" : "text-[var(--accent)]"
          }`}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1 text-[14px] leading-relaxed text-[var(--fg)]">
          {title ? <div className="font-semibold text-[var(--fg)]">{title}</div> : null}
          <div className="text-[var(--muted-strong)] [&>p+p]:mt-1.5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FeatureGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="not-prose my-6 grid grid-cols-1 md:grid-cols-2 gap-3">
      {children}
    </div>
  );
}

export function FeatureCard({
  badge,
  title,
  what,
  when,
  benefit,
  example,
}: {
  badge: string;
  title: string;
  what: string;
  when: string;
  benefit: string;
  example?: string;
}) {
  return (
    <div className="craft-frame frame-card h-full">
      <div className="craft-inner h-full p-4 bg-[var(--surface)] flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold leading-snug tracking-tight text-[var(--fg)]">
            {title}
          </h3>
          <Badge variant="brand" size="sm" className="shrink-0">
            {badge}
          </Badge>
        </div>

        <dl className="space-y-1.5 text-[12.5px] leading-[1.5]">
          <div>
            <dt className="inline font-semibold text-[var(--fg)]">Does: </dt>
            <dd className="inline text-[var(--muted-strong)]">{what}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[var(--fg)]">Use when: </dt>
            <dd className="inline text-[var(--muted-strong)]">{when}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[var(--fg)]">Why: </dt>
            <dd className="inline text-[var(--muted-strong)]">{benefit}</dd>
          </div>
        </dl>

        {example ? (
          <div className="mt-auto rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-2 text-[12px] leading-snug text-[var(--muted-strong)]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] mr-1.5">
              Ex:
            </span>
            {example}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function UseCaseGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="not-prose my-6 grid grid-cols-1 md:grid-cols-2 gap-3">
      {children}
    </div>
  );
}

export function UseCaseCard({
  title,
  config,
  post,
  reply,
  why,
}: {
  title: string;
  config: string;
  post: string;
  reply: string;
  why: string;
}) {
  return (
    <div className="craft-frame frame-card h-full">
      <div className="craft-inner h-full p-4 bg-[var(--surface)] flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h3 className="font-display text-[14.5px] font-semibold leading-snug text-[var(--fg)]">
            {title}
          </h3>
          <span className="font-mono text-[10.5px] rounded-full border border-[var(--border)] bg-[var(--inner-bg)] px-2 py-0.5 text-[var(--muted-strong)]">
            {config}
          </span>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] px-2.5 py-2 text-[12px] leading-snug text-[var(--muted-foreground)]">
          <span className="font-semibold text-[var(--fg)]">Post: </span>
          {post}
        </div>

        <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-2 text-[12.5px] leading-snug text-[var(--fg)]">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] mr-1.5">
            Draft:
          </span>
          {reply}
        </div>

        <p className="mt-auto text-[12px] leading-snug text-[var(--muted-strong)]">{why}</p>
      </div>
    </div>
  );
}

export function PricingOverview() {
  const tiers = [
    {
      name: "Free",
      price: "$0",
      period: "/month",
      badge: "No card required",
      highlight: false,
      summary: "Daily X reply drafting with full extension and Voice Studio access.",
      items: [
        "20 AI actions/day (generations + enhancements)",
        "100 draft refinements/day",
        "5 Voice Studio syntheses/day",
        "All Style, Tone, Length & Approach controls",
      ],
    },
    {
      name: "Creator",
      price: "$4.99",
      period: "/month",
      badge: "Higher volume",
      highlight: true,
      summary: "For founders, writers, and active creators replying across threads daily.",
      items: [
        "500 AI actions/day (generations + enhancements)",
        "2,500 draft refinements/day",
        "25 Voice Studio syntheses/day",
        "Manage or cancel anytime via Dodo Payments",
      ],
    },
    {
      name: "Legend",
      price: "Coming soon",
      period: "",
      badge: "Planned",
      highlight: false,
      summary: "Future tier for high-volume workflows, multiple voice profiles, and premium models.",
      items: [
        "Higher daily generation limits",
        "Multiple personal voice profiles",
        "Advanced personalization controls",
        "Premium model access",
      ],
    },
  ];

  return (
    <div className="not-prose my-6 space-y-2.5">
      {tiers.map((tier) => (
        <div
          key={tier.name}
          className={`craft-frame ${tier.highlight ? "frame-master" : "frame-card"}`}
        >
          <div className="craft-inner p-4 sm:p-4.5 bg-[var(--surface)] grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-center">
            <div className="space-y-1 md:border-r md:border-[var(--border)] md:pr-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[16px] font-semibold text-[var(--fg)]">
                  {tier.name}
                </h3>
                <Badge variant={tier.highlight ? "brand" : "neutral"} size="sm">
                  {tier.badge}
                </Badge>
              </div>
              <div className="flex items-baseline gap-1 pt-0.5">
                <span className="font-display text-[22px] font-bold tracking-tight text-[var(--fg)]">
                  {tier.price}
                </span>
                {tier.period ? (
                  <span className="text-[12.5px] text-[var(--muted-foreground)]">
                    {tier.period}
                  </span>
                ) : null}
              </div>
              <p className="text-[12px] text-[var(--muted-foreground)] leading-snug">
                {tier.summary}
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--muted-strong)]">
              {tier.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    className={`size-3.5 shrink-0 mt-0.5 ${
                      tier.highlight ? "text-[var(--accent)]" : "text-[var(--muted-foreground)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FaqGroup({ children }: { children: React.ReactNode }) {
  return <div className="not-prose my-5 space-y-2">{children}</div>;
}

export function FaqItem({
  question,
  children,
}: {
  question: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] open:border-[var(--accent-border)] transition-colors">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-[14.5px] font-semibold text-[var(--fg)] select-none">
        <span>{question}</span>
        <Zap
          className="size-3.5 shrink-0 text-[var(--muted-foreground)] group-open:text-[var(--accent)] transition-colors"
          aria-hidden="true"
        />
      </summary>
      <div className="px-4 pb-3.5 pt-0 text-[13.5px] leading-relaxed text-[var(--muted-strong)] [&>p+p]:mt-1.5">
        {children}
      </div>
    </details>
  );
}

export function FaqList({
  items,
}: {
  items: Array<{ q: string; a: string }>;
}) {
  return (
    <FaqGroup>
      {items.map((item) => (
        <FaqItem key={item.q} question={item.q}>
          <p>{item.a}</p>
        </FaqItem>
      ))}
    </FaqGroup>
  );
}
