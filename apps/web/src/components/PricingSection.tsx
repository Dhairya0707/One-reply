"use client";

import { trackEvent } from "@/lib/analytics";

import * as React from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import Link from "next/link";
import { SignedIn, SignedOut, SignUpButton } from "@clerk/nextjs";
import {
  ArrowUpRight,
  Check,
  Cpu,
  Layers,
  PanelRight,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { openBetaWaitlistModal } from "@/components/AnnouncementBar";
import { cn } from "@/lib/utils";

interface PlanFeature {
  label: string;
  Icon: LucideIcon;
}

interface PlanTier {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  includesLabel: string;
  features: PlanFeature[];
  ctaLabel: string;
  href?: string;
  recommended?: boolean;
  disabled?: boolean;
  waitlist?: boolean;
  badge?: string;
  inheritedLabel?: string;
}

const PLANS: PlanTier[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "/month",
    description: "Try OneReply in your daily X workflow with no card required.",
    includesLabel: "Free includes",
    features: [
      { label: "20 AI actions per day (resets UTC)", Icon: Zap },
      { label: "Chrome side panel with thread context", Icon: PanelRight },
      { label: "Deterministic anti-AI linter", Icon: ShieldCheck },
      { label: "Basic tone and length presets", Icon: SlidersHorizontal },
    ],
    ctaLabel: "Get started free",
    href: "/sign-up",
  },
  {
    id: "creator",
    name: "Creator",
    price: "$4.99",
    period: "/month",
    description: "Built for builders and creators replying consistently every day.",
    includesLabel: "Creator includes",
    features: [
      { label: "500 AI actions per day", Icon: Zap },
      { label: "Custom Voice Studio profile", Icon: Sparkles },
      { label: "1-tap draft refinements", Icon: Wand2 },

    ],
    ctaLabel: "Join beta waitlist",
    waitlist: true,
    recommended: true,
    badge: "Beta: 1 mo free",
    inheritedLabel: "Everything in Free",
  },
  {
    id: "legend",
    name: "Legend",
    price: "Coming soon",
    period: "",
    description: "A future plan for high-volume reply workflows.",
    includesLabel: "Planned for Legend",
    features: [
      { label: "Higher generation limits", Icon: Zap },
      { label: "Multiple personal voice profiles", Icon: Layers },
      { label: "Advanced personalization", Icon: SlidersHorizontal },
      { label: "Premium model access", Icon: Cpu },
    ],
    ctaLabel: "Coming soon",
    disabled: true,
  },
];


function AnimatedPrice({ value, label }: { value: number; label: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.7 });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const decimals = label.split(".")[1]?.length ?? 0;
  const display = useTransform(count, (current) => `$${current.toFixed(decimals)}`);

  React.useEffect(() => {
    if (!isInView) return;
    if (reduceMotion) {
      count.set(value);
      return;
    }

    const animation = animate(count, value, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => animation.stop();
  }, [count, isInView, reduceMotion, value]);

  return (
    <span
      ref={ref}
      aria-label={label}
      className="text-title text-[2rem] leading-none tabular-nums"
    >
      <motion.span aria-hidden="true">{display}</motion.span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 lg:py-24 scroll-mt-32"
    >
      <div className="mx-auto max-w-[580px] text-center mb-12">
        <h2
          className="text-title text-[clamp(1.7rem,3.2vw,2.35rem)] text-[var(--fg)] tracking-tight"
          style={{ textWrap: "balance" }}
        >
          Current plan limits
        </h2>
        <p
          className="text-body mt-3 text-[var(--muted-foreground)]"
          style={{ textWrap: "balance" }}
        >
          Free accounts include 20 generations a day. Creator accounts include
          500. Paid billing is disabled during beta — join the waitlist for a
          1-month free Creator trial.
        </p>
      </div>

      <div className="mx-auto grid max-w-[1160px] grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              "relative craft-frame",
              plan.recommended ? "frame-master" : "frame-card"
            )}
          >
            {/* Floating "Most popular" pill on top edge */}
            {plan.recommended && plan.badge ? (
              <div className="absolute -top-3 inset-x-0 z-20 flex justify-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6d4aff] px-3 py-0.5 text-[11px] font-semibold text-white shadow-sm select-none">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {plan.badge}
                </span>
              </div>
            ) : null}

            <div className="craft-inner h-full flex flex-col overflow-hidden bg-[var(--surface)]">
              {/* Top Zone: Clean unified header separated by hairline */}
              <div
                className={cn(
                  "p-5 sm:p-6 border-b border-[var(--border)]",
                  plan.recommended &&
                    "bg-[var(--accent)]/[0.04] dark:bg-[var(--accent)]/[0.08]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[18px] font-semibold text-[var(--fg)]">
                    {plan.name}
                  </h3>
                  {!plan.recommended && plan.badge ? (
                    <Badge variant="neutral" size="sm">
                      {plan.badge}
                    </Badge>
                  ) : null}
                </div>

                <p className="mt-1.5 text-[13.5px] leading-snug text-[var(--muted-foreground)] min-h-[38px]">
                  {plan.description}
                </p>

                <div className="mt-4 flex items-baseline gap-1">
                  {plan.price.startsWith("$") ? (
                    <AnimatedPrice
                      value={Number(plan.price.slice(1))}
                      label={plan.price}
                    />
                  ) : (
                    <span className="text-title text-[2rem] leading-none text-[var(--fg)]">
                      {plan.price}
                    </span>
                  )}
                  {plan.period ? (
                    <span className="text-[13px] text-[var(--muted-foreground)]">
                      {plan.period}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4">
                  {plan.waitlist ? (
                    <Button
                      type="button"
                      variant={plan.recommended ? "default" : "secondary"}
                      size="md"
                      onClick={openBetaWaitlistModal}
                      className={cn(
                        "w-full inline-flex items-center justify-center gap-1.5",
                        plan.recommended &&
                          "bg-[#6d4aff] text-white hover:bg-[#5e3cf0] border-0"
                      )}
                    >
                      <span>{plan.ctaLabel}</span>
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Button>
                  ) : plan.disabled || !plan.href ? (
                    <Button
                      variant="secondary"
                      size="md"
                      className="w-full"
                      disabled
                    >
                      {plan.ctaLabel}
                    </Button>
                  ) : plan.href.startsWith("/sign-up") ? (
                    <>
                      <SignedOut>
                        <SignUpButton mode="modal">
                          <Button
                            onClickCapture={() => trackEvent("signup_clicked", { placement: "pricing", plan: plan.id })}
                            variant={plan.recommended ? "default" : "secondary"}
                            size="md"
                            className={cn(
                              "w-full inline-flex items-center justify-center gap-1.5",
                              plan.recommended &&
                                "bg-[#6d4aff] text-white hover:bg-[#5e3cf0] border-0"
                            )}
                          >
                            <span>{plan.ctaLabel}</span>
                            {plan.recommended ? (
                              <ArrowUpRight className="size-4" aria-hidden="true" />
                            ) : null}
                          </Button>
                        </SignUpButton>
                      </SignedOut>
                      <SignedIn>
                        <Button
                          variant={plan.recommended ? "default" : "secondary"}
                          size="md"
                          className={cn(
                            "w-full",
                            plan.recommended &&
                              "bg-[#6d4aff] text-white hover:bg-[#5e3cf0] border-0"
                          )}
                          asChild
                        >
                          <Link
                            href="/dashboard"
                            className="inline-flex items-center justify-center gap-1.5"
                          >
                            <span>Open Dashboard</span>
                            <ArrowUpRight className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </SignedIn>
                    </>
                  ) : (
                    <Button
                      variant={plan.recommended ? "default" : "secondary"}
                      size="md"
                      className={cn(
                        "w-full",
                        plan.recommended &&
                          "bg-[#6d4aff] text-white hover:bg-[#5e3cf0] border-0"
                      )}
                      asChild
                    >
                      <Link
                        href={plan.href}
                        className="inline-flex items-center justify-center gap-1.5"
                      >
                        <span>{plan.ctaLabel}</span>
                        {plan.recommended ? (
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        ) : null}
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              {/* Bottom Zone: Scannable Icon Feature List */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 bg-[var(--surface)]">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-3 select-none">
                    {plan.includesLabel}
                  </div>
                  <ul className="space-y-2.5 text-[13.5px] text-[var(--muted-strong)]">
                    {plan.features.map(({ label, Icon }) => (
                      <li key={label} className="flex items-start gap-2.5">
                        <Icon
                          className={cn(
                            "size-4 shrink-0 mt-0.5",
                            plan.recommended
                              ? "text-[var(--accent)]"
                              : "text-[var(--muted-foreground)]"
                          )}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.inheritedLabel ? (
                  <div className="pt-3 border-t border-[var(--border)] flex items-center gap-2 text-[12.5px] font-medium text-[var(--fg)]">
                    <Check
                      className="size-4 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span>{plan.inheritedLabel}</span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
