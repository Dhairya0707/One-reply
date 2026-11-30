"use client";

import * as React from "react";
import Link from "next/link";
import { OneReplyMark } from "@/components/OneReplyMark";

const PRODUCT_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
] as const;

const COMPARE_LINKS = [
  { label: "Why not ChatGPT?", href: "/#why-onereply" },
  { label: "See the demo", href: "/#demo" },
] as const;

const LEGAL_LINKS = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
] as const;

const LINK_CLASS =
  "text-[13.5px] text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-0.5 -mx-0.5";

export function Footer() {
  const wordmarkRef = React.useRef<HTMLDivElement>(null);
  const [spot, setSpot] = React.useState<{ x: number; y: number } | null>(null);
  const [canHoverSpot, setCanHoverSpot] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    setCanHoverSpot(finePointer && !reducedMotion);
  }, []);

  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canHoverSpot || !wordmarkRef.current) return;
      const rect = wordmarkRef.current.getBoundingClientRect();
      setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    },
    [canHoverSpot]
  );

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)] relative overflow-hidden">
      {/* Calm Info Area */}
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-24 pb-10 sm:pb-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* 1. Brand Column */}
          <div className="lg:col-span-4 space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
            >
              <OneReplyMark size={17} />
              <span className="font-display text-[15.5px] font-bold tracking-[-0.02em]">
                OneReply
              </span>
            </Link>

            <p className="text-[13.5px] leading-relaxed text-[var(--muted-foreground)] max-w-[30ch]">
              Better replies on X, still in your voice.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href="mailto:support@onereply.app"
                className={LINK_CLASS}
              >
                support@onereply.app
              </a>
              <span aria-hidden="true" className="text-[var(--border)]">
                ·
              </span>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="OneReply on X"
                className="inline-flex items-center justify-center size-7 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)] hover:text-[var(--fg)] hover:border-[var(--accent)]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-3.5 fill-current"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>

          {/* 2. 3 Slim Link Columns */}
          <nav
            aria-label="Footer navigation"
            className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-6"
          >
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--fg)] mb-3">
                Product
              </h3>
              <ul className="space-y-2">
                {PRODUCT_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className={LINK_CLASS}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--fg)] mb-3">
                Compare
              </h3>
              <ul className="space-y-2">
                {COMPARE_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className={LINK_CLASS}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--fg)] mb-3">
                Legal
              </h3>
              <ul className="space-y-2">
                {LEGAL_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className={LINK_CLASS}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {/* 3. Right Side: Maker & Disclaimers */}
          <div className="lg:col-span-3 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--muted-foreground)] lg:text-right">
            <p className="text-[var(--fg)] font-medium">
              Built by an indie maker in India - 2026
            </p>
            <p>© 2026 OneReply. All rights reserved.</p>
            <p>OneReply is not affiliated with X Corp.</p>
          </div>
        </div>
      </div>

      {/* 4. Giant Faded Wordmark (decorative, cropped at bottom) */}
      <div
        ref={wordmarkRef}
        aria-hidden="true"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setSpot(null)}
        className="relative mx-auto max-w-[1160px] px-4 sm:px-6 overflow-hidden select-none pt-2 sm:pt-4"
      >
        <div className="relative translate-y-[16%] font-display font-bold leading-[0.8] tracking-[-0.045em] text-[22vw] sm:text-[18vw] lg:text-[16.5vw] xl:text-[15.5vw] text-center whitespace-nowrap">
          <span
            style={{
              color: "color-mix(in srgb, var(--fg) 5%, transparent)",
            }}
          >
            onereply
          </span>
          <span
            style={{
              color: "color-mix(in srgb, var(--accent) 55%, transparent)",
            }}
          >
            .
          </span>

          {/* Subtle cursor-brightening overlay on non-touch desktop */}
          {canHoverSpot && spot ? (
            <span
              className="pointer-events-none absolute inset-0"
              style={{
                color: "color-mix(in srgb, var(--fg) 13%, transparent)",
                maskImage: `radial-gradient(220px circle at ${spot.x}px ${spot.y}px, black, transparent 70%)`,
                WebkitMaskImage: `radial-gradient(220px circle at ${spot.x}px ${spot.y}px, black, transparent 70%)`,
              }}
            >
              onereply
              <span
                style={{
                  color: "color-mix(in srgb, var(--accent) 85%, transparent)",
                }}
              >
                .
              </span>
            </span>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
