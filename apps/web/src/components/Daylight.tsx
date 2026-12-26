"use client";

import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";
import {
  ArrowDown,
  ArrowUpRight,
  PencilLine,
  Feather,
  Crown,
  Check,
} from "lucide-react";
import { XMark } from "./XMark";
import { Card } from "./wensity/card";
import { FAQS } from "@/lib/faq-data";
import { Button } from "./wensity/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./wensity/accordion";
import { WritingExample, Features } from "./WritingExample";
import { WhyOneReply } from "./WhyOneReply";
import {
  DaylightFooter,
  DaylightHeader,
  DaylightInstallButton,
} from "./DaylightShell";
export function Daylight() {
  return (
    <div className="daylight">
      <DaylightHeader isHome={true} />
      <div className="sky">
        <div className="intro">
          <svg
            className="plane"
            viewBox="0 0 320 180"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M0 150C96 161 172 81 123 74S69 182 242 62"
              stroke="#3470a9"
              strokeWidth="1.6"
              strokeDasharray="5 7"
              strokeLinecap="round"
            />
            <g transform="translate(201 31) rotate(-12)">
              <path d="M0 16L103 0 38 36 31 60Z" fill="#b2d2ed" />
              <path d="M0 16L103 0 29 28Z" fill="white" />
              <path d="M31 60L38 36 103 0Z" fill="#729abc" />
              <path d="M38 36L103 0 65 58Z" fill="white" />
            </g>
          </svg>
          <h1 aria-label="Draft replies on X in your voice.">
            Draft replies on{" "}
            <span className="brand-x">
              <XMark />
            </span>
            <br />
            <em>in your voice.</em>
          </h1>
          <p>
            OneReply is an AI writing partner for X. The Chrome extension reads
            the thread and drafts a reply you can edit before posting.
          </p>
          <div className="pair">
            <DaylightInstallButton placement="hero" />
            <Button asChild className="paper-btn">
              <a href="#demo">
                Try it live <ArrowDown size={16} />
              </a>
            </Button>
          </div>
        </div>
      </div>
      <WritingExample />
      <div className="wrap">
        <Features />
        <WhyOneReply />
        <Pricing />
        <section id="faq" className="columns chapter">
          <h2>
            Common
            <br />
            <em>questions</em>
          </h2>
          <Accordion type="single" collapsible>
            {FAQS.map((q) => (
              <AccordionItem
                value={q.id}
                key={q.id}
                className="border-b border-[#dce5ec]"
              >
                <AccordionTrigger className="py-5 text-left !text-[#112739] text-lg">
                  {q.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 !text-[#465d70]">
                  {q.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
      <DaylightFooter showCta={true} isHome={true} />
    </div>
  );
}
const billingUrl = "/dashboard?tab=billing";
const tiers = [
  {
    name: "Free",
    price: "0",
    period: "/ month",
    icon: PencilLine,
    description: "For the occasional reply.",
    items: [
      { bold: "20", text: "replies per day" },
      { bold: "", text: "Chrome side panel & inline reply tools" },
      { bold: "", text: "Personal Voice Studio profile" },
      { bold: "", text: "Text posts & thread context" },
    ],
    kind: "free" as const,
  },
  {
    name: "Creator",
    badge: "Most popular",
    price: "4.99",
    period: "/ month",
    icon: Feather,
    description: "For keeping up with a busy X feed.",
    items: [
      { bold: "500", text: "replies per day", note: "25× Free" },
      { bold: "Image & screenshot context", text: "(video soon)" },
      { bold: "", text: "Full Voice Studio & high-volume refinements" },
      { bold: "", text: "Priority support & early feature access" },
    ],
    kind: "creator" as const,
  },
  {
    name: "Legend",
    price: "Coming soon",
    period: "",
    icon: Crown,
    description: "A future plan for high-volume workflows.",
    items: [
      { bold: "", text: "Highest daily reply limits" },
      { bold: "", text: "Multiple personal voice profiles" },
      { bold: "", text: "Advanced personalization" },
      { bold: "", text: "Priority access to flagship models" },
    ],
    kind: "coming-soon" as const,
  },
] as const;

function Pricing() {
  return (
    <section id="pricing" className="plans" aria-labelledby="pricing-title">
      <h2 id="pricing-title">
        Plans for <em>your pace.</em>
      </h2>
      <p>Start free with full voice matching. Upgrade when your feed picks up.</p>
      <div className="tiers">
        {tiers.map((tier) => {
          const Icon = tier.icon;
          const tierClass =
            tier.kind === "creator"
              ? "tier creator"
              : tier.kind === "coming-soon"
                ? "tier upcoming"
                : "tier";
          return (
            <Card key={tier.name} className={tierClass}>
              {"badge" in tier && tier.badge ? (
                <span className="tier-badge">{tier.badge}</span>
              ) : null}
              <h3>
                <Icon aria-hidden size={24} strokeWidth={1.7} />
                {tier.name}
              </h3>
              <p>{tier.description}</p>
              <div className={tier.period ? "rate" : "rate soon"}>
                <strong>
                  {tier.period ? `$${tier.price}` : tier.price}
                </strong>
                {tier.period ? ` ${tier.period}` : null}
              </div>
              <div className="tier-cta">
                {tier.kind === "creator" ? (
                  <>
                    <SignedOut>
                      <SignInButton
                        mode="modal"
                        forceRedirectUrl={billingUrl}
                        signUpForceRedirectUrl={billingUrl}
                      >
                        <Button className="ink-btn">
                          Get Creator <ArrowUpRight aria-hidden size={17} />
                        </Button>
                      </SignInButton>
                    </SignedOut>
                    <SignedIn>
                      <Button asChild className="ink-btn">
                        <a href={billingUrl}>
                          Upgrade to Creator{" "}
                          <ArrowUpRight aria-hidden size={17} />
                        </a>
                      </Button>
                    </SignedIn>
                  </>
                ) : tier.kind === "coming-soon" ? (
                  <Button className="paper-btn upcoming-btn" disabled>
                    Coming soon
                  </Button>
                ) : (
                  <DaylightInstallButton placement="pricing" variant="paper" />
                )}
              </div>
              <ul>
                {tier.items.map((item) => (
                  <li key={item.bold + item.text}>
                    <Check aria-hidden size={17} strokeWidth={2.3} />
                    <span>
                      {item.bold ? (
                        <>
                          <b>{item.bold}</b> {item.text}
                        </>
                      ) : (
                        item.text
                      )}
                      {"note" in item && item.note ? (
                        <span className="tier-note">{item.note}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      <small>
        Daily limits reset at midnight UTC. Revisions and Voice Studio updates
        are included in every plan.
      </small>
    </section>
  );
}
