"use client";

import * as React from "react";
import {
  Brain,
  Check,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/wensity/card";
import { EmptyState } from "@/components/wensity/empty-state";
import { Input } from "@/components/wensity/input";
import { Progress } from "@/components/wensity/progress";
import { Skeleton } from "@/components/wensity/skeleton";
import { SwitchCard, SwitchSettingsGroup } from "@/components/wensity/switch";
import { useToastManager } from "@/components/wensity/toast";

export interface MemoryPreferenceItem {
  id: string;
  preference: string;
  source: "manual" | "learned";
  updatedAt?: number;
  supportingCount?: number;
}

export interface MemorySuggestionItem {
  id: string;
  preference: string;
  operation: "propose" | "merge" | "conflict";
  targetPreferenceId?: string | null;
  targetPreference?: string | null;
  reasonSummary?: string;
  queuedAt?: number;
}

export interface FeedbackHistoryItem {
  outputId: string;
  feature: "generate" | "refine" | "enhance";
  memoryExposure: string | null;
  rating: "up" | "down";
  reasons: string[];
  comment: string;
  createdAt: number;
  updatedAt: number;
  noteStatus?: "queued" | "analyzed" | null;
}

interface ReplyMemoryTabProps {
  apiBase: string;
  getAuthToken: () => Promise<string | null>;
  onSuggestionCountChange?: (count: number) => void;
  onSummaryChange?: (summary: {
    enabled: boolean;
    learnFromNotes: boolean;
    rulesCount: number;
    limit: number;
    pendingNotes: number;
  }) => void;
}

const REASON_LABELS: Record<string, string> = {
  too_ai: "Sounds AI-generated",
  generic: "Too generic",
  too_long: "Too long",
  too_short: "Too short",
  too_formal: "Too formal",
  too_casual: "Too casual",
  missed_context: "Missed context",
  not_my_style: "Not my style",
  repetitive: "Too repetitive",
  too_many_emojis: "Too many emojis",
  ignored_instructions: "Missed instructions",
  other: "Other",
};

function formatTimestamp(epochSeconds?: number): string {
  if (!epochSeconds) return "";
  try {
    return new Date(epochSeconds * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "neutral" | "accent" | "good";
}) {
  return (
    <div className="group/stat relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 transition-colors duration-150 hover:border-[var(--border-strong)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--hairline-soft),transparent)]"
      />
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={
            tone === "accent"
              ? "text-[22px] font-semibold leading-none tracking-[-0.025em] text-[var(--accent)] tabular-nums"
              : tone === "good"
                ? "text-[22px] font-semibold leading-none tracking-[-0.025em] text-[var(--good)] tabular-nums"
                : "text-[22px] font-semibold leading-none tracking-[-0.025em] text-[var(--fg)] tabular-nums"
          }
        >
          {value}
        </span>
      </div>
      <div className="pt-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--muted-foreground)]">
        {label}
      </div>
      {hint ? (
        <div className="pt-0.5 text-[11.5px] text-[var(--muted-foreground)]">{hint}</div>
      ) : null}
    </div>
  );
}

export function ReplyMemoryTab({
  apiBase,
  getAuthToken,
  onSuggestionCountChange,
  onSummaryChange,
}: ReplyMemoryTabProps) {
  const toast = useToastManager();

  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [error, setError] = React.useState("");

  const [enabled, setEnabled] = React.useState(false);
  const [learnFromNotes, setLearnFromNotes] = React.useState(false);
  const [limit, setLimit] = React.useState(40);
  const [pendingNoteCount, setPendingNoteCount] = React.useState(0);
  const [preferences, setPreferences] = React.useState<MemoryPreferenceItem[]>([]);
  const [suggestions, setSuggestions] = React.useState<MemorySuggestionItem[]>([]);
  const [feedbackItems, setFeedbackItems] = React.useState<FeedbackHistoryItem[]>([]);

  const [newPreference, setNewPreference] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "learned" | "manual">("all");
  const [ruleSearch, setRuleSearch] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftEdits, setDraftEdits] = React.useState<Record<string, string>>({});
  const [feedbackFilter, setFeedbackFilter] = React.useState<"all" | "notes" | "up" | "down">("all");
  const [analysisBanner, setAnalysisBanner] = React.useState<string>("");

  const getAuthTokenRef = React.useRef(getAuthToken);
  const onSuggestionCountChangeRef = React.useRef(onSuggestionCountChange);
  const onSummaryChangeRef = React.useRef(onSummaryChange);
  React.useEffect(() => {
    getAuthTokenRef.current = getAuthToken;
    onSuggestionCountChangeRef.current = onSuggestionCountChange;
    onSummaryChangeRef.current = onSummaryChange;
  }, [getAuthToken, onSuggestionCountChange, onSummaryChange]);

  const authedFetch = React.useCallback(
    async (path: string, init: RequestInit = {}) => {
      const token = await getAuthTokenRef.current();
      if (!token) throw new Error("Sign in required to manage Reply Memory.");
      const res = await fetch(`${apiBase}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(init.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Request failed.");
      }
      return data;
    },
    [apiBase],
  );

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [memoryData, feedbackData] = await Promise.all([
        authedFetch("/api/reply-memory/dashboard"),
        authedFetch("/api/reply-feedback"),
      ]);
      const nextEnabled = Boolean(memoryData.enabled);
      const nextLearn = Boolean(memoryData.learnFromNotes);
      const nextLimit = memoryData.limit ?? 40;
      const nextPending = memoryData.pendingNoteCount ?? 0;
      const prefs: MemoryPreferenceItem[] = memoryData.preferences || [];
      const suggs: MemorySuggestionItem[] = memoryData.suggestions || [];

      setEnabled(nextEnabled);
      setLearnFromNotes(nextLearn);
      setLimit(nextLimit);
      setPendingNoteCount(nextPending);
      setPreferences(prefs);
      setSuggestions(suggs);
      onSuggestionCountChangeRef.current?.(suggs.length);
      onSummaryChangeRef.current?.({
        enabled: nextEnabled,
        learnFromNotes: nextLearn,
        rulesCount: prefs.length,
        limit: nextLimit,
        pendingNotes: nextPending,
      });
      setDraftEdits(
        Object.fromEntries(prefs.map((item) => [item.id, item.preference])),
      );
      setFeedbackItems(feedbackData.items || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load Reply Memory.",
      );
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleToggleSettings = async (patch: {
    enabled?: boolean;
    learnFromNotes?: boolean;
  }) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await authedFetch("/api/reply-memory", {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      setEnabled(Boolean(res.enabled));
      setLearnFromNotes(Boolean(res.learnFromNotes));
      toast.add({
        title: "Reply Memory updated",
        description: "Your personalization settings are saved.",
        data: { variant: "success" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyzeNow = async () => {
    if (analyzing || busy) return;
    setAnalyzing(true);
    try {
      const summary = await authedFetch("/api/reply-memory/analyze", {
        method: "POST",
      });
      if (summary.skippedReason === "no_pending_notes" || summary.skippedReason === "no_eligible_notes") {
        setAnalysisBanner("No queued feedback notes to analyze right now. Submit a feedback note in X while 'Learn from feedback notes' is On.");
        toast.add({
          title: "No new notes to analyze",
          description: "Submit feedback with notes in the extension or composer first.",
          data: { variant: "info" },
        });
      } else if (summary.skippedReason === "cooldown_active") {
        setAnalysisBanner("Analysis ran recently — wait a moment before running again.");
        toast.add({
          title: "Recently analyzed",
          description: "Wait a moment before running another analysis.",
          data: { variant: "info" },
        });
      } else if (summary.skippedReason === "provider_unavailable") {
        setAnalysisBanner("AI classifier is unavailable because no provider key is configured.");
        toast.add({
          title: "AI classifier unavailable",
          description: "No AI provider key is configured for adaptive analysis.",
          data: { variant: "warning" },
        });
      } else {
        const totalOut = summary.learnedCount + summary.mergedCount + summary.suggestionCount;
        setAnalysisBanner(
          totalOut > 0
            ? `Analyzed ${summary.processedNotes} note(s): ${summary.learnedCount} learned, ${summary.mergedCount} merged, ${summary.suggestionCount} staged for review.`
            : `Analyzed ${summary.processedNotes} note(s) — no new rule saved yet. OneReply auto-saves when 2+ notes agree, or stages explicit "always / never" rules for review.`,
        );
        toast.add({
          title: "Notes analyzed",
          description: `Processed ${summary.processedNotes} note(s): ${summary.learnedCount} learned, ${summary.mergedCount} merged, ${summary.suggestionCount} to review.`,
          data: { variant: "success" },
        });
      }
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Analysis failed",
        description: err instanceof Error ? err.message : "Try again later.",
        data: { variant: "error" },
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddPreference = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newPreference.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      await authedFetch("/api/reply-memory/preferences", {
        method: "POST",
        body: JSON.stringify({ preference: trimmed }),
      });
      setNewPreference("");
      toast.add({
        title: "Preference saved",
        description: "Added to your Reply Memory.",
        data: { variant: "success" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Could not add preference",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePreference = async (id: string) => {
    const trimmed = (draftEdits[id] || "").trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      await authedFetch(`/api/reply-memory/preferences/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ preference: trimmed }),
      });
      setEditingId(null);
      toast.add({
        title: "Preference updated",
        data: { variant: "success" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelEdit = (entry: MemoryPreferenceItem) => {
    setDraftEdits((prev) => ({ ...prev, [entry.id]: entry.preference }));
    setEditingId(null);
  };

  const handleDeletePreference = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await authedFetch(`/api/reply-memory/preferences/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (editingId === id) setEditingId(null);
      toast.add({
        title: "Preference removed",
        data: { variant: "info" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Remove failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleClearAll = async () => {
    if (busy || !window.confirm("Clear all saved and learned Reply Memory preferences?")) {
      return;
    }
    setBusy(true);
    try {
      await authedFetch("/api/reply-memory", { method: "DELETE" });
      setEditingId(null);
      toast.add({
        title: "Reply Memory cleared",
        data: { variant: "info" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Clear failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptSuggestion = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await authedFetch(`/api/reply-memory/suggestions/${encodeURIComponent(id)}`, {
        method: "POST",
      });
      toast.add({
        title: "Preference saved",
        description: "Confirmed into your active Reply Memory.",
        data: { variant: "success" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Could not apply suggestion",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDismissSuggestion = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await authedFetch(`/api/reply-memory/suggestions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Dismiss failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFeedback = async (outputId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await authedFetch(`/api/reply-feedback/${encodeURIComponent(outputId)}`, {
        method: "DELETE",
      });
      toast.add({
        title: "Feedback deleted",
        description: "Any preference learned solely from this note was also retracted.",
        data: { variant: "info" },
      });
      await loadAll();
    } catch (err) {
      toast.add({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Try again.",
        data: { variant: "error" },
      });
    } finally {
      setBusy(false);
    }
  };

  const visiblePreferences = React.useMemo(() => {
    const q = ruleSearch.trim().toLowerCase();
    return preferences.filter((item) => {
      if (filter !== "all" && item.source !== filter) return false;
      if (q && !item.preference.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [filter, preferences, ruleSearch]);

  const visibleFeedback = React.useMemo(() => {
    return feedbackItems.filter((item) => {
      if (feedbackFilter === "notes") return Boolean(item.comment?.trim());
      if (feedbackFilter === "up") return item.rating === "up";
      if (feedbackFilter === "down") return item.rating === "down";
      return true;
    });
  }, [feedbackItems, feedbackFilter]);

  const learnedCount = React.useMemo(
    () => preferences.filter((item) => item.source === "learned").length,
    [preferences],
  );
  const manualCount = preferences.length - learnedCount;
  const capacityPct = Math.min(100, limit > 0 ? Math.round((preferences.length / limit) * 100) : 0);

  if (loading) {
    return (
      <div className="space-y-5 pt-2">
        <Skeleton className="h-52 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-2">
      {error ? (
        <Alert
          variant="error"
          title="Reply Memory unavailable"
          description={error}
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => void loadAll()}>
              Retry
            </Button>
          }
        />
      ) : null}

      {/* 1. Settings & Adaptive Orchestration Card */}
      <div className="craft-frame frame-master">
        <Card className="craft-inner border-0 bg-transparent shadow-none">
          <CardHeader className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
                  />
                  <Brain className="size-[22px]" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-[19px]">Reply Memory</CardTitle>
                    <Badge variant={enabled ? "success" : "neutral"} size="sm" dot>
                      {enabled ? "Active" : "Paused"}
                    </Badge>
                    {pendingNoteCount > 0 && (
                      <Badge variant="info" size="sm" className="tabular-nums">
                        {pendingNoteCount} note{pendingNoteCount === 1 ? "" : "s"} queued
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="max-w-2xl pt-1 text-[13.5px] text-[var(--muted-foreground)]">
                    OneReply distills your ratings and notes into concise writing rules. It never sends raw post history on every reply.
                  </CardDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy || analyzing || !enabled || !learnFromNotes}
                  onClick={handleAnalyzeNow}
                  leftIcon={
                    analyzing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )
                  }
                >
                  {analyzing ? "Analyzing…" : "Analyze notes now"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => void loadAll()}
                  leftIcon={<RefreshCw className="size-3.5" />}
                >
                  Refresh
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile
                label="Active rules"
                value={preferences.length}
                hint={`${limit - preferences.length} slots open`}
                tone="accent"
              />
              <StatTile
                label="Auto-learned"
                value={learnedCount}
                hint="From feedback notes"
              />
              <StatTile
                label="Added by you"
                value={manualCount}
                hint="Direct instructions"
              />
              <StatTile
                label="Notes queued"
                value={pendingNoteCount}
                hint={pendingNoteCount > 0 ? "Ready to analyze" : "Up to date"}
                tone={pendingNoteCount > 0 ? "good" : "neutral"}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px] text-[var(--muted-foreground)] tabular-nums">
                <span>Memory rule capacity</span>
                <span>
                  {preferences.length} / {limit} rules ({capacityPct}%)
                </span>
              </div>
              <Progress
                value={capacityPct}
                size="sm"
                tone={capacityPct >= 90 ? "warning" : "brand"}
                label="Memory rule capacity"
              />
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            <SwitchSettingsGroup
              title="Adaptive Learning Controls"
              description="Control whether saved rules guide drafts and whether AI extracts new rules from your feedback notes."
            >
              <SwitchCard
                checked={enabled}
                disabled={busy}
                onCheckedChange={(next) => void handleToggleSettings({ enabled: next })}
                leading={<Sparkles />}
                label="Personalize replies"
                description="Apply saved rules automatically across Generate, Refine, and Enhance."
                trailingOn="On"
                trailingOff="Off"
              />
              <SwitchCard
                checked={learnFromNotes}
                disabled={busy}
                onCheckedChange={(next) => void handleToggleSettings({ learnFromNotes: next })}
                leading={<MessageSquareText />}
                label="Learn from feedback notes"
                description="Let OneReply analyze your thumbs-up/down notes to propose or merge writing rules. Requires personalization on."
                trailingOn="On"
                trailingOff="Off"
              />
            </SwitchSettingsGroup>
          </CardContent>
        </Card>
      </div>

      {analysisBanner ? (
        <Alert
          variant="info"
          title="Last note analysis"
          description={analysisBanner}
        />
      ) : null}

      {/* 2. Needs Review (Explicit Suggestions, Merges, Conflicts) */}
      {suggestions.length > 0 && (
        <div className="craft-frame frame-card">
          <Card className="craft-inner border-0 bg-transparent shadow-none">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CardTitle className="text-[17px]">Pending review</CardTitle>
                  <Badge variant="brand" size="sm" className="tabular-nums">
                    {suggestions.length}
                  </Badge>
                </div>
              </div>
              <CardDescription className="text-[13.5px] text-[var(--muted-foreground)]">
                Approve explicit instructions, rule refinements, or conflicting updates before they take effect.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {suggestions.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.operation === "conflict"
                            ? "warning"
                            : item.operation === "merge"
                              ? "info"
                              : "brand"
                        }
                        size="sm"
                      >
                        {item.operation === "conflict"
                          ? "Conflict"
                          : item.operation === "merge"
                            ? "Merge update"
                            : "Suggested rule"}
                      </Badge>
                      {item.reasonSummary ? (
                        <span className="text-[12px] text-[var(--muted-foreground)]">
                          {item.reasonSummary}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[14px] font-medium text-[var(--fg)] break-words">
                      {item.preference}
                    </p>
                    {item.targetPreference ? (
                      <p className="rounded-lg border border-[var(--border)] bg-[var(--pill-bg)] px-2.5 py-1 text-[12px] text-[var(--muted-foreground)]">
                        Replaces saved rule: <span className="italic text-[var(--fg-soft)]">“{item.targetPreference}”</span>
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleAcceptSuggestion(item.id)}
                      leftIcon={<Check className="size-3.5" />}
                    >
                      {item.operation === "propose" ? "Save rule" : "Replace"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleDismissSuggestion(item.id)}
                      leftIcon={<X className="size-3.5" />}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 3. Active Preferences List */}
      <div className="craft-frame frame-master">
        <Card className="craft-inner border-0 bg-transparent shadow-none">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <CardTitle className="text-[18px]">Saved &amp; Learned Rules</CardTitle>
                  <Badge variant="neutral" size="sm" className="tabular-nums">
                    {preferences.length} / {limit}
                  </Badge>
                </div>
                <CardDescription className="pt-1 text-[13.5px] text-[var(--muted-foreground)]">
                  Manual rules work alongside rules learned automatically from your ratings and notes.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Filter preferences"
                  className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--seg-bg)] p-1"
                >
                  {(["all", "learned", "manual"] as const).map((tab) => (
                    <Button
                      key={tab}
                      type="button"
                      size="sm"
                      variant={filter === tab ? "default" : "ghost"}
                      aria-pressed={filter === tab}
                      onClick={() => setFilter(tab)}
                    >
                      {tab === "all"
                        ? `All (${preferences.length})`
                        : tab === "learned"
                          ? `Learned (${learnedCount})`
                          : `Mine (${manualCount})`}
                    </Button>
                  ))}
                </div>
                {preferences.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={handleClearAll}
                  >
                    Clear all
                  </Button>
                )}
              </div>
            </div>

            {/* Add new rule + Search existing rules */}
            <div className="flex flex-col gap-2.5">
              {preferences.length < limit && (
                <form onSubmit={handleAddPreference} className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Input
                      value={newPreference}
                      onChange={(e) => setNewPreference(e.target.value)}
                      maxLength={160}
                      placeholder="Add a rule, e.g. Start directly with an opinion instead of agreeing"
                      aria-label="New reply memory preference"
                      fullWidth
                      className="pr-14"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[var(--muted-foreground)] tabular-nums">
                      {newPreference.length}/160
                    </span>
                  </div>
                  <Button
                    type="submit"
                    size="md"
                    disabled={busy || !newPreference.trim()}
                    leftIcon={<Plus className="size-4" />}
                  >
                    Add rule
                  </Button>
                </form>
              )}

              {preferences.length > 3 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <Input
                    inputSize="sm"
                    value={ruleSearch}
                    onChange={(e) => setRuleSearch(e.target.value)}
                    placeholder="Filter saved rules..."
                    aria-label="Filter saved rules"
                    fullWidth
                    className="pl-8"
                  />
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent>
            {visiblePreferences.length === 0 ? (
              <EmptyState
                icon={<Brain className="size-8 text-[var(--muted-foreground)]" />}
                title={
                  preferences.length === 0
                    ? "No Reply Memory preferences yet"
                    : "No preferences match this filter"
                }
                description={
                  preferences.length === 0
                    ? "Add a writing rule above, or turn on Reply Memory and rate replies in Chrome to let OneReply learn automatically."
                    : "Switch filters or clear your search query to see your other saved rules."
                }
              />
            ) : (
              <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                {visiblePreferences.map((entry) => {
                  const isEditing = editingId === entry.id;
                  const currentValue = draftEdits[entry.id] ?? entry.preference;
                  const dirty = currentValue.trim() !== entry.preference;
                  return (
                    <div
                      key={entry.id}
                      className="group/rule px-4 py-3 transition-colors hover:bg-[var(--pill-bg)]"
                    >
                      {isEditing ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <Input
                            inputSize="sm"
                            autoFocus
                            value={currentValue}
                            maxLength={160}
                            onChange={(e) =>
                              setDraftEdits((prev) => ({
                                ...prev,
                                [entry.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && dirty && currentValue.trim()) {
                                e.preventDefault();
                                void handleUpdatePreference(entry.id);
                              } else if (e.key === "Escape") {
                                handleCancelEdit(entry);
                              }
                            }}
                            aria-label="Edit saved preference"
                            fullWidth
                          />
                          <div className="flex shrink-0 items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="default"
                              disabled={busy || !dirty || !currentValue.trim()}
                              onClick={() => void handleUpdatePreference(entry.id)}
                              leftIcon={<Check className="size-3.5" />}
                            >
                              Save
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => handleCancelEdit(entry)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-[13.5px] font-medium leading-relaxed text-[var(--fg)] break-words">
                              {entry.preference}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant={entry.source === "learned" ? "brand" : "neutral"}
                                size="sm"
                                dot
                              >
                                {entry.source === "learned" ? "Learned" : "Added by you"}
                              </Badge>
                              {entry.source === "learned" && (entry.supportingCount ?? 0) > 0 && (
                                <span className="text-[11.5px] text-[var(--muted-foreground)] tabular-nums">
                                  {entry.supportingCount} signal{entry.supportingCount === 1 ? "" : "s"}
                                </span>
                              )}
                              {entry.updatedAt ? (
                                <span className="text-[11.5px] text-[var(--muted-foreground)]">
                                  Updated {formatTimestamp(entry.updatedAt)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 opacity-85 transition-opacity group-hover/rule:opacity-100">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => {
                                setDraftEdits((prev) => ({ ...prev, [entry.id]: entry.preference }));
                                setEditingId(entry.id);
                              }}
                              aria-label={`Edit preference: ${entry.preference}`}
                              title="Edit rule"
                              leftIcon={<Pencil className="size-3.5" />}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => void handleDeletePreference(entry.id)}
                              aria-label={`Remove preference: ${entry.preference}`}
                              title="Remove rule"
                              leftIcon={<Trash2 className="size-3.5" />}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4. Recent Feedback Signals */}
      <div className="craft-frame frame-card">
        <Card className="craft-inner border-0 bg-transparent shadow-none">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-[17px]">Recent feedback signals</CardTitle>
                  <Badge variant="neutral" size="sm" className="tabular-nums">
                    {feedbackItems.length}
                  </Badge>
                </div>
                <CardDescription className="pt-1 text-[13.5px] text-[var(--muted-foreground)]">
                  Your ratings and notes across Generate, Refine, and Enhance. Deleting an entry automatically retracts rules learned solely from it.
                </CardDescription>
              </div>
              {feedbackItems.length > 0 && (
                <div
                  role="group"
                  aria-label="Filter feedback"
                  className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--seg-bg)] p-1"
                >
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "notes", label: "With notes" },
                      { id: "up", label: "Helpful" },
                      { id: "down", label: "Needs work" },
                    ] as const
                  ).map((tab) => (
                    <Button
                      key={tab.id}
                      type="button"
                      size="sm"
                      variant={feedbackFilter === tab.id ? "default" : "ghost"}
                      aria-pressed={feedbackFilter === tab.id}
                      onClick={() => setFeedbackFilter(tab.id)}
                    >
                      {tab.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {visibleFeedback.length === 0 ? (
              <EmptyState
                icon={<ThumbsUp className="size-7 text-[var(--muted-foreground)]" />}
                title={
                  feedbackItems.length === 0
                    ? "No reply ratings recorded yet"
                    : "No feedback matches this filter"
                }
                description={
                  feedbackItems.length === 0
                    ? "Use the thumbs up or thumbs down controls on generated replies or Enhance previews in Chrome."
                    : "Switch feedback filters above to view all recorded ratings."
                }
              />
            ) : (
              <div className="space-y-2.5">
                {visibleFeedback.map((item) => (
                  <div
                    key={item.outputId}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-colors hover:border-[var(--border-strong)]"
                  >
                    <span
                      className={
                        item.rating === "up"
                          ? "grid size-8 shrink-0 place-items-center rounded-lg border border-[color-mix(in_srgb,var(--primitive-success)_24%,transparent)] bg-[color-mix(in_srgb,var(--primitive-success)_12%,transparent)] text-[var(--primitive-success)]"
                          : "grid size-8 shrink-0 place-items-center rounded-lg border border-[color-mix(in_srgb,var(--primitive-destructive)_24%,transparent)] bg-[color-mix(in_srgb,var(--primitive-destructive)_12%,transparent)] text-[var(--primitive-destructive)]"
                      }
                    >
                      {item.rating === "up" ? (
                        <ThumbsUp className="size-4" />
                      ) : (
                        <ThumbsDown className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={item.rating === "up" ? "success" : "danger"}
                          size="sm"
                        >
                          {item.rating === "up" ? "Helpful" : "Needs work"}
                        </Badge>
                        <Badge variant="neutral" size="sm" className="capitalize">
                          {item.feature}
                        </Badge>
                        {item.memoryExposure === "applied" && (
                          <Badge variant="info" size="sm">
                            Memory applied
                          </Badge>
                        )}
                        {item.noteStatus === "queued" && (
                          <Badge variant="warning" size="sm">
                            Queued for AI
                          </Badge>
                        )}
                        {item.noteStatus === "analyzed" && (
                          <Badge variant="neutral" size="sm">
                            Analyzed
                          </Badge>
                        )}
                        <span className="text-[11.5px] text-[var(--muted-foreground)]">
                          {formatTimestamp(item.updatedAt)}
                        </span>
                      </div>

                      {item.reasons.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.reasons.map((code) => (
                            <span
                              key={code}
                              className="rounded-md border border-[var(--border)] bg-[var(--pill-bg)] px-2 py-0.5 text-[11.5px] text-[var(--muted-strong)]"
                            >
                              {REASON_LABELS[code] || code}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.comment ? (
                        <p className="text-[13.5px] text-[var(--fg)] break-words">
                          “{item.comment}”
                        </p>
                      ) : (
                        <p className="text-[12px] italic text-[var(--muted-foreground)]">
                          No note attached
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void handleDeleteFeedback(item.outputId)}
                      aria-label="Delete feedback"
                      title="Delete feedback"
                      className="shrink-0"
                      leftIcon={<Trash2 className="size-3.5" />}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
