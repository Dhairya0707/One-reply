"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/wensity/card";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";

interface PlanTier {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  href?: string;
  recommended?: boolean;
  disabled?: boolean;
  badge?: string;
}

const PLANS: PlanTier[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "/month",
    description: "Try OneReply in your daily X workflow with no card required.",
    features: [
      "20 reply drafts per day (resets midnight UTC)",
      "Chrome side panel with thread context",
      "Deterministic anti-AI linter",
      "Basic tone and length presets",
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
    features: [
      "500 reply drafts per day",
      "Custom Voice Studio profile",
      "1-tap draft refinements",
      "Priority support",
    ],
    ctaLabel: "Start Creator",
    href: "/sign-up?plan=creator",
    recommended: true,
    badge: "Most popular",
  },
  {
    id: "legend",
    name: "Legend",
    price: "Coming Soon",
    period: "",
    description: "High-volume reply workflows and custom model routing.",
    features: [
      "Higher generation limits",
      "Multiple personal voice profiles",
      "Advanced personalization",
      "Premium model access",
    ],
    ctaLabel: "Coming soon",
    disabled: true,
    badge: "Waitlist",
  },
];

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 scroll-mt-10 sm:scroll-mt-8"
    >
      <div className="max-w-[540px] mb-12">
        <h2 className="text-title text-[clamp(1.7rem,3.2vw,2.35rem)] text-[var(--fg)]">
          Simple monthly pricing
        </h2>
        <p className="text-body mt-3 text-[var(--muted-foreground)]">
          Start free with 20 replies a day. Upgrade to Creator whenever you want higher daily limits and custom Voice Studio rules.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`craft-frame ${
              plan.recommended ? "frame-master" : "frame-card"
            }`}
          >
            <Card className="craft-inner h-full flex flex-col justify-between border-0 bg-transparent shadow-none">
              <div>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <CardTitle className="text-[18px]">{plan.name}</CardTitle>
                    {plan.badge ? (
                      <Badge
                        variant={plan.recommended ? "brand" : "neutral"}
                        size="sm"
                      >
                        {plan.badge}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex items-baseline gap-1 pt-1">
                    <span className="font-display text-[34px] font-bold tracking-[-0.03em] text-[var(--fg)] tabular-nums">
                      {plan.price}
                    </span>
                    {plan.period ? (
                      <span className="text-[13.5px] text-[var(--muted-foreground)]">
                        {plan.period}
                      </span>
                    ) : null}
                  </div>

                  <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-2">
                    {plan.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-2">
                  <ul className="space-y-2.5 border-t border-[var(--border)] pt-4">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-[14px] text-[var(--muted-strong)]"
                      >
                        <Check className="size-4 shrink-0 text-[var(--good)] mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <CardFooter className="pt-6">
                {plan.disabled ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled
                    className="w-full"
                  >
                    {plan.ctaLabel}
                  </Button>
                ) : (
                  <Link href={plan.href || "/sign-up"} className="w-full">
                    <Button
                      variant={plan.recommended ? "default" : "secondary"}
                      size="md"
                      className="w-full"
                    >
                      {plan.ctaLabel}
                    </Button>
                  </Link>
                )}
              </CardFooter>
            </Card>
          </div>
        ))}
      </div>
    </section>
  );
}
