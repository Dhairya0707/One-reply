"use client";

import * as React from "react";
import { ShieldCheck, FileText, Link2, Zap } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/wensity/card";
import { Badge } from "@/components/wensity/badge";
import { Kbd } from "@/components/wensity/kbd";
import { useShortcutLabels } from "@/lib/platform";

export function CapabilitiesSection() {
  const { insert } = useShortcutLabels();

  return (
    <section
      id="features"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 py-12 sm:py-16 lg:py-24 scroll-mt-32"
    >
      <div className="max-w-[540px] mb-12">
        <h2 className="text-title text-[clamp(1.7rem,3.2vw,2.35rem)] text-[var(--fg)]">
          Built around how you write
        </h2>
        <p className="text-body mt-3 text-[var(--muted-foreground)]">
          Keep your own rhythm and skip the generic filler.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card 1: Voice Studio (7 cols) */}
        <div className="lg:col-span-7 craft-frame frame-card">
          <Card interactive className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="tile size-9 rounded-lg flex items-center justify-center text-[var(--accent)]">
                  <FileText className="size-4" />
                </div>
                <Badge variant="brand" size="sm">
                  Voice Studio
                </Badge>
              </div>
              <CardTitle className="text-[19px]">
                Write your style rules once
              </CardTitle>
              <CardDescription className="text-[14.5px] text-[var(--muted-foreground)] leading-relaxed pt-1">
                Paste a few real posts or list words to avoid. Every draft follows your rules automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] p-4 text-[13px] leading-relaxed text-[var(--muted-strong)] space-y-1.5">
                <div>• Short, direct, builder perspective</div>
                <div>• Lead with one concrete observation</div>
                <div>• Never use &quot;Great post!&quot; or &quot;Spot on&quot;</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card 2: Clean Drafts (5 cols) */}
        <div className="lg:col-span-5 craft-frame frame-card">
          <Card interactive className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="tile size-9 rounded-lg flex items-center justify-center text-[var(--good)]">
                  <ShieldCheck className="size-4" />
                </div>
                <Badge variant="success" size="sm">
                  Clean output
                </Badge>
              </div>
              <CardTitle className="text-[19px]">
                No robotic AI phrasing
              </CardTitle>
              <CardDescription className="text-[14.5px] text-[var(--muted-foreground)] leading-relaxed pt-1">
                Catches empty praise openers and stiff filler before you post.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-2.5">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] p-3.5 text-[13px]">
                <p className="text-[var(--muted-foreground)] line-through decoration-[var(--primitive-destructive)]/60">
                  &quot;Spot on! This is a total game-changer — couldn&apos;t agree more.&quot;
                </p>
              </div>
              <div className="rounded-xl border border-[var(--good-border)] bg-[var(--good-bg)] p-3.5 text-[13px]">
                <p className="text-[var(--fg)]">
                  &quot;Keeping retries outside the main thread saves a ton of pain later.&quot;
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card 3: Thread Context (5 cols) */}
        <div className="lg:col-span-5 craft-frame frame-card">
          <Card interactive className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="tile size-9 rounded-lg flex items-center justify-center text-[var(--accent)]">
                  <Link2 className="size-4" />
                </div>
                <Badge variant="neutral" size="sm">
                  Thread context
                </Badge>
              </div>
              <CardTitle className="text-[19px]">
                Reads nearby thread context
              </CardTitle>
              <CardDescription className="text-[14.5px] text-[var(--muted-foreground)] leading-relaxed pt-1">
                Uses the post, quoted content, shared link, and up to five nearby replies when available.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" size="md">
                  Parent post
                </Badge>
                <Badge variant="outline" size="md">
                  Quoted tweet
                </Badge>
                <Badge variant="outline" size="md">
                  Shared link
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card 4: Keyboard Speed (7 cols) */}
        <div className="lg:col-span-7 craft-frame frame-card">
          <Card interactive className="craft-inner h-full border-0 bg-transparent shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="tile size-9 rounded-lg flex items-center justify-center text-[var(--accent)]">
                  <Zap className="size-4" />
                </div>
                <Badge variant="neutral" size="sm">
                  Fast workflow
                </Badge>
              </div>
              <CardTitle className="text-[19px]">
                Draft and insert without leaving X
              </CardTitle>
              <CardDescription className="text-[14.5px] text-[var(--muted-foreground)] leading-relaxed pt-1">
                Generate a draft in the Chrome side panel and drop it into the reply box in one click.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] px-4 py-3">
                <span className="text-[13px] text-[var(--muted-strong)]">
                  Keyboard shortcut in side panel
                </span>
                <div className="flex items-center gap-2 text-[12px] text-[var(--muted-foreground)]">
                  <span>Generate</span>
                  <Kbd size="sm" keys={[insert]} className="text-[var(--muted-strong)]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
