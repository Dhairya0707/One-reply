"use client";

import { trackEvent } from "@/lib/analytics";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import {
  BadgeCheck,
  Bell,
  Chrome,
  Heart,
  MessageCircle,
  Repeat2,
  ShieldCheck,
} from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { useTheme } from "@/components/ThemeProvider";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Kbd } from "@/components/wensity/kbd";
import { Separator } from "@/components/wensity/separator";
import { TextShimmer } from "@/components/wensity/text-shimmer";
import { cn } from "@/lib/utils";
import { useShortcutLabels } from "@/lib/platform";

const ROUGH_NOTE = "same here, idempotency in pg saved me twice last month";
const POLISHED_REPLY =
  "Idempotency keys in Postgres saved me twice last month too.";
const STORY_CYCLE_MS = 5600;

interface Point {
  x: number;
  y: number;
}

interface CubicSegment {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
}

interface ConnectorGeometry {
  width: number;
  height: number;
  leftArc: CubicSegment;
  rightArc: CubicSegment;
  satellites: Array<{
    id: string;
    d: string;
    startDot: Point;
    endDot: Point;
  }>;
  mainDots: Point[];
}

/** Computes a point on a cubic Bezier segment for t in [0, 1]. */
function sampleCubic(seg: CubicSegment, t: number): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x:
      uuu * seg.p0.x +
      3 * uu * t * seg.p1.x +
      3 * u * tt * seg.p2.x +
      ttt * seg.p3.x,
    y:
      uuu * seg.p0.y +
      3 * uu * t * seg.p1.y +
      3 * u * tt * seg.p2.y +
      ttt * seg.p3.y,
  };
}

/** Formats a cubic Bezier segment as an SVG path string. */
function cubicToPath(seg: CubicSegment): string {
  return `M ${seg.p0.x.toFixed(1)} ${seg.p0.y.toFixed(1)} C ${seg.p1.x.toFixed(1)} ${seg.p1.y.toFixed(1)}, ${seg.p2.x.toFixed(1)} ${seg.p2.y.toFixed(1)}, ${seg.p3.x.toFixed(1)} ${seg.p3.y.toFixed(1)}`;
}

/**
 * Returns the true edge midpoint of an element relative to `origin`, accounting
 * for optional CSS rotation around its visual center.
 */
function getEdgeMidpoint(
  el: HTMLElement,
  origin: DOMRect,
  edge: "left" | "right" | "top" | "bottom",
  rotationDeg = 0,
): Point {
  const rect = el.getBoundingClientRect();
  const cx = (rect.left + rect.right) / 2 - origin.left;
  const cy = (rect.top + rect.bottom) / 2 - origin.top;
  const halfW = el.offsetWidth / 2;
  const halfH = el.offsetHeight / 2;
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const local: Point =
    edge === "left"
      ? { x: -halfW, y: 0 }
      : edge === "right"
        ? { x: halfW, y: 0 }
        : edge === "top"
          ? { x: 0, y: -halfH }
          : { x: 0, y: halfH };

  return {
    x: cx + local.x * cos - local.y * sin,
    y: cy + local.x * sin + local.y * cos,
  };
}

/** Nudges a point slightly outward along a unit direction so node dots sit crisp at borders. */
function offsetPoint(pt: Point, dx: number, dy: number): Point {
  return { x: pt.x + dx, y: pt.y + dy };
}

/** Builds a smooth vertical/diagonal S-curve between two vertically separated points. */
function buildSatellitePath(from: Point, to: Point): string {
  const midY = (from.y + to.y) / 2;
  return `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${from.x.toFixed(1)} ${midY.toFixed(1)}, ${to.x.toFixed(1)} ${midY.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
}

export function HeroSection() {
  const { theme } = useTheme();
  const { insert } = useShortcutLabels();

  const stageRef = React.useRef<HTMLElement | null>(null);
  const gutterLayerRef = React.useRef<HTMLDivElement | null>(null);
  const trustRef = React.useRef<HTMLDivElement | null>(null);
  const noteRef = React.useRef<HTMLDivElement | null>(null);
  const replyRef = React.useRef<HTMLDivElement | null>(null);
  const hubRef = React.useRef<HTMLDivElement | null>(null);
  const chipsRef = React.useRef<HTMLDivElement | null>(null);
  const keycapRef = React.useRef<HTMLButtonElement | null>(null);
  const freePillRef = React.useRef<HTMLButtonElement | null>(null);
  const avatarRef = React.useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [tabHidden, setTabHidden] = React.useState(false);
  const [heroVisible, setHeroVisible] = React.useState(false);
  const [isMobileViewport, setIsMobileViewport] = React.useState(false);
  const [elapsedMs, setElapsedMs] = React.useState(3400);
  const [geom, setGeom] = React.useState<ConnectorGeometry | null>(null);
  const [activeToneChip, setActiveToneChip] = React.useState<string | null>(null);

  // Respect prefers-reduced-motion, visibility state, and mobile parallax disablement.
  React.useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 767px)");

    const updateMotion = () => setReducedMotion(motionMq.matches);
    const updateMobile = () => {
      setIsMobileViewport(mobileMq.matches);
      if (mobileMq.matches && stageRef.current) {
        stageRef.current.style.setProperty("--px", "0");
        stageRef.current.style.setProperty("--py", "0");
      }
    };
    const updateVisibility = () => setTabHidden(document.hidden);

    updateMotion();
    updateMobile();
    updateVisibility();

    motionMq.addEventListener("change", updateMotion);
    mobileMq.addEventListener("change", updateMobile);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      motionMq.removeEventListener("change", updateMotion);
      mobileMq.removeEventListener("change", updateMobile);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new IntersectionObserver(([entry]) => {
      setHeroVisible(entry.isIntersecting);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Measure live DOM bounding boxes for the single SVG connector overlay.
  const measureConnectors = React.useCallback(() => {
    const layer = gutterLayerRef.current;
    const note = noteRef.current;
    const reply = replyRef.current;
    const hub = hubRef.current;
    const trust = trustRef.current;
    if (!layer || !note || !reply || !hub || !trust) return;

    const origin = layer.getBoundingClientRect();
    if (origin.width === 0 || origin.height === 0) {
      setGeom(null);
      return;
    }

    const trustRect = trust.getBoundingClientRect();
    const trustLeft = trustRect.left - origin.left;
    const trustRight = trustRect.right - origin.left;
    const trustBottom = trustRect.bottom - origin.top;

    // Main path edge midpoints (note has -2deg tilt, reply has +1deg tilt)
    const noteEdge = getEdgeMidpoint(note, origin, "right", -2);
    const hubLeft = getEdgeMidpoint(hub, origin, "left", 0);
    const hubRight = getEdgeMidpoint(hub, origin, "right", 0);
    const replyEdge = getEdgeMidpoint(reply, origin, "left", 1);

    // Ensure symmetric curve clears the trust row by >= 32px horizontally & vertically
    const safeLeftX = Math.min(trustLeft - 34, (noteEdge.x + hubLeft.x) * 0.45);
    const safeRightX = Math.max(trustRight + 34, (hubRight.x + replyEdge.x) * 0.55);
    const safeArcY = Math.max(hubLeft.y, trustBottom + 36);

    const leftArc: CubicSegment = {
      p0: noteEdge,
      p1: { x: noteEdge.x + 28, y: safeArcY - 12 },
      p2: { x: safeLeftX, y: hubLeft.y },
      p3: hubLeft,
    };

    const rightArc: CubicSegment = {
      p0: hubRight,
      p1: { x: safeRightX, y: hubRight.y },
      p2: { x: replyEdge.x - 28, y: safeArcY - 12 },
      p3: replyEdge,
    };

    // Node dots sit flush on the exterior edge (~1.5px outward so circles stay crisp next to card borders)
    const mainDots: Point[] = [
      offsetPoint(noteEdge, 1.5, 0),
      offsetPoint(hubLeft, -1.5, 0),
      offsetPoint(hubRight, 1.5, 0),
      offsetPoint(replyEdge, -1.5, 0),
    ];

    const satellites: ConnectorGeometry["satellites"] = [];

    const addSatellite = (
      id: string,
      satEl: HTMLElement | null,
      satEdge: "top" | "bottom",
      parentEl: HTMLElement,
      parentEdge: "top" | "bottom",
      parentRot: number,
    ) => {
      if (!satEl) return;
      const from = getEdgeMidpoint(satEl, origin, satEdge, 0);
      const to = getEdgeMidpoint(parentEl, origin, parentEdge, parentRot);
      // Skip if geometry collapsed
      if (Math.hypot(to.x - from.x, to.y - from.y) < 6) return;
      const dy = to.y > from.y ? 1.5 : -1.5;
      satellites.push({
        id,
        d: buildSatellitePath(from, to),
        startDot: offsetPoint(from, 0, dy),
        endDot: offsetPoint(to, 0, -dy),
      });
    };

    addSatellite("chips-note", chipsRef.current, "bottom", note, "top", -2);
    addSatellite("keycap-note", keycapRef.current, "top", note, "bottom", -2);
    addSatellite("pill-reply", freePillRef.current, "bottom", reply, "top", 1);
    addSatellite("avatar-reply", avatarRef.current, "top", reply, "bottom", 1);

    setGeom({
      width: origin.width,
      height: origin.height,
      leftArc,
      rightArc,
      satellites,
      mainDots,
    });
  }, []);

  React.useLayoutEffect(() => {
    measureConnectors();
  }, [measureConnectors, theme]);

  React.useEffect(() => {
    let rafId = 0;
    const schedule = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureConnectors);
    };

    schedule();

    const ro = new ResizeObserver(schedule);
    [
      stageRef.current,
      gutterLayerRef.current,
      trustRef.current,
      noteRef.current,
      replyRef.current,
      hubRef.current,
      chipsRef.current,
      keycapRef.current,
      freePillRef.current,
      avatarRef.current,
    ].forEach((el) => {
      if (el) ro.observe(el);
    });

    const mo = new MutationObserver(schedule);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule);
    document.fonts?.addEventListener("loadingdone", schedule);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", schedule);
      document.fonts?.removeEventListener("loadingdone", schedule);
    };
  }, [measureConnectors]);

  // 5.6-second story loop: type note (0-1.7s) -> pulse travels note->hub->reply (1.7-2.95s) -> reply card glows on arrival (2.85-4.1s).
  React.useEffect(() => {
    if (reducedMotion || tabHidden || !heroVisible) {
      if (reducedMotion) setElapsedMs(3400);
      return;
    }

    let frameId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - lastTs, 100);
      lastTs = now;
      setElapsedMs((prev) => (prev + dt) % STORY_CYCLE_MS);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [reducedMotion, tabHidden, heroVisible]);

  // Light pointer parallax for background decorations only (disabled on mobile/reduced motion).
  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || tabHidden || isMobileViewport || !stageRef.current) {
        return;
      }
      const rect = stageRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      stageRef.current.style.setProperty("--px", nx.toFixed(3));
      stageRef.current.style.setProperty("--py", ny.toFixed(3));
    },
    [reducedMotion, tabHidden, isMobileViewport],
  );

  const handleMouseLeave = React.useCallback(() => {
    if (!stageRef.current) return;
    stageRef.current.style.setProperty("--px", "0");
    stageRef.current.style.setProperty("--py", "0");
  }, []);

  // Story states
  const motionPaused = reducedMotion || tabHidden || !heroVisible;
  const typedCount = reducedMotion
    ? ROUGH_NOTE.length
    : elapsedMs < 1700
      ? Math.max(4, Math.floor((elapsedMs / 1700) * ROUGH_NOTE.length))
      : ROUGH_NOTE.length;
  const visibleNoteText = ROUGH_NOTE.slice(0, typedCount);
  const showCaret = !reducedMotion && elapsedMs < 1750;

  const pulseProgress =
    !reducedMotion && elapsedMs >= 1700 && elapsedMs <= 2950
      ? (elapsedMs - 1700) / 1250
      : null;

  const hubLit = !reducedMotion && elapsedMs >= 2180 && elapsedMs <= 2650;
  const replyArrived = !reducedMotion && elapsedMs >= 2850 && elapsedMs <= 4100;
  const keycapPressed = !reducedMotion && elapsedMs >= 2850 && elapsedMs <= 3350;

  // Compute pulse dot coordinate directly along measured left/right cubic paths
  let pulsePoint: Point | null = null;
  if (geom && pulseProgress !== null) {
    pulsePoint =
      pulseProgress < 0.5
        ? sampleCubic(geom.leftArc, pulseProgress * 2)
        : sampleCubic(geom.rightArc, (pulseProgress - 0.5) * 2);
  }

  return (
    <section
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        {
          "--px": "0",
          "--py": "0",
        } as React.CSSProperties
      }
      className={cn(
        // Spacing:
        // Mobile (~60%): nav->pill ~36px, pill->h1 16px, h1->sub 16px, sub->cta 24px, cta->trust 18px
        // Desktop: nav->pill ~60px, pill->h1 26px, h1->sub 26px, sub->cta 38px, cta->trust 30px, trust->demo 96px (pb-96 gives >=38px hub clearance)
        "relative mx-auto max-w-[1440px] pt-[158px] pb-12 sm:pt-[166px] sm:pb-[96px] px-4 sm:px-6 overflow-x-clip",
        motionPaused && "hero-paused",
      )}
    >
      {/* Subtle Horizon Arc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 mx-auto h-[320px] max-w-[920px] rounded-full opacity-55 blur-[96px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%, var(--accent-bg), transparent 72%)",
        }}
      />

      {/* =================================================================
          BACKGROUND DECORATION LAYER (10 items desktop, 3 items mobile)
          Behind all content (z-0), pointer-events-none, edge-masked
         ================================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden [mask-image:radial-gradient(ellipse_96%_92%_at_50%_46%,#000_64%,transparent_100%)]"
      >
        {/* 1. Quote-mark glyph (open, top-left far) — shown on mobile & desktop */}
        <div
          className="absolute left-[4%] md:left-[3%] top-[80px] sm:top-[84px]"
          style={{
            transform: isMobileViewport
              ? undefined
              : "translate3d(calc(var(--px) * -2px), calc(var(--py) * -2px), 0)",
          }}
        >
          <div
            className="hero-float-a"
            style={{ animationDuration: "9.4s", animationDelay: "-1.2s" }}
          >
            <span className="font-display block text-[52px] sm:text-[74px] leading-none font-bold text-[var(--fg)] opacity-[0.14] [html.light_&]:opacity-[0.12] blur-[1.2px]">
              &ldquo;
            </span>
          </div>
        </div>

        {/* 2. Mini X-style post card #1 (upper-left far, blurred) */}
        <div
          className="hidden lg:block absolute left-[1.5%] xl:left-[2%] top-[168px] w-[176px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * -2px), calc(var(--py) * -1.5px), 0)",
          }}
        >
          <div
            className="hero-float-b"
            style={{ animationDuration: "8.8s", animationDelay: "-3.1s" }}
          >
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/75 p-2.5 opacity-[0.36] [html.light_&]:opacity-[0.42] blur-[1.5px] scale-[0.88]">
              <div className="flex items-center gap-2">
                <Image
                  src="/demo/avatar-elena.jpg"
                  alt=""
                  width={20}
                  height={20}
                  className="size-5 rounded-full object-cover shrink-0"
                />
                <div className="h-2 w-16 rounded-full bg-[var(--fg)]/25" />
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--fg)]/18" />
                <div className="h-1.5 w-4/5 rounded-full bg-[var(--fg)]/14" />
              </div>
              <div className="mt-2 flex items-center gap-3 text-[10px] text-[var(--muted-foreground)]">
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="size-2.5" /> 14
                </span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="size-2.5" /> 68
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Verified badge micro-chip (upper-left wing, near depth) */}
        <div
          className="hidden lg:block absolute left-[13%] xl:left-[15.5%] top-[102px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * -3.5px), calc(var(--py) * 2.5px), 0)",
          }}
        >
          <div
            className="hero-float-a"
            style={{ animationDuration: "7.1s", animationDelay: "-0.6s" }}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/85 px-2.5 py-1 opacity-[0.6] [html.light_&]:opacity-[0.76] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.3)]">
              <BadgeCheck className="size-3.5 text-[#1d9bf0]" />
              <span className="font-mono text-[10px] text-[var(--muted-strong)]">
                verified
              </span>
            </div>
          </div>
        </div>

        {/* 4. @handle chip (lower-left outer corner, near depth) */}
        <div
          className="hidden lg:block absolute left-[2%] xl:left-[3%] top-[562px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * -3px), calc(var(--py) * 3px), 0)",
          }}
        >
          <div
            className="hero-float-b"
            style={{ animationDuration: "7.8s", animationDelay: "-4.5s" }}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/85 px-2.5 py-1 opacity-[0.6] [html.light_&]:opacity-[0.75] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.28)]">
              <span className="size-1.5 rounded-full bg-[var(--accent)]" />
              <span className="font-mono text-[10.5px] text-[var(--muted-strong)]">
                @mayalin_builds
              </span>
            </div>
          </div>
        </div>

        {/* 5. Mini comment / repost / heart pill (bottom-left wing, far depth) */}
        <div
          className="hidden lg:block absolute left-[11%] xl:left-[12%] top-[592px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * -2px), calc(var(--py) * -2px), 0)",
          }}
        >
          <div
            className="hero-float-a"
            style={{ animationDuration: "9.2s", animationDelay: "-2.3s" }}
          >
            <div className="inline-flex items-center gap-3 rounded-full border border-[var(--border-strong)]/60 bg-[var(--surface)]/80 px-3 py-1 text-[10.5px] text-[var(--muted-strong)] opacity-[0.4] [html.light_&]:opacity-[0.48] blur-[0.65px]">
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="size-3" /> 18
              </span>
              <span className="inline-flex items-center gap-1">
                <Repeat2 className="size-3" /> 12
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart className="size-3" /> 94
              </span>
            </div>
          </div>
        </div>

        {/* 6. Quote-mark glyph (close, top-right far) */}
        <div
          className="hidden lg:block absolute right-[3%] top-[82px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * 2px), calc(var(--py) * -2px), 0)",
          }}
        >
          <div
            className="hero-float-b"
            style={{ animationDuration: "9.6s", animationDelay: "-5.1s" }}
          >
            <span className="font-display block text-[74px] leading-none font-bold text-[var(--fg)] opacity-[0.14] [html.light_&]:opacity-[0.12] blur-[1.2px]">
              &rdquo;
            </span>
          </div>
        </div>

        {/* 7. Notification dot badge (upper-right wing, near depth) — shown on mobile & desktop */}
        <div
          className="absolute right-[5%] md:right-[14%] xl:right-[15.5%] top-[86px] md:top-[104px]"
          style={{
            transform: isMobileViewport
              ? undefined
              : "translate3d(calc(var(--px) * 3.5px), calc(var(--py) * 2.5px), 0)",
          }}
        >
          <div
            className="hero-float-b"
            style={{ animationDuration: "6.8s", animationDelay: "-1.9s" }}
          >
            <div className="relative inline-flex size-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/85 opacity-[0.6] [html.light_&]:opacity-[0.75] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.3)]">
              <Bell className="size-3.5 text-[var(--muted-strong)]" />
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[var(--accent-strong)]" />
            </div>
          </div>
        </div>

        {/* 8. Mini X-style post card #2 (upper-right far, blurred) */}
        <div
          className="hidden lg:block absolute right-[1.5%] xl:right-[2%] top-[168px] w-[176px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * 2px), calc(var(--py) * -1.5px), 0)",
          }}
        >
          <div
            className="hero-float-a"
            style={{ animationDuration: "8.4s", animationDelay: "-4.2s" }}
          >
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/75 p-2.5 opacity-[0.36] [html.light_&]:opacity-[0.42] blur-[1.5px] scale-[0.88]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Image
                    src="/demo/avatar-devon.jpg"
                    alt=""
                    width={20}
                    height={20}
                    className="size-5 rounded-full object-cover shrink-0"
                  />
                  <div className="h-2 w-14 rounded-full bg-[var(--fg)]/25" />
                </div>
                <BadgeCheck className="size-3 text-[#1d9bf0]" />
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--fg)]/18" />
                <div className="h-1.5 w-3/4 rounded-full bg-[var(--fg)]/14" />
              </div>
            </div>
          </div>
        </div>

        {/* 9. Thread line fragment (bottom-right outer on desktop) */}
        <div
          className="hidden lg:block absolute right-[2.5%] xl:right-[3.5%] top-[548px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * 3px), calc(var(--py) * 3px), 0)",
          }}
        >
          <div
            className="hero-float-a"
            style={{ animationDuration: "7.6s", animationDelay: "-3.7s" }}
          >
            <div className="inline-flex flex-col items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]/80 px-2 py-2 opacity-[0.58] [html.light_&]:opacity-[0.72] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.28)]">
              <Image
                src="/demo/avatar-maya.jpg"
                alt=""
                width={18}
                height={18}
                className="size-[18px] rounded-full object-cover"
              />
              <span className="my-1 h-3.5 w-[1.5px] rounded-full bg-[var(--border-strong)]" />
              <Image
                src="/demo/avatar-user.jpg"
                alt=""
                width={18}
                height={18}
                className="size-[18px] rounded-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* 10. @handle + reply count chip (bottom-right wing, far depth) */}
        <div
          className="hidden lg:block absolute right-[10.5%] xl:right-[12%] top-[590px]"
          style={{
            transform:
              "translate3d(calc(var(--px) * 2px), calc(var(--py) * -2px), 0)",
          }}
        >
          <div
            className="hero-float-b"
            style={{ animationDuration: "8.9s", animationDelay: "-0.9s" }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)]/60 bg-[var(--surface)]/80 px-3 py-1 text-[10.5px] text-[var(--muted-strong)] opacity-[0.4] [html.light_&]:opacity-[0.48] blur-[0.65px]">
              <span className="font-mono">@devonpatel</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="size-2.5" /> 24
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          SAFE-ZONE HERO TYPOGRAPHY & CTAs (z-10, AA Contrast)
         ================================================================= */}
      <div className="relative z-10 mx-auto max-w-[660px] text-center">
        {/* Eyebrow Pill -> pillToH1: 16px mobile, 26px desktop */}
        <div className="mb-4 sm:mb-[26px] flex justify-center">
          <Badge
            variant="neutral"
            size="sm"
            radius="pill"
            dot
            className="px-3"
          >
            <TextShimmer
              text="THE WRITING COMPANION FOR X"
              duration={3.2}
              delay={1.2}
              paused={motionPaused}
              baseColor="var(--muted-strong)"
              shimmerColor="var(--fg)"
              className="font-mono text-[10.5px] uppercase tracking-[0.12em]"
            />
          </Badge>
        </div>

        {/* Display Headline */}
        <h1 className="text-display mx-auto max-w-[920px] lg:-mx-[110px] text-[clamp(2.45rem,1.45rem+3vw,4.1rem)] font-bold leading-[0.98] tracking-[-0.03em] [text-wrap:balance] text-[var(--fg)]">
          <span className="block text-[var(--fg)]">Your thoughts. Your voice.</span>
          <span className="mt-1 block max-sm:text-[min(9vw,2.45rem)] text-[var(--accent)]">Better replies on X.</span>
        </h1>

        {/* Subhead -> h1ToSub: 16px mobile, 26px desktop */}
        <p className="mx-auto mt-4 sm:mt-[26px] max-w-[520px] text-[16.5px] sm:text-[18.5px] leading-[1.45] font-normal text-[#cbd5e1] [html.light_&]:text-[#334155] [text-wrap:balance]">
          Open a post on X. Turn a rough thought into a reply in your voice, right in Chrome’s side panel.
        </p>

        {/* CTA Buttons -> subToCta: 24px mobile, 38px desktop */}
        <div className="mt-6 sm:mt-[38px] max-sm:grid max-sm:max-w-xs max-sm:mx-auto inline-flex flex-wrap items-center justify-center gap-3">
          <SignedOut>
            <Button
              asChild
              variant="default"
              size="lg"
              className="h-11 sm:h-12 px-6 text-[15.5px] font-semibold [&_svg]:size-[17px]"
            >
              <a
                href={CHROME_WEB_STORE_URL}
                data-placement="hero"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Chrome aria-hidden="true" />
                <span>Add to Chrome</span>
              </a>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button
              asChild
              variant="default"
              size="lg"
              className="h-11 sm:h-12 px-6 text-[15.5px] font-semibold"
            >
              <Link href="/dashboard">
                <span>Open Dashboard</span>
              </Link>
            </Button>
          </SignedIn>

          <Button
            asChild
            variant="secondary"
            size="lg"
            className="h-11 sm:h-12 px-5 text-[15.5px] font-medium"
          >
            <a href="#why-onereply" onClick={() => trackEvent("comparison_clicked", { placement: "hero" })}>
              Compare with ChatGPT
            </a>
          </Button>
        </div>

        {/* Trust Row -> ctaToTrust: 18px mobile, 30px desktop */}
        <div
          ref={trustRef}
          data-hero-trust="true"
          className="mt-[18px] sm:mt-[30px] inline-flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-5 gap-y-2.5 text-[13.5px] sm:text-[14px] text-[var(--muted-strong)]"
        >
          <Badge
            variant="success"
            size="md"
            radius="pill"
            leftIcon={<ShieldCheck className="size-3.5 text-[var(--good)]" />}
            className="h-auto py-1.5 text-[12.5px] leading-tight font-medium text-[var(--fg)] [&>span]:leading-[1.25]"
          >
            No auto-posting
          </Badge>

          <Separator orientation="vertical" className="hidden sm:block h-4" />

          <span className="font-medium text-[var(--muted-strong)]">
            20 free AI actions/day
          </span>

          <Separator orientation="vertical" className="hidden sm:block h-4" />

          <span className="hidden sm:inline-flex items-center gap-2">
            <span>Insert with</span>
            <Kbd
              size="md"
              keys={[insert]}
              className="text-[var(--fg)] [&_kbd]:h-[26px] [&_kbd]:min-w-[26px] [&_kbd]:px-2 [&_kbd]:text-[12px]"
            />
          </span>
        </div>
      </div>

      {/* =================================================================
          SIDE-GUTTER HUB-AND-SPOKE COMPOSITION (Desktop >= 1200px)
          Single DOM-measured SVG behind all cards (z-[5]); cards & hub at z-10
         ================================================================= */}
      <div
        ref={gutterLayerRef}
        className="hidden min-[1200px]:block pointer-events-none select-none absolute inset-0 mx-auto max-w-[1380px]"
      >
        {/* SINGLE SVG OVERLAY (behind all cards at z-[5], never behind text) */}
        {geom && (
          <svg
            aria-hidden="true"
            data-hero-connectors="true"
            width={geom.width}
            height={geom.height}
            viewBox={`0 0 ${geom.width} ${geom.height}`}
            className="absolute inset-0 z-[5] overflow-visible"
            fill="none"
          >
            <defs>
              <filter id="hero-pulse-glow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Primary Main Path: Rough Note -> Hub (left arc) & Hub -> Reply Card (right arc) */}
            <path
              data-connector-role="main-left"
              d={cubicToPath(geom.leftArc)}
              className="stroke-[rgba(203,213,225,0.40)] [html.light_&]:stroke-[rgba(51,65,85,0.48)]"
              strokeWidth={1}
              strokeDasharray="4 6"
              strokeLinecap="round"
            />
            <path
              data-connector-role="main-right"
              d={cubicToPath(geom.rightArc)}
              className="stroke-[rgba(203,213,225,0.40)] [html.light_&]:stroke-[rgba(51,65,85,0.48)]"
              strokeWidth={1}
              strokeDasharray="4 6"
              strokeLinecap="round"
            />

            {/* Satellite Connectors (4 short lines, both ends anchored with node dots) */}
            {geom.satellites.map((sat) => (
              <g key={sat.id}>
                <path
                  data-connector-role={sat.id}
                  d={sat.d}
                  className="stroke-[rgba(203,213,225,0.38)] [html.light_&]:stroke-[rgba(51,65,85,0.46)]"
                  strokeWidth={1}
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />
                <circle
                  cx={sat.startDot.x}
                  cy={sat.startDot.y}
                  r={2.25}
                  className="fill-[rgba(203,213,225,0.78)] stroke-[var(--bg)] [html.light_&]:fill-[rgba(51,65,85,0.78)]"
                  strokeWidth={1}
                />
                <circle
                  cx={sat.endDot.x}
                  cy={sat.endDot.y}
                  r={2.25}
                  className="fill-[rgba(203,213,225,0.78)] stroke-[var(--bg)] [html.light_&]:fill-[rgba(51,65,85,0.78)]"
                  strokeWidth={1}
                />
              </g>
            ))}

            {/* Node Dots at Main Path Attach Points (note, hub left, hub right, reply) */}
            {geom.mainDots.map((dot, idx) => (
              <circle
                key={idx}
                cx={dot.x}
                cy={dot.y}
                r={2.25}
                className="fill-[rgba(203,213,225,0.82)] stroke-[var(--bg)] [html.light_&]:fill-[rgba(51,65,85,0.82)]"
                strokeWidth={1}
              />
            ))}

            {/* Glowing Pulse Dot traveling Note -> Hub -> Reply */}
            {pulsePoint && (
              <circle
                cx={pulsePoint.x}
                cy={pulsePoint.y}
                r={3.2}
                fill="var(--accent)"
                filter="url(#hero-pulse-glow)"
              />
            )}
          </svg>
        )}

        {/* SUBTLE CENTRAL HUB TILE (sits cleanly on top of lines at z-10, >= 38px below trust row) */}
        <div className="absolute left-1/2 top-[586px] -translate-x-1/2 z-10">
          <div
            ref={hubRef}
            data-hero-hub="true"
            className={cn(
              "size-11 rounded-xl border bg-[var(--surface)] flex items-center justify-center transition-all duration-300",
              "shadow-[0_6px_20px_-10px_rgba(0,0,0,0.34)] [html.light_&]:shadow-[0_6px_18px_-8px_rgba(15,23,42,0.14)]",
              hubLit
                ? "opacity-100 border-[var(--accent-border)] scale-[1.06] text-[var(--fg)] shadow-[0_0_24px_-4px_rgba(165,180,252,0.45)]"
                : "opacity-90 border-[var(--border-strong)] scale-100 text-[var(--muted-strong)]",
            )}
          >
            <OneReplyMark size={20} />
          </div>
        </div>

        {/* LEFT GUTTER #1: Slightly Tilted Handwritten Sticky-Note Card */}
        <div className="absolute left-[1.5%] top-[348px] w-[240px] min-[1360px]:w-[262px] z-10">
          <div
            ref={noteRef}
            data-hero-note="true"
            className="-rotate-2 rounded-2xl border border-[#352f20] bg-[#1a1813] [html.light_&]:border-[#e2d5a7] [html.light_&]:bg-[#fef9e7] px-4 py-3 text-left shadow-[0_12px_28px_-14px_rgba(0,0,0,0.34)] [html.light_&]:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)]"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.08em] text-[#b9ab86] [html.light_&]:text-[#736339]">
              <span>Rough note</span>
              <span>x.com/draft</span>
            </div>
            <p
              className="mt-1.5 min-h-[50px] text-[20px] leading-[1.15] font-medium text-[#ede3c8] [html.light_&]:text-[#2c2516]"
              style={{ fontFamily: "var(--font-handwriting), cursive" }}
            >
              {visibleNoteText}
              {showCaret && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[1.5px] h-[18px] align-middle ml-0.5 bg-[var(--accent)] animate-pulse"
                />
              )}
            </p>
          </div>
        </div>

        {/* LEFT GUTTER #2: Tone Chips centered directly above Sticky Note (hoverable & clickable micro-interaction, no side effects) */}
        <div className="absolute left-[1.5%] top-[288px] w-[240px] min-[1360px]:w-[262px] flex justify-center z-10">
          <div
            ref={chipsRef}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.28)] [html.light_&]:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)]"
          >
            {(["Direct", "Witty", "Warm"] as const).map((tone) => {
              const selected = activeToneChip === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setActiveToneChip((prev) => (prev === tone ? null : tone))
                  }
                  className={cn(
                    "refine-chip interactive-btn px-2 py-0.5 rounded-full text-[10.5px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-border)]",
                    selected &&
                      "!border-[var(--accent-border)] !bg-[var(--accent-bg)] !text-[var(--accent)]",
                  )}
                >
                  {tone}
                </button>
              );
            })}
          </div>
        </div>

        {/* LEFT GUTTER #3: shortcut keycap chip centered directly below Sticky Note */}
        <div className="absolute left-[1.5%] top-[496px] w-[240px] min-[1360px]:w-[262px] flex justify-center z-10">
          <button
            ref={keycapRef}
            type="button"
            aria-label="Draft shortcut preview"
            onClick={() => {}}
            className={cn(
              "pointer-events-auto interactive-btn inline-flex items-center gap-1.5 rounded-xl border bg-[var(--surface)] px-2.5 py-1.5 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.28)] [html.light_&]:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)] hover:border-[var(--accent-border)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-border)]",
              keycapPressed
                ? "translate-y-[2px] scale-[0.95] border-[var(--accent-border)]"
                : "border-[var(--border-strong)]",
            )}
          >
            <Kbd size="sm" keys={[insert]} className="text-[var(--fg)]" />
          </button>
        </div>

        {/* RIGHT GUTTER #1: Compact X-Style Polished Reply Card (brighter dark-mode contrast + lights up on pulse arrival) */}
        <div className="absolute right-[1.5%] top-[342px] w-[274px] min-[1360px]:w-[304px] z-10">
          <div
            ref={replyRef}
            data-hero-reply="true"
            className={cn(
              "rotate-1 rounded-2xl px-3.5 py-3 text-left transition-all duration-500 ease-[var(--ease)] motion-reduce:transition-none",
              "bg-[#121622] [html.light_&]:bg-[var(--surface)]",
              "ring-1 ring-inset ring-white/[0.08] [html.light_&]:ring-black/[0.04]",
              replyArrived
                ? "border border-[var(--accent-border)] shadow-[0_12px_34px_-10px_rgba(129,140,248,0.34)] [html.light_&]:shadow-[0_10px_28px_-10px_rgba(79,70,229,0.2)]"
                : "border border-white/[0.2] [html.light_&]:border-[var(--border-strong)] shadow-[0_12px_30px_-12px_rgba(0,0,0,0.42)] [html.light_&]:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.14)]",
            )}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Image
                  src="/demo/avatar-user.jpg"
                  alt="Dan Mercer"
                  width={24}
                  height={24}
                  className="size-6 rounded-full object-cover shrink-0 ring-1 ring-white/15 [html.light_&]:ring-black/10"
                />
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1 text-[11.5px]">
                    <span className="font-semibold text-white [html.light_&]:text-[var(--fg)] whitespace-nowrap">
                      Dan Mercer
                    </span>
                    <span className="text-[10.5px] text-slate-300/80 [html.light_&]:text-[var(--muted-foreground)] truncate">
                      @danmercer
                    </span>
                  </div>
                </div>
              </div>
              <span className="pill shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[7px] text-[9.5px] font-medium text-slate-100 [html.light_&]:text-[var(--muted-strong)]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: "var(--good)" }}
                />
                <span>In your voice</span>
              </span>
            </div>

            <p className="mt-2 text-[13.5px] leading-[1.45] text-[#f8fafc] [html.light_&]:text-[var(--fg)]">
              {POLISHED_REPLY}
            </p>
          </div>
        </div>

        {/* RIGHT GUTTER #2: "Free · 20 left" Mono Pill centered above Reply Card */}
        <div className="absolute right-[1.5%] top-[288px] w-[274px] min-[1360px]:w-[304px] flex justify-center z-10">
          <button
            ref={freePillRef}
            type="button"
            aria-label="Free daily draft quota preview"
            onClick={() => {}}
            className="pointer-events-auto pill interactive-btn flex items-center h-7 gap-1.5 px-2.5 rounded-[8px] text-[11px] bg-[var(--surface)] border border-[var(--border-strong)] shadow-[0_6px_16px_-10px_rgba(0,0,0,0.28)] [html.light_&]:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)] hover:-translate-y-px hover:border-[var(--accent-border)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-border)]"
          >
            <span className="font-semibold tracking-tight t-fg">Free</span>
            <span className="t-faint">·</span>
            <span className="font-mono-num text-slate-200/85 [html.light_&]:text-[var(--muted-strong)]">
              20 left
            </span>
          </button>
        </div>

        {/* RIGHT GUTTER #3: Illustrated Author Avatar Bubble centered below Reply Card */}
        <div className="absolute right-[1.5%] top-[494px] w-[274px] min-[1360px]:w-[304px] flex justify-center z-10">
          <div
            ref={avatarRef}
            className="size-9 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-0.5 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.28)] [html.light_&]:shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)]"
          >
            <Image
              src="/demo/avatar-maya.jpg"
              alt="Maya Lin illustrated avatar"
              width={32}
              height={32}
              className="size-full rounded-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* =================================================================
          COMPACT MOBILE / NARROW TABLET FALLBACK (< 1200px)
          Connector lines hidden below tablet width (< md); shown tablet-only
         ================================================================= */}
      <div className="min-[1200px]:hidden relative z-10 flex flex-col items-center gap-2 max-w-[360px] mx-auto mt-8">
        <div className="w-full -rotate-1 rounded-2xl border border-[#352f20] bg-[#1a1813] [html.light_&]:border-[#e2d5a7] [html.light_&]:bg-[#fef9e7] px-4 py-3 text-left shadow-[0_10px_22px_-12px_rgba(0,0,0,0.24)] [html.light_&]:shadow-[0_10px_22px_-12px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.08em] text-[#b9ab86] [html.light_&]:text-[#736339]">
            <span>Rough note</span>
            <span>x.com/draft</span>
          </div>
          <p
            className="mt-1 text-[20px] leading-[1.15] font-medium text-[#ede3c8] [html.light_&]:text-[#2c2516]"
            style={{ fontFamily: "var(--font-handwriting), cursive" }}
          >
            {visibleNoteText}
          </p>
        </div>

        {/* Tablet vertical connector hidden below md (< 768px); mobile keeps clean gap + 3rd bg item */}
        <div
          className="relative w-full flex flex-col items-center py-1.5 md:py-0"
          aria-hidden="true"
        >
          <span className="hidden md:block h-3.5 border-l border-dashed border-[var(--border-strong)]" />
          <div className="size-8 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] flex items-center justify-center opacity-90 shadow-sm">
            <OneReplyMark size={15} className="text-[var(--muted-strong)]" />
          </div>
          <span className="hidden md:block h-3.5 border-l border-dashed border-[var(--border-strong)]" />

          {/* Mobile 3rd decoration item (max 3 total on mobile): centered vertically beside hub, zero card overlap */}
          <div className="md:hidden pointer-events-none select-none absolute right-0 top-1/2 -translate-y-1/2">
            <div
              className="hero-float-a"
              style={{ animationDuration: "7.6s", animationDelay: "-3.7s" }}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/80 px-2 py-1 opacity-[0.58] [html.light_&]:opacity-[0.72] shadow-sm">
                <Image
                  src="/demo/avatar-maya.jpg"
                  alt=""
                  width={16}
                  height={16}
                  className="size-4 rounded-full object-cover"
                />
                <span className="h-[1.5px] w-2.5 rounded-full bg-[var(--border-strong)]" />
                <Image
                  src="/demo/avatar-user.jpg"
                  alt=""
                  width={16}
                  height={16}
                  className="size-4 rounded-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "w-full rounded-2xl px-4 py-3 text-left transition-all duration-300 motion-reduce:transition-none",
            "bg-[#121622] [html.light_&]:bg-[var(--surface)]",
            "ring-1 ring-inset ring-white/[0.08] [html.light_&]:ring-black/[0.03]",
            replyArrived
              ? "border border-[var(--accent-border)] shadow-[0_10px_26px_-10px_rgba(129,140,248,0.28)]"
              : "border border-white/[0.2] [html.light_&]:border-[var(--border-strong)] shadow-[0_10px_22px_-12px_rgba(0,0,0,0.28)] [html.light_&]:shadow-[0_10px_22px_-12px_rgba(15,23,42,0.12)]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Image
                src="/demo/avatar-user.jpg"
                alt="Dan Mercer"
                width={26}
                height={26}
                className="size-[26px] rounded-full object-cover shrink-0"
              />
              <div className="flex items-center gap-1 min-w-0 text-[12px]">
                <span className="font-semibold text-white [html.light_&]:text-[var(--fg)] truncate">
                  Dan Mercer
                </span>
                <span className="text-[11px] text-slate-300/80 [html.light_&]:text-[var(--muted-foreground)] truncate">
                  @danmercer
                </span>
              </div>
            </div>
            <span className="pill shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] text-[10px] font-medium text-slate-100 [html.light_&]:text-[var(--muted-strong)]">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: "var(--good)" }}
              />
              <span>In your voice</span>
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-[1.45] text-[#f8fafc] [html.light_&]:text-[var(--fg)]">
            {POLISHED_REPLY}
          </p>
        </div>
      </div>
    </section>
  );
}
