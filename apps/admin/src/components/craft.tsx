"use client";

import React from "react";
import { ChevronDown } from "lucide-react";

/**
 * Parth Sharma / Wensity Craft Concentric Double-Border Chassis:
 * R_inner = R_outer - P (1.35rem outer - 3px padding = 1.12rem inner)
 * with directional specular top catchlight and 5-layer hover physics.
 */
export function CraftFrame({
  children,
  className = "",
  innerClassName = "",
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={`group relative flex flex-col rounded-[1.35rem] border border-[var(--border-1)] bg-[var(--frame-bg)] p-[3px] transition-all duration-200 ease-[var(--ease)] ${
        interactive
          ? "hover:border-[var(--border-2)] hover:shadow-[var(--card-shadow)]"
          : ""
      } ${className}`}
    >
      <div
        className={`relative flex-1 overflow-hidden rounded-[1.12rem] border border-[var(--border-1)] bg-[var(--inner-bg)] transition-all duration-200 ease-[var(--ease)] ${
          interactive ? "group-hover:-translate-y-0.5 group-hover:border-[var(--border-2)]" : ""
        } ${innerClassName}`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--hairline),transparent)] transition-opacity duration-200 ease-[var(--ease)] ${
            interactive ? "opacity-60 group-hover:opacity-100" : "opacity-75"
          }`}
        />
        {children}
      </div>
    </div>
  );
}

/**
 * Beveled squircle icon container following Parth Sharma's 50% optical scale ratio.
 */
export function BeveledIconTile({
  children,
  size = "md",
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: "neutral" | "accent" | "good" | "warn" | "danger";
  className?: string;
}) {
  const sizeClass =
    size === "lg"
      ? "size-11 rounded-xl"
      : size === "sm"
      ? "size-7 rounded-lg"
      : "size-9 rounded-[10px]";

  const toneClass =
    tone === "accent"
      ? "bg-[var(--accent-bg)] text-[var(--accent)] border-[var(--accent-border)]"
      : tone === "good"
      ? "bg-[var(--good-bg)] text-[var(--good)] border-[var(--good-border)]"
      : tone === "warn"
      ? "bg-[var(--warn-bg)] text-[var(--warn)] border-[var(--warn-border)]"
      : tone === "danger"
      ? "bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger-border)]"
      : "bg-[var(--tile-bg)] text-[var(--fg)] border-[var(--border-1)]";

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border shadow-[inset_0_1px_0_var(--hairline),var(--tile-shadow)] ${sizeClass} ${toneClass} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--hairline),transparent)]"
      />
      {children}
    </div>
  );
}

/**
 * 3D Beveled Keycap (Layro / Wensity craft signature).
 */
export function Keycap({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border border-[var(--border-1)] bg-[var(--keycap-bg)] px-1.5 font-mono text-[10px] font-semibold text-[var(--keycap-fg)] shadow-[var(--keycap-shadow)]">
      {children}
    </kbd>
  );
}

/**
 * Tactile primary button with top specular highlight and physical key travel.
 */
export function TactileButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "good";
}) {
  const styles =
    variant === "primary"
      ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.25)] hover:opacity-90"
      : variant === "danger"
      ? "bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)] hover:brightness-110"
      : variant === "good"
      ? "bg-[var(--good-bg)] text-[var(--good)] border border-[var(--good-border)] hover:brightness-110"
      : "bg-[var(--pill-bg)] text-[var(--fg-soft)] border border-[var(--border-1)] shadow-[inset_0_1px_0_var(--hairline-soft)] hover:bg-[var(--pill-bg-hover)] hover:border-[var(--border-2)] hover:text-[var(--fg)]";

  return (
    <button
      {...props}
      className={`relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ease-[var(--ease-spring)] active:translate-y-[1px] disabled:pointer-events-none disabled:opacity-45 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Status Pill badge using Wensity semantic tokens.
 */
export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "good" | "warn" | "danger";
}) {
  const toneClass =
    tone === "accent"
      ? "bg-[var(--accent-bg)] text-[var(--accent)] border-[var(--accent-border)]"
      : tone === "good"
      ? "bg-[var(--good-bg)] text-[var(--good)] border-[var(--good-border)]"
      : tone === "warn"
      ? "bg-[var(--warn-bg)] text-[var(--warn)] border-[var(--warn-border)]"
      : tone === "danger"
      ? "bg-[var(--danger-bg)] text-[var(--danger)] border-[var(--danger-border)]"
      : "bg-[var(--pill-bg)] text-[var(--fg-soft)] border-[var(--border-1)]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}

/**
 * Custom-chevron select matching Wensity Craft inputs (no native browser arrow).
 */
export function CraftSelect({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative inline-flex items-center">
      <select
        {...props}
        className={`w-full appearance-none rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] py-1.5 pl-3 pr-8 text-[var(--fg)] transition-colors focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[var(--fg-muted)]"
        strokeWidth={1.75}
      />
    </div>
  );
}
