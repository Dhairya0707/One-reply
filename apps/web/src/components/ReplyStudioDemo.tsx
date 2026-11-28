"use client";

import * as React from "react";
import {
  Check,
  MessageCircle,
  Repeat2,
  Heart,
  Lock,
  PanelRight,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/wensity/avatar";
import { Switch } from "@/components/wensity/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/wensity/tabs";
import { useTheme } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";

type StyleKey = "Plain" | "Sharp" | "Expert";
type ToneKey = "Casual" | "Warm" | "Witty" | "Direct";
type LengthKey = "Short" | "Medium" | "Full";
type ApproachKey = "auto" | "value_first" | "contrarian" | "question";
type RefineKey = "shorter" | "direct" | "humanize" | "humor" | "lessPromo";

interface Scenario {
  id: string;
  label: string;
  author: string;
  handle: string;
  statusUrl: string;
  initials: string;
  avatarBg: string;
  time: string;
  post: string;
  snippet: string;
  genericSlop: string;
  sampleAngle: string;
  refines: Record<RefineKey, string>;
  replies: {
    Plain: string;
    Sharp: string;
    Expert: string;
  };
}

const SCENARIOS: Scenario[] = [
  {
    id: "launch",
    label: "Founder launch",
    author: "Maya Lin",
    handle: "@mayalin_builds",
    statusUrl: "x.com/mayalin_builds/status/18649",
    initials: "ML",
    avatarBg: "#6366f1",
    time: "2h",
    post: "Shipped our billing rewrite after 3 weeks of fighting webhook edge cases. Moving idempotency keys out of memory into Postgres made retries boring again.",
    snippet: "Shipped our billing rewrite after 3 weeks of fighting webhook edge cases...",
    genericSlop:
      "Spot on! Congrats on shipping the rewrite, huge milestone for reliability! Thanks for sharing!",
    sampleAngle: "postgres keys saved me twice too",
    replies: {
      Plain:
        "Once billing state lives in Postgres instead of memory, retries stop being scary. Worth every bit of those three weeks.",
      Sharp:
        "In-memory idempotency keys fail the moment a process restarts mid-retry. Postgres is where billing state belongs.",
      Expert:
        "Persisting idempotency keys in Postgres turns webhook edge cases into repeatable transactions instead of memory-bound guesswork.",
    },
    refines: {
      shorter:
        "Moving idempotency keys into Postgres makes billing retries boring again. Worth the rewrite.",
      direct:
        "Putting idempotency keys in Postgres instead of memory is always the right call for billing retries.",
      humanize:
        "Three weeks on webhook edge cases is rough. Glad moving idempotency into Postgres settled retries down.",
      humor:
        "In-memory idempotency keys work great right up until webhook edge cases test your patience. Glad Postgres made billing boring.",
      lessPromo:
        "Moving idempotency keys out of memory into Postgres is a practical fix for webhook edge cases.",
    },
  },
  {
    id: "engineering",
    label: "Engineering take",
    author: "Devon Patel",
    handle: "@devonpatel",
    statusUrl: "x.com/devonpatel/status/18641",
    initials: "DP",
    avatarBg: "#059669",
    time: "4h",
    post: "Hot take: most teams do not have a database scaling problem. They have an N+1 query inside a dashboard endpoint nobody profiled in six months.",
    snippet: "Hot take: most teams do not have a database scaling problem...",
    genericSlop:
      "Couldn't agree more! Great insights, thanks for sharing!",
    sampleAngle: "profiling the dashboard query fixed ours",
    replies: {
      Plain:
        "Nine times out of ten, opening the query profiler on one stale endpoint beats paying for a bigger database.",
      Sharp:
        "Most database scaling problems are just one unprofiled N+1 loop sitting inside a dashboard route.",
      Expert:
        "Profiling stale dashboard endpoints almost always exposes repeated N+1 queries long before database capacity becomes a bottleneck.",
    },
    refines: {
      shorter: "An unprofiled N+1 query in a dashboard endpoint causes most slowdowns.",
      direct: "Profile the dashboard endpoint for N+1 loops before scaling the database.",
      humanize: "Crazy how often one forgotten N+1 query sits untouched in a dashboard route for six months.",
      humor: "Nothing scales a database faster than finding an N+1 loop nobody checked in six months.",
      lessPromo: "Checking dashboard endpoints for N+1 queries usually settles scaling debates quickly.",
    },
  },
  {
    id: "design",
    label: "Product craft",
    author: "Sora Takahashi",
    handle: "@sora_ui",
    statusUrl: "x.com/sora_ui/status/18633",
    initials: "ST",
    avatarBg: "#d97706",
    time: "1h",
    post: "Removed three modal dialogs from onboarding today and replaced them with a single inline checklist. Activation jumped because people stopped losing context.",
    snippet: "Removed three modal dialogs from onboarding today and replaced them...",
    genericSlop:
      "Love this approach! Great execution on simplifying onboarding, thanks for sharing!",
    sampleAngle: "inline checklists feel calmer than modals",
    replies: {
      Plain:
        "Modals interrupt momentum right when someone starts. One inline checklist lets them finish without re-orienting.",
      Sharp:
        "Modals break context mid-setup. Keeping onboarding in a single inline checklist lets people finish without losing focus.",
      Expert:
        "Replacing modal stacks with an inline checklist protects spatial context during onboarding, which is why activation improves.",
    },
    refines: {
      shorter: "Replacing onboarding modals with one inline checklist keeps people in context.",
      direct: "An inline checklist keeps onboarding focused without interrupting context like modals do.",
      humanize: "Cutting three onboarding modals down to one calm inline checklist makes the whole flow feel nicer.",
      humor: "Turns out people prefer an inline checklist over closing three modals explaining the same screen.",
      lessPromo: "Moving onboarding out of three modal dialogs into an inline checklist keeps context intact.",
    },
  },
];

const REFINE_CHIPS: { id: RefineKey; label: string }[] = [
  { id: "shorter", label: "Shorter" },
  { id: "direct", label: "More direct" },
  { id: "humanize", label: "Humanize" },
  { id: "humor", label: "Add humor" },
  { id: "lessPromo", label: "Less promo" },
];

const VOICE_SAMPLES = [
  "Keep replies grounded in what the post or note actually says.",
  "Short plain sentences. Zero em dashes or hype openers.",
  "Only polish my angle, never invent new examples.",
] as const;

function polishSentence(raw: string): string {
  const normalized = raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\bpg\b/gi, "Postgres")
    .replace(/\bwk\b/gi, "week")
    .replace(/\bidk\b/gi, "not sure")
    .replace(/\bi\b/g, "I");

  if (!normalized) return "";
  const cap = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}

function buildReplyFromInputs({
  scenario,
  angle,
  style,
  tone,
  length,
  approach,
}: {
  scenario: Scenario;
  angle: string;
  style: StyleKey;
  tone: ToneKey;
  length: LengthKey;
  approach: ApproachKey;
}): string {
  const trimmedAngle = angle.trim();

  // If the user typed an angle, strictly polish ONLY their input without adding external facts.
  if (trimmedAngle) {
    let base = polishSentence(trimmedAngle);

    if (tone === "Warm" && !/^thanks|^glad|^nice|^love/i.test(base)) {
      base = `Glad you shared this. ${base}`;
    } else if (tone === "Direct") {
      base = base.replace(/^Honestly,\s*/i, "").replace(/^Same here,?\s*/i, "");
      base = base.charAt(0).toUpperCase() + base.slice(1);
    } else if (tone === "Witty" && style === "Sharp") {
      base = base.replace(/\.$/, " — hard lesson.");
      base = base.replace(" — ", ". ");
    }

    if (approach === "question" && !base.endsWith("?")) {
      base = `${base} Curious how you approached this?`;
    } else if (approach === "value_first" && length !== "Short" && !/^Agree/i.test(base)) {
      base = `Agree here. ${base}`;
    } else if (approach === "contrarian" && !/^Worth noting/i.test(base)) {
      base = `Different angle on this: ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
    }

    if (length === "Short") {
      return base.split(". ")[0].replace(/\.$/, "") + (base.endsWith("?") ? "" : ".");
    }
    return base;
  }

  // Otherwise derive strictly from the active post + selected dials
  let base = scenario.replies[style];

  if (tone === "Warm") {
    base = `Nice win. ${base}`;
  } else if (tone === "Witty") {
    base = scenario.refines.humor;
  } else if (tone === "Direct") {
    base = scenario.refines.direct;
  }

  if (approach === "question" && !base.endsWith("?")) {
    base = `${base.split(". ")[0]}. How long did that transition take?`;
  } else if (approach === "contrarian") {
    base = `Works well here, though ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
  }

  if (length === "Short") {
    const first = base.split(". ")[0];
    return first.endsWith("?") || first.endsWith(".") ? first : `${first}.`;
  }

  if (length === "Full" && base.split(". ").length === 1) {
    return `${base} Good reminder to keep the fix simple first.`;
  }

  return base;
}

export function ReplyStudioDemo() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  const [scenarioId, setScenarioId] = React.useState<string>(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  const [activeView, setActiveView] = React.useState<"drafting" | "voice">("drafting");
  const [creditsLeft, setCreditsLeft] = React.useState<number>(20);
  const [contextExpanded, setContextExpanded] = React.useState<boolean>(false);
  const [seeDifference, setSeeDifference] = React.useState<boolean>(false);

  // Sidepanel dials (collapsed under "Adjust" by default, matching real extension)
  const [adjustOpen, setAdjustOpen] = React.useState<boolean>(false);
  const [style, setStyle] = React.useState<StyleKey>("Plain");
  const [length, setLength] = React.useState<LengthKey>("Short");
  const [tone, setTone] = React.useState<ToneKey>("Casual");
  const [approach, setApproach] = React.useState<ApproachKey>("auto");

  // Draft, History & Angle State
  const initialDraft = React.useMemo(
    () =>
      buildReplyFromInputs({
        scenario: SCENARIOS[0],
        angle: "",
        style: "Plain",
        tone: "Casual",
        length: "Short",
        approach: "auto",
      }),
    [],
  );

  const [draftText, setDraftText] = React.useState<string>(initialDraft);
  const [history, setHistory] = React.useState<string[]>([initialDraft]);
  const [historyIndex, setHistoryIndex] = React.useState<number>(0);
  const [angleInput, setAngleInput] = React.useState<string>("");

  // Generation / Streaming state (matching extension/sidepanel.js)
  const [genPhase, setGenPhase] = React.useState<"idle" | "preparing" | "streaming">("idle");
  const [statusPillText, setStatusPillText] = React.useState<string>(
    "Calibrating room vibe & peer angle...",
  );
  const [timingLabel, setTimingLabel] = React.useState<string>("0.8s");
  const [streamingWords, setStreamingWords] = React.useState<string[]>([]);

  // Micro-states: Insert, Copy, Panel Toast, Composer sync
  const [insertedReply, setInsertedReply] = React.useState<string | null>(null);
  const [insertLabel, setInsertLabel] = React.useState<string>("Insert into reply");
  const [copiedState, setCopiedState] = React.useState<boolean>(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);
  const [rescanning, setRescanning] = React.useState<boolean>(false);

  const timersRef = React.useRef<number[]>([]);
  const debounceAngleRef = React.useRef<number | null>(null);
  const rescanTimerRef = React.useRef<number | null>(null);
  const angleTypeTimerRef = React.useRef<number | null>(null);

  const clearAllTimers = React.useCallback(() => {
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  }, []);

  React.useEffect(() => {
    return () => {
      clearAllTimers();
      if (debounceAngleRef.current) window.clearTimeout(debounceAngleRef.current);
      if (rescanTimerRef.current) window.clearTimeout(rescanTimerRef.current);
      if (angleTypeTimerRef.current) window.clearInterval(angleTypeTimerRef.current);
    };
  }, [clearAllTimers]);

  const showPanelToast = React.useCallback((msg: string) => {
    setToastMsg(msg);
    const id = window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
    timersRef.current.push(id);
  }, []);

  const commitToHistory = React.useCallback((nextText: string) => {
    setHistory((prev) => {
      if (prev[historyIndex] === nextText) return prev;
      const sliced = prev.slice(0, historyIndex + 1);
      const next = [...sliced, nextText];
      setHistoryIndex(next.length - 1);
      return next;
    });
  }, [historyIndex]);

  // Exact replica of generateReply() loading + polarity stream animation from extension/sidepanel.js
  const runGeneration = React.useCallback(
    (targetReply: string, customAngleUsed: boolean, spendCredit = true) => {
      clearAllTimers();
      const startTime = performance.now();

      setGenPhase("preparing");
      setTimingLabel("Drafting...");
      setStatusPillText(
        customAngleUsed
          ? "Steering with your angle..."
          : "Calibrating room vibe & peer angle...",
      );
      setStreamingWords([]);

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const prepDelay = prefersReduced ? 80 : 420;

      const t1 = window.setTimeout(() => {
        if (prefersReduced) {
          setGenPhase("idle");
          setDraftText(targetReply);
          setTimingLabel("0.8s");
          commitToHistory(targetReply);
          if (spendCredit) setCreditsLeft((c) => Math.max(1, c - 1));
          return;
        }

        setGenPhase("streaming");
        const words = targetReply.split(" ");
        let idx = 0;

        const streamId = window.setInterval(() => {
          idx += 1;
          if (idx <= words.length) {
            const slice = words.slice(0, idx);
            setStreamingWords(slice);
            setDraftText(slice.join(" "));
          } else {
            window.clearInterval(streamId);
            const rawSec = ((performance.now() - startTime) / 1000).toFixed(1);
            const displaySec = Number(rawSec) < 0.6 ? "0.8" : rawSec;

            const settleId = window.setTimeout(() => {
              setGenPhase("idle");
              setDraftText(targetReply);
              setTimingLabel(`${displaySec}s`);
              setStreamingWords([]);
              commitToHistory(targetReply);
              if (spendCredit) setCreditsLeft((c) => Math.max(1, c - 1));
            }, 280);
            timersRef.current.push(settleId);
          }
        }, 35);

        timersRef.current.push(streamId);
      }, prepDelay);

      timersRef.current.push(t1);
    },
    [clearAllTimers, commitToHistory],
  );

  // Switch scenario tabs cleanly
  const handleScenarioChange = (nextId: string) => {
    if (angleTypeTimerRef.current) {
      window.clearInterval(angleTypeTimerRef.current);
      angleTypeTimerRef.current = null;
    }
    if (debounceAngleRef.current) window.clearTimeout(debounceAngleRef.current);
    const nextScenario = SCENARIOS.find((s) => s.id === nextId) ?? SCENARIOS[0];
    setScenarioId(nextId);
    setActiveView("drafting");
    setAdjustOpen(false);
    setInsertedReply(null);
    setAngleInput("");
    setContextExpanded(false);

    const nextReply = buildReplyFromInputs({
      scenario: nextScenario,
      angle: "",
      style,
      tone,
      length,
      approach,
    });
    setHistory([nextReply]);
    setHistoryIndex(0);
    runGeneration(nextReply, false, false);
  };

  // Refine chips handler (exact copy + behavior of refineDraft() in sidepanel.js)
  const handleRefine = (mode: RefineKey, label: string) => {
    if (genPhase !== "idle") return;
    clearAllTimers();
    setGenPhase("preparing");
    setTimingLabel("Refining...");
    setStatusPillText(`Refining: ${label.toLowerCase()}...`);

    const target = scenario.refines[mode];
    const t = window.setTimeout(() => {
      setGenPhase("idle");
      setDraftText(target);
      setTimingLabel("0.7s");
      commitToHistory(target);
      showPanelToast(`Refined: ${label}`);
    }, 340);
    timersRef.current.push(t);
  };

  // Dial changes inside Adjust sheet
  const updateDialAndRegen = (next: {
    style?: StyleKey;
    length?: LengthKey;
    tone?: ToneKey;
    approach?: ApproachKey;
  }) => {
    const s = next.style ?? style;
    const l = next.length ?? length;
    const t = next.tone ?? tone;
    const a = next.approach ?? approach;

    if (next.style) setStyle(next.style);
    if (next.length) setLength(next.length);
    if (next.tone) setTone(next.tone);
    if (next.approach) setApproach(next.approach);

    const nextReply = buildReplyFromInputs({
      scenario,
      angle: angleInput,
      style: s,
      tone: t,
      length: l,
      approach: a,
    });
    runGeneration(nextReply, Boolean(angleInput.trim()), false);
  };

  // Handle typing or submitting the bottom angle input
  const handleAngleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (angleTypeTimerRef.current) {
      window.clearInterval(angleTypeTimerRef.current);
      angleTypeTimerRef.current = null;
    }
    const val = e.target.value;
    setAngleInput(val);

    if (debounceAngleRef.current) window.clearTimeout(debounceAngleRef.current);
    debounceAngleRef.current = window.setTimeout(() => {
      const nextReply = buildReplyFromInputs({
        scenario,
        angle: val,
        style,
        tone,
        length,
        approach,
      });
      runGeneration(nextReply, Boolean(val.trim()), true);
    }, 620);
  };

  const handleSubmitAngle = (customVal?: string) => {
    if (debounceAngleRef.current) window.clearTimeout(debounceAngleRef.current);
    if (angleTypeTimerRef.current) {
      window.clearInterval(angleTypeTimerRef.current);
      angleTypeTimerRef.current = null;
    }
    const val = (customVal ?? angleInput).trim();
    if (!val) return;
    if (customVal !== undefined) setAngleInput(customVal);

    const nextReply = buildReplyFromInputs({
      scenario,
      angle: val,
      style,
      tone,
      length,
      approach,
    });
    runGeneration(nextReply, true, true);
  };

  // Clicking the hint CTA types the angle into the panel's bottom input and triggers generation
  const handleSampleAngleClick = (sampleText: string) => {
    if (debounceAngleRef.current) window.clearTimeout(debounceAngleRef.current);
    if (angleTypeTimerRef.current) {
      window.clearInterval(angleTypeTimerRef.current);
      angleTypeTimerRef.current = null;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      handleSubmitAngle(sampleText);
      return;
    }

    setAngleInput("");
    let idx = 0;
    angleTypeTimerRef.current = window.setInterval(() => {
      idx += 3;
      if (idx >= sampleText.length) {
        setAngleInput(sampleText);
        if (angleTypeTimerRef.current) {
          window.clearInterval(angleTypeTimerRef.current);
          angleTypeTimerRef.current = null;
        }
        const nextReply = buildReplyFromInputs({
          scenario,
          angle: sampleText,
          style,
          tone,
          length,
          approach,
        });
        runGeneration(nextReply, true, true);
      } else {
        setAngleInput(sampleText.slice(0, idx));
      }
    }, 18);
  };

  // History undo/redo
  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const idx = historyIndex - 1;
    setHistoryIndex(idx);
    setDraftText(history[idx]);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const idx = historyIndex + 1;
    setHistoryIndex(idx);
    setDraftText(history[idx]);
  };

  // Copy & Insert
  const handleCopy = () => {
    navigator.clipboard?.writeText(draftText).catch(() => {});
    setCopiedState(true);
    showPanelToast("Copied draft to clipboard");
    const t = window.setTimeout(() => setCopiedState(false), 1400);
    timersRef.current.push(t);
  };

  const handleInsert = () => {
    setInsertedReply(draftText);
    setInsertLabel("Inserted ✓");
    showPanelToast("Inserted into X reply composer");
    const t = window.setTimeout(() => setInsertLabel("Insert into reply"), 1800);
    timersRef.current.push(t);
  };

  const handleRescan = () => {
    if (rescanTimerRef.current) window.clearTimeout(rescanTimerRef.current);
    const nextReply = buildReplyFromInputs({
      scenario,
      angle: angleInput,
      style,
      tone,
      length,
      approach,
    });
    runGeneration(nextReply, Boolean(angleInput.trim()), true);
    setRescanning(true);
    rescanTimerRef.current = window.setTimeout(() => {
      setRescanning(false);
      rescanTimerRef.current = null;
    }, 550);
  };

  const charCount = draftText.length;
  const ringOffset = 47.12 - Math.min(charCount / 280, 1) * 47.12;
  const displayLengthLabel = length === "Full" ? "Long" : length;
  const isCustomParams =
    style !== "Plain" || tone !== "Casual" || length !== "Short" || approach !== "auto";

  return (
    <section
      id="demo"
      className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-2 sm:pt-3 pb-12 sm:pb-16 scroll-mt-20"
    >
      {/* Top Scenario Tabs + Prominent "See the difference" Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <Tabs value={scenarioId} onValueChange={handleScenarioChange} variant="pills" size="sm">
          <TabsList>
            {SCENARIOS.map((item) => (
              <TabsTrigger key={item.id} value={item.id}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div
          className={cn(
            "inline-flex items-center rounded-xl border px-3 py-1.5 transition-colors",
            seeDifference
              ? "border-[var(--accent-border)] bg-[var(--accent-bg)]"
              : "border-[var(--border)] bg-[var(--frame-bg)]",
          )}
        >
          <Switch
            switchSize="sm"
            fullWidth={false}
            checked={seeDifference}
            onCheckedChange={setSeeDifference}
            label="See the difference"
            labelPosition="left"
          />
        </div>
      </div>

      {/* Unified Chrome Browser Frame: X Feed Left (7 cols) + Faithful Chrome Side Panel Right (5 cols) */}
      <div className="craft-frame frame-master shadow-[0_24px_64px_-24px_rgba(0,0,0,0.45)]">
        <div className="craft-inner flex flex-col">
          {/* Authentic Chrome Top Browser Bar */}
          <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--soft-bg)]">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-[var(--border-strong)]" />
              <span className="size-2.5 rounded-full bg-[var(--border-strong)]" />
              <span className="size-2.5 rounded-full bg-[var(--border-strong)]" />
            </div>

            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--inner-bg)] px-3 py-1 text-[12px] text-[var(--muted-foreground)] max-w-[360px] w-full justify-center truncate">
              <Lock className="size-3 shrink-0 text-[var(--faint)]" />
              <span className="truncate">{scenario.statusUrl}</span>
            </div>

            <div className="flex items-center gap-2 text-[12px] text-[var(--muted-strong)]">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--fg)]">
                <PanelRight className="size-3.5 text-[var(--accent)]" />
                <span>Chrome side panel</span>
              </span>
            </div>
          </div>

          {/* Main Split: X Post (Left 7 cols) + Real Side Panel Replica (Right 5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Pane: Active X Post + Reply Composer */}
            <div className="lg:col-span-7 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[var(--border)] flex flex-col justify-between gap-5 bg-[var(--inner-bg)]">
              <div className="space-y-5">
                {/* Author Post */}
                <div className="flex items-start gap-3.5">
                  <div className="flex flex-col items-center">
                    <Avatar size="md">
                      <AvatarFallback tone="blue">{scenario.initials}</AvatarFallback>
                    </Avatar>
                    <div className="w-[2px] h-16 mt-2 rounded-full bg-[var(--border-strong)]" />
                  </div>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[15px] text-[var(--fg)]">
                        {scenario.author}
                      </span>
                      <span className="text-[13px] text-[var(--muted-foreground)]">
                        {scenario.handle}
                      </span>
                      <span className="text-[13px] text-[var(--faint)]">· {scenario.time}</span>
                    </div>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--fg)]">
                      {scenario.post}
                    </p>

                    <div className="mt-3 flex items-center gap-6 text-[12px] text-[var(--muted-foreground)]">
                      <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                        <MessageCircle className="size-3.5" />
                        <span>12</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Repeat2 className="size-3.5" />
                        <span>9</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Heart className="size-3.5" />
                        <span>148</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Active X Reply Composer */}
                <div className="flex items-start gap-3.5">
                  <Avatar size="md">
                    <AvatarFallback tone="neutral">YO</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] p-4">
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--muted-foreground)] mb-2">
                      <span>Replying to {scenario.handle}</span>
                      {insertedReply ? (
                        <span className="inline-flex items-center gap-1 text-[var(--good)] font-medium">
                          <Check className="size-3.5" />
                          Inserted
                        </span>
                      ) : (
                        <span>X reply box</span>
                      )}
                    </div>

                    <p
                      className={cn(
                        "text-[14px] leading-relaxed min-h-[2.75rem]",
                        insertedReply ? "text-[var(--fg)]" : "text-[var(--muted-strong)]",
                      )}
                    >
                      {insertedReply ?? draftText}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-[var(--muted-foreground)] tabular-nums">
                        {(insertedReply ?? draftText).length} / 280 chars
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold transition-colors",
                          insertedReply
                            ? "bg-[var(--fg)] text-[var(--bg)]"
                            : "bg-[var(--muted)] text-[var(--muted-foreground)]",
                        )}
                      >
                        Reply
                      </span>
                    </div>
                  </div>
                </div>
                {/* Generic AI Comparison Card (appears smoothly under X reply box when "See the difference" is ON) */}
                <div
                  aria-hidden={!seeDifference}
                  className={cn(
                    "grid transition-all duration-200 ease-[var(--ease)] motion-reduce:transition-none",
                    seeDifference
                      ? "grid-rows-[1fr] opacity-100 translate-y-0"
                      : "grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none",
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="flex items-start gap-3.5 pt-1">
                      <div className="size-9 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1 rounded-xl border border-[var(--border)] border-l-2 border-l-[var(--border-strong)] bg-[var(--soft-bg)] px-4 py-3 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] text-[var(--muted-foreground)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--faint)]" />
                            <span>Generic AI · hollow filler</span>
                          </span>
                          <span className="sp-tag select-none">sounds like everyone</span>
                        </div>
                        <p className="text-[13px] leading-relaxed text-[var(--muted-foreground)] line-through decoration-[var(--faint)]/60">
                          {scenario.genericSlop}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Angle Hint Bar */}
              <div className="select-none rounded-xl border border-[var(--border)] bg-[var(--soft-bg)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
                <span className="text-[var(--muted-strong)] font-medium">
                  Try adding an angle:
                </span>
                <button
                  type="button"
                  onClick={() => handleSampleAngleClick(scenario.sampleAngle)}
                  className="pill interactive-btn px-3 py-1 rounded-lg text-[12px] font-medium text-[var(--fg)] cursor-pointer select-none"
                >
                  &quot;{scenario.sampleAngle}&quot; →
                </button>
              </div>
            </div>

            {/* =================================================================
                RIGHT PANE: 1:1 FAITHFUL REPLICA OF CHROME SIDEPANEL (sidepanel.html)
               ================================================================= */}
            <aside
              aria-label="OneReply Chrome Side Panel Preview"
              className="lg:col-span-5 relative flex flex-col bg-[var(--bg)] overflow-hidden min-h-[590px] shadow-[-12px_0_32px_-20px_rgba(0,0,0,0.4)]"
            >
              {/* Subtle Grain Overlay matching sidepanel */}
              <div className="grain opacity-30" aria-hidden="true" />

              {/* Floating Toast inside panel (exact extension toast) */}
              <div
                style={{ top: "54px" }}
                className={cn(
                  "sp-toast pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-[9px] text-[11.5px] font-medium transition-all duration-300 whitespace-nowrap",
                  toastMsg ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2",
                )}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                <span>{toastMsg ?? "Inserted into X reply composer"}</span>
              </div>

              {/* ==================== VIEW 1: DRAFTING ==================== */}
              {activeView === "drafting" ? (
                <div className="relative z-10 flex flex-col flex-1 min-h-0">
                  {/* 1. TOP ACCOUNT & CREDITS BAR (exact structure from sidepanel.html L43-164) */}
                  <header className="flex items-center justify-between px-4 pb-2.5 pt-4 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        title="Account menu"
                        aria-label="Account menu"
                        onClick={() => showPanelToast("Signed in · Free plan active")}
                        className="sp-avatar sp-avatar-square interactive-btn relative w-7 h-7 text-[11px] shrink-0 cursor-pointer"
                        style={{ background: "#4f46e5" }}
                      >
                        <span>D</span>
                        <span className="status-dot absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full" />
                      </button>

                      <div
                        onClick={() => showPanelToast(`${creditsLeft} daily drafts remaining`)}
                        className="pill flex items-center h-7 gap-1.5 px-2.5 rounded-[8px] text-[11px] cursor-pointer"
                      >
                        <span className="font-semibold tracking-tight t-fg">Free</span>
                        <span className="t-faint">·</span>
                        <span className="font-mono-num t-muted">{creditsLeft} left</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveView("voice")}
                        title="Open Voice Profile Studio"
                        className="pill interactive-btn flex items-center h-7 gap-1.5 px-2.5 rounded-[8px] text-[11px] font-medium t-muted-strong cursor-pointer"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: "var(--good)" }}
                        />
                        <span>Voice</span>
                        <svg
                          className="w-2.5 h-2.5 t-faint"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M7 17L17 7M9 7h8v8" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={toggleTheme}
                        title="Switch Dark / Light theme"
                        aria-label="Switch theme"
                        className="tile interactive-btn w-7 h-7 rounded-[8px] flex items-center justify-center transition-transform duration-200 active:scale-90 cursor-pointer"
                      >
                        {isLight ? (
                          <svg
                            className="w-3.5 h-3.5 pointer-events-none"
                            style={{ color: "var(--fg)", opacity: 0.88 }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                          </svg>
                        ) : (
                          <svg
                            className="w-3.5 h-3.5 pointer-events-none"
                            style={{ color: "var(--fg)", opacity: 0.88 }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </header>

                  {/* 2. MAIN WORKSPACE */}
                  <div className="flex-1 flex flex-col justify-start px-4 pt-1.5 pb-2 gap-3 min-h-0">
                    {/* DETECTED POST STRIP */}
                    <section className="craft-frame frame-card shrink-0">
                      <div className="craft-inner">
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setContextExpanded((v) => !v)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div
                              className="sp-author-avatar shrink-0"
                              style={{ background: scenario.avatarBg }}
                            >
                              {scenario.initials}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="text-[12.5px] font-semibold truncate t-fg"
                                  style={{ letterSpacing: "-0.01em" }}
                                >
                                  {scenario.author}
                                </span>
                                <span className="text-[11px] t-faint truncate">
                                  {scenario.handle}
                                </span>
                              </div>
                              <p className="text-[11.5px] t-muted truncate mt-0.5">
                                {scenario.snippet}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="badge-good px-2 py-0.5 text-[10px] font-medium">
                              <span
                                className="w-1 h-1 rounded-full"
                                style={{ background: "var(--good)" }}
                              />
                              High fit
                            </span>
                            <button
                              type="button"
                              onClick={handleRescan}
                              title="Rescan active post context"
                              aria-label="Rescan post"
                              className="tile interactive-btn w-6 h-6 rounded-[7px] t-muted cursor-pointer"
                            >
                              <svg
                                className={cn("w-3 h-3", rescanning && "animate-spin")}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {contextExpanded && (
                          <div className="px-3 pb-3 pt-2 hairline-t space-y-2">
                            <p className="text-xs leading-relaxed t-muted">
                              {scenario.post}
                            </p>
                          </div>
                        )}
                      </div>
                    </section>

                    {/* DRAFT CANVAS (exact replica of #draft-card in sidepanel.html) */}
                    <section className="craft-frame frame-draft shrink-0">
                      <div className="craft-inner flex flex-col relative">
                        {/* Header: To @handle + latency + char ring */}
                        <div className="flex items-center justify-between px-4 py-2.5 hairline-b shrink-0">
                          <div className="flex items-center gap-1.5 text-[11.5px] min-w-0">
                            <span className="t-faint">To</span>
                            <span className="font-semibold t-accent truncate">
                              {scenario.handle}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono-num text-[10.5px] t-faint">
                              {timingLabel}
                            </span>
                            <div
                              className="flex items-center gap-1.5"
                              title="Character count (max 280)"
                            >
                              <svg className="w-3.5 h-3.5 -rotate-90" viewBox="0 0 20 20">
                                <circle
                                  cx="10"
                                  cy="10"
                                  r="7.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeOpacity="0.12"
                                  strokeWidth="2.2"
                                />
                                <circle
                                  cx="10"
                                  cy="10"
                                  r="7.5"
                                  fill="none"
                                  stroke="var(--accent-strong)"
                                  strokeWidth="2.2"
                                  strokeDasharray="47.12"
                                  strokeDashoffset={ringOffset}
                                  strokeLinecap="round"
                                  className="transition-all duration-300"
                                />
                              </svg>
                              <span className="font-mono-num text-[11px] t-muted">
                                {charCount}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Main Textarea & Real Sidepanel Loading/Polarity Overlays */}
                        <div className="relative flex flex-col px-4 py-3">
                          <textarea
                            rows={4}
                            maxLength={280}
                            spellCheck={true}
                            value={draftText}
                            onChange={(e) => setDraftText(e.target.value)}
                            placeholder="Drafting in your natural voice..."
                            className={cn(
                              "draft-textarea w-full min-h-[104px] max-h-[156px] resize-none text-[14.5px] leading-[1.6] focus:outline-none transition-opacity duration-300",
                              genPhase !== "idle" && "opacity-0",
                            )}
                          />

                          {/* Exact Polarity Streaming Text Layer (sidepanel.html L352 + sidepanel.js L1031) */}
                          {genPhase === "streaming" && (
                            <div
                              aria-live="polite"
                              className="absolute inset-x-4 top-3 bottom-3 overflow-hidden text-[14.5px] leading-[1.6] font-normal pointer-events-none select-none z-10 t-fg"
                            >
                              {streamingWords.map((word, idx) => (
                                <span
                                  key={`${idx}-${word}`}
                                  className={cn(
                                    "polarity-token",
                                    idx % 2 === 0 ? "polarity-north" : "polarity-south",
                                  )}
                                >
                                  {idx === 0 ? word : ` ${word}`}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Exact Drafting Polarity Slots & Status Pill Overlay (sidepanel.html L358-393) */}
                          {genPhase === "preparing" && (
                            <div className="absolute inset-0 p-4 flex flex-col justify-between bg-[var(--inner-bg)] z-20">
                              <div className="space-y-2.5 pt-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="polarity-slot w-[56px]" />
                                  <span className="polarity-slot w-[78px]" />
                                  <span className="polarity-slot w-[44px]" />
                                  <span className="polarity-slot w-[64px]" />
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="polarity-slot w-[72px]" />
                                  <span className="polarity-slot w-[50px]" />
                                  <span className="polarity-slot w-[88px]" />
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="polarity-slot w-[42px]" />
                                  <span className="polarity-slot w-[68px]" />
                                </div>
                              </div>
                              <div className="mt-auto">
                                <div className="status-pill inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full dot-pulse"
                                    style={{ background: "var(--accent-strong)" }}
                                  />
                                  <span>{statusPillText}</span>
                                </div>
                              </div>
                            </div>
                          )}

                        </div>

                        {/* Draft Footer: Fresh 100% · Reply, History Controls, Refine Chips */}
                        <div className="px-3.5 pb-3 pt-2 hairline-t space-y-2 shrink-0">
                          <div className="flex items-center justify-between text-[10.5px] px-0.5">
                            <div className="flex items-center gap-1.5 t-faint truncate">
                              <span style={{ color: "var(--good)" }}>●</span>
                              <span>Fresh 100%</span>
                              <span>·</span>
                              <span>Reply</span>
                            </div>

                            {/* Revision History Controls */}
                            <div
                              className="flex items-center gap-1.5"
                              title="Draft revision history"
                            >
                              <button
                                type="button"
                                onClick={handleUndo}
                                disabled={historyIndex <= 0}
                                title="Undo to previous revision (⌘Z)"
                                aria-label="Undo revision"
                                className="tile w-6 h-6 rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <svg
                                  className="w-3.5 h-3.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M9 14 4 9l5-5" />
                                  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                                </svg>
                              </button>
                              <span
                                className="font-mono-num text-[10px] t-faint font-medium min-w-[26px] text-center select-none"
                                title="Current revision / Total revisions"
                              >
                                {historyIndex + 1}/{history.length}
                              </span>
                              <button
                                type="button"
                                onClick={handleRedo}
                                disabled={historyIndex >= history.length - 1}
                                title="Redo to next revision (⇧⌘Z)"
                                aria-label="Redo revision"
                                className="tile w-6 h-6 rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <svg
                                  className="w-3.5 h-3.5"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="m15 14 5-5-5-5" />
                                  <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" />
                                </svg>
                              </button>
                            </div>
                          </div>

                          {/* Refinement Chips Row (Horizontal Scroll) */}
                          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 -my-2 px-1">
                            {REFINE_CHIPS.map((chip) => (
                              <button
                                key={chip.id}
                                type="button"
                                onClick={() => handleRefine(chip.id, chip.label)}
                                className="refine-chip interactive-btn shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* 3. BOTTOM DOCK (exact structure from sidepanel.html L553-735) */}
                  <footer className="px-4 pt-2 pb-4 space-y-2.5 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setAdjustOpen((v) => !v)}
                        title="Live reply settings"
                        className="pill interactive-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] t-muted-strong cursor-pointer min-w-0"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: "var(--accent-strong)" }}
                        />
                        <span className="truncate">
                          {style} · {tone} · {displayLengthLabel}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAdjustOpen((v) => !v)}
                        className="btn-ghost interactive-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold cursor-pointer shrink-0"
                      >
                        <svg
                          className="w-3.5 h-3.5 t-muted"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                        </svg>
                        <span>Adjust</span>
                        <svg
                          className={cn(
                            "w-3 h-3 t-faint transition-transform duration-300",
                            adjustOpen && "rotate-180",
                          )}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                    </div>

                    {/* Main Actions: Insert, Copy, Regenerate */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={genPhase !== "idle"}
                        onClick={handleInsert}
                        className="btn-primary interactive-btn flex-1 h-11 px-4 rounded-[14px] font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                        <span>{insertLabel}</span>
                        <kbd className="sp-keycap">⌘↵</kbd>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopy}
                        title="Copy draft"
                        aria-label="Copy draft"
                        className="tile interactive-btn w-11 h-11 rounded-[14px] shrink-0 t-muted-strong cursor-pointer"
                      >
                        {copiedState ? (
                          <svg
                            className="w-[18px] h-[18px] text-emerald-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          <svg
                            className="w-[18px] h-[18px]"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="9" y="9" width="13" height="13" rx="2" />
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runGeneration(
                            buildReplyFromInputs({
                              scenario,
                              angle: angleInput,
                              style,
                              tone,
                              length,
                              approach,
                            }),
                            Boolean(angleInput.trim()),
                            true,
                          )
                        }
                        title="Regenerate draft"
                        aria-label="Regenerate draft"
                        className="tile interactive-btn w-11 h-11 rounded-[14px] shrink-0 t-muted-strong cursor-pointer"
                      >
                        <svg
                          className={cn(
                            "w-[18px] h-[18px]",
                            genPhase !== "idle" && "animate-spin",
                          )}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                    </div>

                    {/* Bottom Angle Input Bar (exact match to sidepanel.html L694-734) */}
                    <div className="angle-bar flex items-center gap-2 px-3.5 py-2">
                      <svg
                        className="w-3.5 h-3.5 t-accent shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                      <textarea
                        rows={1}
                        value={angleInput}
                        onChange={handleAngleChange}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmitAngle();
                          }
                        }}
                        placeholder="Add your angle or point (optional)..."
                        className="angle-input w-full text-[12px] leading-[1.45] resize-none overflow-hidden focus:outline-none placeholder:whitespace-nowrap placeholder:truncate max-h-[72px] self-center"
                      />
                      <button
                        type="button"
                        onClick={() => handleSubmitAngle()}
                        title="Apply angle (Enter)"
                        aria-label="Apply angle"
                        className="tile interactive-btn w-6 h-6 rounded-[7px] shrink-0 t-muted-strong cursor-pointer"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </footer>
                </div>
              ) : (
                /* ==================== VIEW 2: VOICE STUDIO ==================== */
                <div className="relative z-10 flex flex-col flex-1 min-h-0">
                  <header className="flex items-center justify-between px-4 pb-2.5 pt-4 shrink-0 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveView("drafting")}
                        className="pill interactive-btn flex items-center h-7 gap-1 px-2.5 rounded-[8px] text-[11px] font-medium t-muted-strong cursor-pointer shrink-0"
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M15 19l-7-7 7-7" />
                        </svg>
                        <span>Draft</span>
                      </button>
                      <div className="flex items-center gap-1.5 min-w-0 ml-1">
                        <span className="display text-[14px] font-bold truncate t-fg">
                          Voice Studio
                        </span>
                        <span className="badge-good px-2 py-0.5 text-[10px] font-medium shrink-0">
                          <span
                            className="w-1 h-1 rounded-full"
                            style={{ background: "var(--good)" }}
                          />
                          Active
                        </span>
                      </div>
                    </div>

                    <span className="pill px-2.5 py-1 rounded-[8px] font-mono-num text-[10.5px] t-muted">
                      @founder
                    </span>
                  </header>

                  <div className="flex-1 flex flex-col gap-3 px-4 pt-2 pb-3 overflow-y-auto no-scrollbar">
                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="craft-frame rounded-[13px]">
                        <div className="craft-inner rounded-[10px] px-1 py-1.5 text-center">
                          <div className="font-mono-num text-[14px] font-semibold t-fg">12</div>
                          <div className="text-[9px] uppercase tracking-[0.06em] t-faint">Posts</div>
                        </div>
                      </div>
                      <div className="craft-frame rounded-[13px]">
                        <div className="craft-inner rounded-[10px] px-1 py-1.5 text-center">
                          <div className="font-mono-num text-[14px] font-semibold t-fg">28</div>
                          <div className="text-[9px] uppercase tracking-[0.06em] t-faint">Replies</div>
                        </div>
                      </div>
                      <div className="craft-frame rounded-[13px]">
                        <div className="craft-inner rounded-[10px] px-1 py-1.5 text-center">
                          <div className="font-mono-num text-[14px] font-semibold t-good">98%</div>
                          <div className="text-[9px] uppercase tracking-[0.06em] t-faint">Match</div>
                        </div>
                      </div>
                    </div>

                    <div className="craft-frame frame-card">
                      <div className="craft-inner rounded-[15px] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-semibold t-fg">
                            Your voice rules
                          </span>
                          <span className="sp-tag">replies 2×</span>
                        </div>
                        <div className="space-y-1.5">
                          {VOICE_SAMPLES.map((line) => (
                            <div
                              key={line}
                              className="rounded-[10px] border border-[var(--border)] bg-[var(--soft-bg)] px-2.5 py-2 text-[11.5px] leading-snug t-muted-strong"
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <footer className="px-4 pt-1.5 pb-4 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="pill flex items-center h-8 gap-1.5 px-3 rounded-[10px] text-[10.5px] t-muted min-w-0 flex-1">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: "var(--good)" }}
                        />
                        <span className="truncate font-mono-num">12 posts · 28 replies</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView("drafting")}
                        className="tile interactive-btn h-8 px-3 rounded-[10px] text-[11px] font-medium t-muted cursor-pointer shrink-0 flex items-center gap-1"
                      >
                        <span>Draft</span>
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </footer>
                </div>
              )}

              {/* ==================== SLIDE-UP ADJUST SHEET ==================== */}
              <div
                onClick={() => setAdjustOpen(false)}
                className={cn(
                  "absolute inset-0 z-30 sp-sheet-backdrop transition-opacity duration-300",
                  adjustOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
                )}
              />

              <section
                role="dialog"
                aria-label="Adjust reply settings"
                className={cn(
                  "sp-sheet absolute inset-x-2.5 bottom-2.5 z-40 max-h-[86%] rounded-[22px] p-[3px] flex flex-col overflow-hidden",
                  adjustOpen ? "sheet-open" : "sheet-closed",
                )}
              >
                <div className="sp-sheet-inner flex min-h-0 flex-1 flex-col overflow-hidden rounded-[19px]">
                  <div className="px-4 pt-2 pb-2.5 hairline-b shrink-0 select-none">
                    <button
                      type="button"
                      onClick={() => setAdjustOpen(false)}
                      aria-label="Dismiss Adjust sheet"
                      className="w-full py-1.5 flex items-center justify-center group cursor-pointer"
                    >
                      <span
                        className="w-9 h-1 rounded-full group-hover:w-11 transition-all duration-200"
                        style={{ background: "var(--border-strong)" }}
                      />
                    </button>
                    <div className="flex items-center justify-between mt-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="display text-[15px] font-bold t-fg">Adjust</h3>
                        {isCustomParams && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ background: "var(--accent-strong)" }}
                            title="Custom settings active"
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            updateDialAndRegen({
                              style: "Plain",
                              length: "Short",
                              tone: "Casual",
                              approach: "auto",
                            });
                            showPanelToast("Reset to defaults");
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11.5px] font-medium t-muted-strong hover:bg-[var(--soft-bg)] cursor-pointer"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdjustOpen(false)}
                          aria-label="Close Adjust"
                          className="tile interactive-btn w-7 h-7 rounded-[8px] t-muted cursor-pointer"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-4">
                    {/* Style Segment */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11.5px] font-medium t-muted-strong">Style</label>
                        <span className="text-[10.5px] t-faint">
                          {style === "Plain"
                            ? "Natural & conversational"
                            : style === "Sharp"
                              ? "Crisp & punchy"
                              : "Specific & technical"}
                        </span>
                      </div>
                      <div className="seg grid-cols-3">
                        {(["Plain", "Sharp", "Expert"] as StyleKey[]).map((s) => (
                          <button
                            key={s}
                            type="button"
                            data-active={style === s}
                            onClick={() => updateDialAndRegen({ style: s })}
                            className="seg-btn interactive-btn py-1.5 text-[12px]"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Length Segment */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11.5px] font-medium t-muted-strong">Length</label>
                        <span className="font-mono-num text-[10.5px] t-faint">
                          {length === "Short"
                            ? "~70 chars"
                            : length === "Medium"
                              ? "~140 chars"
                              : "~220 chars"}
                        </span>
                      </div>
                      <div className="seg grid-cols-3">
                        {(
                          [
                            { id: "Short", label: "Short" },
                            { id: "Medium", label: "Medium" },
                            { id: "Full", label: "Long" },
                          ] as { id: LengthKey; label: string }[]
                        ).map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            data-active={length === l.id}
                            onClick={() => updateDialAndRegen({ length: l.id })}
                            className="seg-btn interactive-btn py-1.5 text-[12px]"
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Tone Segment */}
                    <div>
                      <label className="block text-[11.5px] font-medium t-muted-strong mb-1.5">
                        Tone
                      </label>
                      <div className="seg grid-cols-4">
                        {(["Casual", "Warm", "Witty", "Direct"] as ToneKey[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            data-active={tone === t}
                            onClick={() => updateDialAndRegen({ tone: t })}
                            className="seg-btn interactive-btn py-1.5 text-[12px]"
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Approach Choice Pills */}
                    <div>
                      <label className="block text-[11.5px] font-medium t-muted-strong mb-1.5">
                        Approach
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: "auto", label: "Match post" },
                            { id: "value_first", label: "Agree & add" },
                            { id: "contrarian", label: "Contrarian" },
                            { id: "question", label: "Ask question" },
                          ] as { id: ApproachKey; label: string }[]
                        ).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={approach === item.id}
                            onClick={() => updateDialAndRegen({ approach: item.id })}
                            className="sp-approach interactive-btn min-h-[38px] flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[12px] text-left cursor-pointer"
                          >
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
