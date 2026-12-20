"use client";

import * as React from "react";
import Link from "next/link";
import {
  useUser,
  useAuth,
  useClerk,
  UserButton,
  SignInButton,
  SignedIn,
  SignedOut,
} from "@clerk/nextjs";
import {
  Sliders,
  Sparkles,
  Save,
  RefreshCw,
  Chrome,
  LayoutDashboard,
  CreditCard,
  ArrowLeft,
  CheckCircle2,
  Brain,
  Mic,
  MessageSquare,
  Smile,
  TrendingUp,
  Megaphone,
  Zap,
  ArrowRight,
  FileCode2,
} from "lucide-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { ReplyMemoryTab } from "@/components/dashboard/ReplyMemoryTab";
import { BetaWaitlistDialog } from "@/components/AnnouncementBar";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/wensity/card";
import { CopyButton } from "@/components/wensity/copy-button";
import { Progress } from "@/components/wensity/progress";
import { RadioGroup, RadioOption } from "@/components/wensity/radio-group";
import { Skeleton } from "@/components/wensity/skeleton";
import { Switch, SwitchCard, SwitchSettingsGroup } from "@/components/wensity/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/wensity/tabs";
import { Textarea } from "@/components/wensity/text-area";
import { useToastManager } from "@/components/wensity/toast";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8787";

type DashboardTab = "overview" | "voice" | "memory" | "dials" | "billing";

export default function DashboardPage() {
  const { user } = useUser();
  const { getToken, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const toast = useToastManager();

  const [activeTab, setActiveTab] = React.useState<DashboardTab>("overview");
  const [pendingSuggestionsCount, setPendingSuggestionsCount] = React.useState<number>(0);
  const [memorySummary, setMemorySummary] = React.useState<{
    enabled: boolean;
    learnFromNotes: boolean;
    rulesCount: number;
    limit: number;
    pendingNotes: number;
  } | null>(null);

  // Dials & Preferences state
  const [tone, setTone] = React.useState("Friendly");
  const [style, setStyle] = React.useState("Plain");
  const [length, setLength] = React.useState("Short");
  const [approach, setApproach] = React.useState<
    "auto" | "value_first" | "contrarian" | "question"
  >("auto");
  const [allowEmoji, setAllowEmoji] = React.useState(true);
  const [algoMode, setAlgoMode] = React.useState(false);
  const [humanTone, setHumanTone] = React.useState(false);
  const [useMyVoice, setUseMyVoice] = React.useState(true);
  const [contextAware, setContextAware] = React.useState(true);
  const [softPitch, setSoftPitch] = React.useState(false);
  const [autoStart, setAutoStart] = React.useState(false);
  const [savedDialsKey, setSavedDialsKey] = React.useState<string | null>(null);

  // Voice Studio state
  const [profileMarkdown, setProfileMarkdown] = React.useState("");
  const voiceDirtyRef = React.useRef(false);
  const [isVoiceDirty, setIsVoiceDirty] = React.useState(false);
  const [customGuidance, setCustomGuidance] = React.useState("");
  const [isSavingVoice, setIsSavingVoice] = React.useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = React.useState(false);

  // Usage info from backend
  const [usageCount, setUsageCount] = React.useState<number>(0);
  const [dailyLimit, setDailyLimit] = React.useState<number>(20);
  const [userPlan, setUserPlan] = React.useState<string>("free");
  const [publicPlanName, setPublicPlanName] = React.useState<string>("Free");
  const [accessSource, setAccessSource] = React.useState<string>("legacy_plan");
  const [activeGrantExpiresAt, setActiveGrantExpiresAt] = React.useState<number | null>(null);
  const [refineSummary, setRefineSummary] = React.useState<{ used: number; limit: number } | null>(null);
  const [voiceSummary, setVoiceSummary] = React.useState<{ used: number; limit: number } | null>(null);
  const [isLoadingUsage, setIsLoadingUsage] = React.useState<boolean>(true);
  const [apiWarning, setApiWarning] = React.useState<string>("");
  const [billing, setBilling] = React.useState<any>(null);
  const [billingLoading, setBillingLoading] = React.useState(false);
  const [billingBusy, setBillingBusy] = React.useState<"checkout" | "portal" | null>(null);
  const [billingError, setBillingError] = React.useState("");
  const [waitlistOpen, setWaitlistOpen] = React.useState(false);
  const [checkoutReconciliationPending, setCheckoutReconciliationPending] = React.useState(false);
  const checkoutIdempotencyKey = React.useRef<string | null>(null);

  // Extension sync state
  const [sessionToken, setSessionToken] = React.useState<string>("");
  const sessionTokenRef = React.useRef<string>("");
  const hasShownPairedToastRef = React.useRef<boolean>(false);
  const [isExtensionDetected, setIsExtensionDetected] =
    React.useState<boolean>(false);
  const [isExtensionSynced, setIsExtensionSynced] =
    React.useState<boolean>(false);

  React.useEffect(() => {
    sessionTokenRef.current = sessionToken;
  }, [sessionToken]);

  const postAuthSync = React.useCallback(
    (token: string) => {
      window.postMessage(
        {
          type: "ONEREPLY_AUTH_SYNC",
          token,
          apiBase: API_BASE,
          userEmail: user?.primaryEmailAddress?.emailAddress || "",
          userName: user?.fullName || user?.firstName || "",
          userImageUrl: user?.imageUrl || "",
        },
        "*",
      );
    },
    [user],
  );

  // Web-to-Extension postMessage listener & auto-sync
  React.useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (event.data?.type === "ONEREPLY_VOICE_SAVED" && !voiceDirtyRef.current) {
        void (async () => {
          const token = await getToken().catch(() => null);
          if (!token) return;
          const response = await fetch(`${API_BASE}/api/voice`, { headers: { Authorization: `Bearer ${token}` } });
          if (!response.ok || voiceDirtyRef.current) return;
          const voice = await response.json();
          if (!voiceDirtyRef.current) {
            setProfileMarkdown(voice.profileMarkdown || "");
            setCustomGuidance(voice.customGuidance || "");
          }
        })().catch(() => {});
      }
      if (event.data?.type === "ONEREPLY_PREFERENCES_SAVED" && event.data.preferences) {
        const prefs = event.data.preferences;
        setTone(prefs.tone);
        setStyle(prefs.style);
        setLength(prefs.length);
        setApproach(prefs.tactic);
        setAllowEmoji(prefs.allowEmoji);
        setUseMyVoice(prefs.useMyVoice);
        setAlgoMode(prefs.algoMode);
        setHumanTone(prefs.humanTone);
        setContextAware(prefs.contextAware);
        setSoftPitch(prefs.pitch === "soft");
        setAutoStart(prefs.autoStart === true);
        setSavedDialsKey(
          JSON.stringify({
            tone: prefs.tone,
            style: prefs.style,
            length: prefs.length,
            approach: prefs.tactic,
            allowEmoji: prefs.allowEmoji,
            useMyVoice: prefs.useMyVoice,
            algoMode: prefs.algoMode,
            humanTone: prefs.humanTone,
            contextAware: prefs.contextAware,
            softPitch: prefs.pitch === "soft",
            autoStart: prefs.autoStart === true,
          }),
        );
      }
      if (event.data?.type === "ONEREPLY_EXTENSION_READY") {
        setIsExtensionDetected(true);
        if (sessionTokenRef.current && !hasShownPairedToastRef.current) {
          postAuthSync(sessionTokenRef.current);
        }
      }
      if (event.data?.type === "TRIGGER_ONEREPLY_SYNC") {
        setIsExtensionDetected(true);
        hasShownPairedToastRef.current = false;
        if (sessionTokenRef.current) {
          postAuthSync(sessionTokenRef.current);
        }
      }
      if (event.data?.type === "ONEREPLY_AUTH_SYNC_ACK" && !event.data?.success) {
        setIsExtensionSynced(false);
        toast.add({ title: "Extension sync failed", description: event.data?.error || "Could not verify the extension session.", data: { variant: "warning" } });
      }
      if (
        event.data?.type === "ONEREPLY_AUTH_SYNC_ACK" &&
        event.data?.success
      ) {
        setIsExtensionSynced(true);
        if (!hasShownPairedToastRef.current) {
          hasShownPairedToastRef.current = true;
          toast.add({
            title: "Extension paired",
            description: "Your Chrome Side Panel is synchronized.",
            data: { variant: "success" },
          });
        }
      }
    }

    window.addEventListener("message", handleMessage);
    window.postMessage({ type: "CHECK_ONEREPLY_EXTENSION" }, "*");

    return () => window.removeEventListener("message", handleMessage);
  }, [postAuthSync, toast, getToken]);

  // Load initial account, usage, preferences & voice profile
  React.useEffect(() => {
    async function fetchInitialData() {
      setIsLoadingUsage(true);
      setApiWarning("");
      try {
        const token = await getToken().catch(() => null);
        let effectiveToken = token || "";

        if (token) {
          try {
            const extRes = await fetch(`${API_BASE}/api/auth/extension-token`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            });
            if (extRes.ok) {
              const extData = await extRes.json();
              if (extData.token) {
                effectiveToken = extData.token;
              }
            }
          } catch {
            // Extension token route optional in local dev
          }

          setSessionToken(effectiveToken);
          postAuthSync(effectiveToken);
        }

        const authHeaders: Record<string, string> = {
          "Content-Type": "application/json",
          ...(effectiveToken
            ? { Authorization: `Bearer ${effectiveToken}` }
            : {}),
        };

        const [usageRes, prefsRes, voiceRes] = await Promise.all([
          fetch(`${API_BASE}/api/usage`, { headers: authHeaders }),
          fetch(`${API_BASE}/api/preferences`, { headers: authHeaders }),
          fetch(`${API_BASE}/api/voice`, { headers: authHeaders }),
        ]);

        if (usageRes.ok) {
          const usageData = await usageRes.json();
          setUsageCount(usageData.generationCount || 0);
          setDailyLimit(usageData.limit ?? 20);
          setUserPlan(usageData.plan || "free");
          setPublicPlanName(usageData.publicPlanName || (usageData.plan === "pro" ? "Creator" : "Free"));
          setAccessSource(usageData.accessSource || "legacy_plan");
          setActiveGrantExpiresAt(usageData.activeGrant?.expiresAt ?? null);
          if (usageData.limits?.refine) {
            setRefineSummary({
              used: usageData.limits.refine.used ?? 0,
              limit: usageData.limits.refine.effectiveLimit ?? 100,
            });
          }
          if (usageData.limits?.voice_analysis) {
            setVoiceSummary({
              used: usageData.limits.voice_analysis.used ?? 0,
              limit: usageData.limits.voice_analysis.effectiveLimit ?? 5,
            });
          }
        }

        if (prefsRes.ok) {
          const prefs = await prefsRes.json();
          const nextTone = prefs.tone || "Friendly";
          const nextStyle = prefs.style || "Plain";
          const nextLength = prefs.length || "Short";
          const nextApproach = prefs.tactic || "auto";
          const nextSoftPitch = typeof prefs.pitch === "string" ? prefs.pitch === "soft" : false;
          const nextAllowEmoji = typeof prefs.allowEmoji === "boolean" ? prefs.allowEmoji : true;
          const nextAlgoMode = typeof prefs.algoMode === "boolean" ? prefs.algoMode : false;
          const nextHumanTone = typeof prefs.humanTone === "boolean" ? prefs.humanTone : false;
          const nextContextAware = typeof prefs.contextAware === "boolean" ? prefs.contextAware : true;
          const nextUseMyVoice = typeof prefs.useMyVoice === "boolean" ? prefs.useMyVoice : true;
          const nextAutoStart = prefs.autoStart === true;

          setTone(nextTone);
          setStyle(nextStyle);
          setLength(nextLength);
          setApproach(nextApproach);
          setSoftPitch(nextSoftPitch);
          setAllowEmoji(nextAllowEmoji);
          setAlgoMode(nextAlgoMode);
          setHumanTone(nextHumanTone);
          setContextAware(nextContextAware);
          setUseMyVoice(nextUseMyVoice);
          setAutoStart(nextAutoStart);
          setSavedDialsKey(
            JSON.stringify({
              tone: nextTone,
              style: nextStyle,
              length: nextLength,
              approach: nextApproach,
              allowEmoji: nextAllowEmoji,
              useMyVoice: nextUseMyVoice,
              algoMode: nextAlgoMode,
              humanTone: nextHumanTone,
              contextAware: nextContextAware,
              softPitch: nextSoftPitch,
              autoStart: nextAutoStart,
            }),
          );
        }

        if (voiceRes.ok) {
          const voiceData = await voiceRes.json();
          if (voiceData.profileMarkdown)
            setProfileMarkdown(voiceData.profileMarkdown);
          if (voiceData.customGuidance)
            setCustomGuidance(voiceData.customGuidance);
          voiceDirtyRef.current = false;
          setIsVoiceDirty(false);
        }
      } catch {
        setApiWarning(
          "Could not reach the OneReply API server. Local edits will not persist until the API is reachable.",
        );
      } finally {
        setIsLoadingUsage(false);
      }
    }

    fetchInitialData();
  }, [getToken, isSignedIn]);

  const refreshBilling = React.useCallback(async () => {
    if (!isSignedIn) return null;
    setBillingLoading(true);
    setBillingError("");
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/billing/subscription`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not load billing details");
      setBilling(data);
      if (data.subscription) setCheckoutReconciliationPending(false);
      return data;
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : "Could not load billing details");
      return null;
    } finally {
      setBillingLoading(false);
    }
  }, [getToken, isSignedIn]);

  React.useEffect(() => { void refreshBilling(); }, [refreshBilling]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (
      tabParam === "overview" ||
      tabParam === "voice" ||
      tabParam === "memory" ||
      tabParam === "dials" ||
      tabParam === "billing"
    ) {
      setActiveTab(tabParam);
    }
    const checkout = params.get("checkout");
    if (!checkout || checkout === "cancelled") return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    setCheckoutReconciliationPending(true);
    const reconcile = async () => {
      const data = await refreshBilling();
      if (stopped) return;
      if (data?.subscription) {
        setBillingError("");
        setCheckoutReconciliationPending(false);
        params.delete("checkout");
        const query = params.toString();
        window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
        return;
      }
      attempts += 1;
      if (attempts >= 12) {
        setBillingError("Payment completed, but the subscription update is still syncing. Refresh billing shortly; don’t start another checkout.");
        return;
      }
      timer = setTimeout(() => void reconcile(), 2500);
    };
    void reconcile();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [refreshBilling]);

  const handleStartCheckout = async () => {
    setBillingBusy("checkout"); setBillingError("");
    try {
      const token = await getToken();
      const idempotencyKey = checkoutIdempotencyKey.current ?? crypto.randomUUID();
      checkoutIdempotencyKey.current = idempotencyKey;
      const response = await fetch(`${API_BASE}/api/billing/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ idempotencyKey }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok && response.status !== 202) {
        checkoutIdempotencyKey.current = null;
        throw new Error(data.error || "Could not start checkout");
      }
      if (data.checkoutUrl) { window.location.assign(data.checkoutUrl); return; }
      setCheckoutReconciliationPending(true);
      setBillingError(data.error || "Checkout is being reconciled. Refresh this page shortly.");
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : "Could not start checkout");
    } finally { setBillingBusy(null); }
  };

  const handleOpenBillingPortal = async () => {
    setBillingBusy("portal"); setBillingError("");
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/billing/portal`, {
        method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || "Billing portal is unavailable");
      window.location.assign(data.url);
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : "Billing portal is unavailable");
    } finally { setBillingBusy(null); }
  };

  const handleSavePreferences = async () => {
    setIsSavingPrefs(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await fetch(`${API_BASE}/api/preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tone,
          style,
          length,
          allowEmoji,
          useMyVoice,
          algoMode,
          humanTone,
          contextAware,
          tactic: approach,
          pitch: softPitch ? "soft" : "off",
          spin: "steady",
          autoStart,
        }),
      });
      if (!res.ok) throw new Error("Failed to save dial preferences");
      const extensionSynced = await new Promise<boolean>((resolve) => {
        const finish = (success: boolean) => {
          window.clearTimeout(timer);
          window.removeEventListener("message", onSync);
          resolve(success);
        };
        const onSync = (event: MessageEvent) => {
          if (event.source !== window || event.origin !== window.location.origin) return;
          if (event.data?.type === "ONEREPLY_PREFERENCES_SYNC_ACK") finish(event.data.success === true);
        };
        const timer = window.setTimeout(() => finish(false), 4000);
        window.addEventListener("message", onSync);
        window.postMessage({ type: "ONEREPLY_PREFERENCES_UPDATED" }, window.location.origin);
      });
      toast.add({
        title: "Dials saved",
        description: extensionSynced
          ? "Synced with your Chrome Side Panel."
          : "Saved to your account. Reconnect or reload the extension to sync the side panel.",
        data: { variant: "success" },
      });
      setSavedDialsKey(
        JSON.stringify({
          tone,
          style,
          length,
          approach,
          allowEmoji,
          useMyVoice,
          algoMode,
          humanTone,
          contextAware,
          softPitch,
          autoStart,
        }),
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not save preferences";
      toast.add({
        title: "Save failed",
        description: message,
        data: { variant: "error" },
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleSaveVoice = async () => {
    setIsSavingVoice(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await fetch(`${API_BASE}/api/voice`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          profileMarkdown,
          customGuidance,
        }),
      });
      if (!res.ok) throw new Error("Failed to save Voice Studio profile");
      voiceDirtyRef.current = false;
      setIsVoiceDirty(false);
      window.postMessage({ type: "ONEREPLY_VOICE_UPDATED" }, window.location.origin);
      toast.add({
        title: "Voice Studio updated",
        description: "Your Markdown voice rules are live.",
        data: { variant: "success" },
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not save voice profile";
      toast.add({
        title: "Save failed",
        description: message,
        data: { variant: "error" },
      });
    } finally {
      setIsSavingVoice(false);
    }
  };

  const getMemoryAuthToken = React.useCallback(
    async () => (await getToken().catch(() => null)) || sessionTokenRef.current || null,
    [getToken],
  );

  const handleManualSync = () => {
    if (!sessionToken) {
      toast.add({
        title: "Sign in required",
        description: "Sign in first to pair your Chrome Side Panel.",
        data: { variant: "warning" },
      });
      return;
    }
    hasShownPairedToastRef.current = false;
    postAuthSync(sessionToken);
    toast.add({
      title: "Pairing signal sent",
      description: "Checking for the OneReply Chrome extension.",
      data: { variant: "info" },
    });
  };

  const handleExportData = async () => {
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/me/export`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error("Could not export saved OneReply data.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "onereply-data.json"; anchor.click(); URL.revokeObjectURL(url);
    } catch (error) {
      toast.add({ title: "Export failed", description: error instanceof Error ? error.message : "Try again later.", data: { variant: "error" } });
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Delete your OneReply account and saved cloud data? This cannot be undone. Local extension data is also cleared if the extension is connected.")) return;
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/me`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!response.ok) throw new Error("Account deletion could not be completed. Contact support.");
      if (response.status === 202) {
        window.alert("Account access is revoked. Subscription cancellation and account cleanup are processing; temporary provider failures will be retried automatically.");
      }
      window.postMessage({ type: "ONEREPLY_CLEAR_LOCAL_DATA" }, window.location.origin);
      await signOut({ redirectUrl: "/" });
    } catch (error) {
      toast.add({ title: "Deletion failed", description: error instanceof Error ? error.message : "Try again later.", data: { variant: "error" } });
    }
  };

  const remaining = Math.max(0, dailyLimit - usageCount);
  const percentage = Math.min(
    100,
    dailyLimit > 0 ? Math.round((usageCount / dailyLimit) * 100) : 100,
  );

  const currentDialsKey = React.useMemo(
    () =>
      JSON.stringify({
        tone,
        style,
        length,
        approach,
        allowEmoji,
        useMyVoice,
        algoMode,
        humanTone,
        contextAware,
        softPitch,
        autoStart,
      }),
    [tone, style, length, approach, allowEmoji, useMyVoice, algoMode, humanTone, contextAware, softPitch, autoStart],
  );
  const isDialsDirty = savedDialsKey !== null && savedDialsKey !== currentDialsKey;
  const voiceRuleLines = React.useMemo(
    () => profileMarkdown.split("\n").filter((l) => l.trim().length > 0).length,
    [profileMarkdown],
  );
  const approachLabel =
    approach === "value_first"
      ? "Agree & add"
      : approach === "contrarian"
        ? "Contrarian"
        : approach === "question"
          ? "Ask question"
          : "Match post";

  const handleTabChange = (next: string) => {
    const tab = next as DashboardTab;
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      if (tab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history restrictions
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-[1160px] h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <span className="text-[var(--faint)]">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <OneReplyMark size={17} className="text-[var(--fg)]" />
              <span className="font-display text-[15px] font-bold tracking-[-0.02em] truncate">
                Control Plane
              </span>
              <Badge variant="brand" size="sm" className="capitalize">
                {publicPlanName}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignedIn>
              <div className="hidden md:flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--soft-bg)] px-3 py-1 text-[12px] text-[var(--muted-strong)]">
                <span className="size-1.5 rounded-full bg-[var(--good)]" />
                <span className="truncate max-w-[180px]">
                  {user?.primaryEmailAddress?.emailAddress ||
                    user?.username ||
                    "Signed in"}
                </span>
              </div>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox:
                      "w-8 h-8 rounded-full border border-[var(--border-strong)]",
                  },
                }}
              />
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <Button variant="default" size="sm">
                  Sign in
                </Button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <SignedOut>
          <Card className="mx-auto max-w-md mt-8">
            <CardHeader>
              <CardTitle>Sign in to open your Control Plane</CardTitle>
              <CardDescription>
                Sign in with your OneReply account to manage your daily quota,
                Voice Studio, Reply Dials, and Chrome Side Panel sync.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <SignInButton mode="modal">
                <Button variant="default" size="md">
                  Sign in to continue
                </Button>
              </SignInButton>
              <Button variant="secondary" size="md" asChild>
                <Link href="/">Back to home</Link>
              </Button>
            </CardContent>
          </Card>
        </SignedOut>
        <SignedIn>
        {apiWarning ? (
          <Alert
            variant="warning"
            title="Offline API preview"
            description={apiWarning}
          />
        ) : null}

        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          variant="segmented"
          size="md"
        >
          {/* Cohesive Workspace Header + Single-Row Segmented Navigation */}
          <div className="space-y-4 pb-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h1 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[var(--fg)] sm:text-[26px]">
                  {user?.firstName ? `${user.firstName}’s Control Plane` : "Control Plane"}
                </h1>
                <p className="text-[13.5px] text-[var(--muted-foreground)]">
                  Tune your Chrome Side Panel defaults, Voice Studio rules, Reply Memory, and quota in one place.
                </p>
              </div>
              <Badge
                variant={isExtensionSynced ? "success" : isExtensionDetected ? "info" : "neutral"}
                size="md"
                dot
                className="bg-[var(--surface)]"
              >
                {isExtensionSynced
                  ? "Side Panel Paired"
                  : isExtensionDetected
                    ? "Extension Detected"
                    : "Extension Offline"}
              </Badge>
            </div>

            <div className="overflow-x-auto pb-0.5">
              <TabsList className="w-fit flex-nowrap whitespace-nowrap bg-[var(--surface)]/90 shadow-sm">
                <TabsTrigger value="overview" className="shrink-0 whitespace-nowrap">
                  <LayoutDashboard className="size-3.5" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="voice" className="shrink-0 whitespace-nowrap">
                  <Sparkles className="size-3.5" />
                  Voice Studio
                  {isVoiceDirty && (
                    <span className="ml-1 size-1.5 rounded-full bg-[var(--warn)]" aria-label="Unsaved changes" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="memory" className="shrink-0 whitespace-nowrap">
                  <Brain className="size-3.5" />
                  Reply Memory
                  {pendingSuggestionsCount > 0 && (
                    <Badge variant="brand" size="sm" className="ml-1 tabular-nums">
                      {pendingSuggestionsCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="dials" className="shrink-0 whitespace-nowrap">
                  <Sliders className="size-3.5" />
                  Reply Dials
                  {isDialsDirty && (
                    <span className="ml-1 size-1.5 rounded-full bg-[var(--warn)]" aria-label="Unsaved changes" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="billing" className="shrink-0 whitespace-nowrap">
                  <CreditCard className="size-3.5" />
                  Account &amp; Billing
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          <div>
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-5 pt-2">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Usage Card */}
              <div className="craft-frame frame-card flex flex-col">
                <Card className="craft-inner flex-1 border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-[17px]">
                        Daily generation quota
                      </CardTitle>
                      <Badge variant="neutral" size="sm" className="tabular-nums">
                        {usageCount} / {dailyLimit}
                      </Badge>
                    </div>
                    <CardDescription className="text-[13.5px] text-[var(--muted-foreground)]">
                      Generations used today in UTC across your Chrome Side Panel.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isLoadingUsage ? (
                      <Skeleton className="h-16 w-full rounded-xl" />
                    ) : (
                      <>
                        <div className="space-y-2">
                          <Progress
                            value={percentage}
                            tone={percentage >= 90 ? "warning" : "brand"}
                            size="md"
                            label="Reply quota used"
                          />
                          <div className="flex items-center justify-between text-[12.5px] text-[var(--muted-foreground)] tabular-nums">
                            <span>{remaining} generations remaining</span>
                            <span>{percentage}% used</span>
                          </div>
                        </div>
                        {accessSource === "complimentary_grant" && (
                          <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] px-3 py-2 text-[12px] text-[var(--fg)]">
                            Complimentary {publicPlanName} access active
                            {activeGrantExpiresAt
                              ? ` until ${new Date(activeGrantExpiresAt * 1000).toLocaleDateString()}`
                              : ""}
                            .
                          </div>
                        )}
                        {(refineSummary || voiceSummary) && (
                          <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
                            {refineSummary && (
                              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] tabular-nums">
                                <div className="flex items-center justify-between text-[var(--muted-foreground)]">
                                  <span>Refinements</span>
                                  <strong className="text-[var(--fg)]">
                                    {refineSummary.used} / {refineSummary.limit}
                                  </strong>
                                </div>
                              </div>
                            )}
                            {voiceSummary && (
                              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] tabular-nums">
                                <div className="flex items-center justify-between text-[var(--muted-foreground)]">
                                  <span>Voice analyses</span>
                                  <strong className="text-[var(--fg)]">
                                    {voiceSummary.used} / {voiceSummary.limit}
                                  </strong>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Chrome Extension Pairing Card */}
              <div className="craft-frame frame-card flex flex-col">
                <Card className="craft-inner flex-1 flex flex-col justify-between border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                          <Chrome className="size-[18px]" strokeWidth={1.75} />
                        </span>
                        <CardTitle className="text-[17px]">
                          Chrome Side Panel
                        </CardTitle>
                      </div>
                      <Badge
                        variant={
                          isExtensionSynced
                            ? "success"
                            : isExtensionDetected
                              ? "info"
                              : "neutral"
                        }
                        size="sm"
                        dot
                      >
                        {isExtensionSynced
                          ? "Paired"
                          : isExtensionDetected
                            ? "Detected"
                            : "Waiting for extension"}
                      </Badge>
                    </div>
                    <CardDescription className="pt-1 text-[13.5px] text-[var(--muted-foreground)]">
                      Keep this dashboard open once to pair your account token and keep your dials, voice rules, and Reply Memory synchronized.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center gap-2.5">
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={handleManualSync}
                      leftIcon={<RefreshCw className="size-3.5" />}
                    >
                      Sync extension
                    </Button>
                    {!isExtensionDetected ? (
                      <Button asChild variant="secondary" size="sm">
                        <a
                          href={CHROME_WEB_STORE_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Chrome className="size-3.5" />
                          <span>Install extension</span>
                        </a>
                      </Button>
                    ) : null}
                    {sessionToken ? (
                      <CopyButton
                        value={sessionToken}
                        variant="label"
                        size="sm"
                        appearance="ghost"
                      />
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Live Setup Snapshot Bento Row */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Voice Studio Snapshot */}
              <div className="craft-frame frame-card flex flex-col">
                <Card
                  interactive
                  className="craft-inner flex-1 flex flex-col justify-between border-0 bg-transparent shadow-none"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="relative grid size-9 place-items-center overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--tile-bg)] text-[var(--fg)] shadow-[inset_0_1px_0_var(--hairline-soft)]">
                        <Sparkles className="size-[18px]" strokeWidth={1.75} />
                      </span>
                      <Badge variant={voiceRuleLines > 0 ? "success" : "neutral"} size="sm">
                        {voiceRuleLines > 0 ? `${voiceRuleLines} lines` : "Not set"}
                      </Badge>
                    </div>
                    <CardTitle className="pt-3 text-[16px]">Voice Studio</CardTitle>
                    <CardDescription className="text-[13px] text-[var(--muted-foreground)]">
                      {voiceRuleLines > 0
                        ? "Your Markdown voice profile is saved and ready for drafts."
                        : "Scan your posts on X or write Markdown rules to match your voice."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleTabChange("voice")}
                      rightIcon={<ArrowRight className="size-3.5" />}
                    >
                      {voiceRuleLines > 0 ? "Edit voice rules" : "Set up voice"}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Reply Memory Snapshot */}
              <div className="craft-frame frame-card flex flex-col">
                <Card
                  interactive
                  className="craft-inner flex-1 flex flex-col justify-between border-0 bg-transparent shadow-none"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="relative grid size-9 place-items-center overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--tile-bg)] text-[var(--accent)] shadow-[inset_0_1px_0_var(--hairline-soft)]">
                        <Brain className="size-[18px]" strokeWidth={1.75} />
                      </span>
                      {pendingSuggestionsCount > 0 ? (
                        <Badge variant="brand" size="sm" className="tabular-nums">
                          {pendingSuggestionsCount} to review
                        </Badge>
                      ) : memorySummary ? (
                        <Badge variant={memorySummary.enabled ? "success" : "neutral"} size="sm" dot>
                          {memorySummary.enabled ? `${memorySummary.rulesCount} rules` : "Paused"}
                        </Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">Adaptive</Badge>
                      )}
                    </div>
                    <CardTitle className="pt-3 text-[16px]">Reply Memory</CardTitle>
                    <CardDescription className="text-[13px] text-[var(--muted-foreground)]">
                      {memorySummary
                        ? `${memorySummary.rulesCount} / ${memorySummary.limit} rules saved${memorySummary.pendingNotes > 0 ? ` • ${memorySummary.pendingNotes} notes queued` : ""}.`
                        : "Manage learned writing rules, pending suggestions, and feedback signals."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleTabChange("memory")}
                      rightIcon={<ArrowRight className="size-3.5" />}
                    >
                      Open Reply Memory
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Default Reply Dials Snapshot */}
              <div className="craft-frame frame-card flex flex-col">
                <Card
                  interactive
                  className="craft-inner flex-1 flex flex-col justify-between border-0 bg-transparent shadow-none"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="relative grid size-9 place-items-center overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--tile-bg)] text-[var(--fg)] shadow-[inset_0_1px_0_var(--hairline-soft)]">
                        <Sliders className="size-[18px]" strokeWidth={1.75} />
                      </span>
                      <Badge variant={useMyVoice ? "info" : "neutral"} size="sm">
                        {useMyVoice ? "Voice On" : "Voice Off"}
                      </Badge>
                    </div>
                    <CardTitle className="pt-3 text-[16px]">Default Reply Dials</CardTitle>
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      <Badge variant="neutral" size="sm">{tone === "Friendly" ? "Casual" : tone === "Empathetic" ? "Warm" : tone === "Bold" ? "Direct" : tone}</Badge>
                      <Badge variant="neutral" size="sm">{length === "Full" ? "Long" : length}</Badge>
                      <Badge variant="neutral" size="sm">{style}</Badge>
                      <Badge variant="neutral" size="sm">{approachLabel}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleTabChange("dials")}
                      rightIcon={<ArrowRight className="size-3.5" />}
                    >
                      Tune dials
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Voice Studio Tab */}
          <TabsContent value="voice" className="pt-2">
            <div className="craft-frame frame-master">
              <Card className="craft-inner border-0 bg-transparent shadow-none">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CardTitle className="text-[19px]">
                          Voice Studio
                        </CardTitle>
                        {isVoiceDirty ? (
                          <Badge variant="warning" size="sm">Unsaved changes</Badge>
                        ) : voiceRuleLines > 0 ? (
                          <Badge variant="success" size="sm" className="tabular-nums">
                            {voiceRuleLines} rule lines
                          </Badge>
                        ) : null}
                      </div>
                      <CardDescription className="max-w-2xl pt-1 text-[14px] text-[var(--muted-foreground)]">
                        Capture real writing from your X profile, then review or edit the Markdown voice rules OneReply uses for drafts.
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="default"
                      size="md"
                      loading={isSavingVoice}
                      onClick={handleSaveVoice}
                      leftIcon={<Save className="size-4" />}
                    >
                      Save voice profile
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Compact 3-step capture strip */}
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--tile-bg)] text-[var(--accent)]">
                          <FileCode2 className="size-3.5" strokeWidth={1.75} />
                        </span>
                        <span className="text-[13px] font-semibold text-[var(--fg)]">
                          Capture your voice from real X posts
                        </span>
                      </div>
                      {!profileMarkdown.trim() && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            voiceDirtyRef.current = true;
                            setIsVoiceDirty(true);
                            setProfileMarkdown(
                              `# Tone & Cadence\n- Direct, grounded, conversational\n- Keep sentences crisp; skip filler intros\n\n# Never use\n- "Great post!", "Spot on!", "Game changer", em dashes`,
                            );
                          }}
                        >
                          Insert starter template
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--pill-bg)] px-3 py-2.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                        <span className="mr-1.5 font-mono font-semibold text-[var(--fg)]">01</span>
                        Open the OneReply Chrome side panel on your X profile.
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--pill-bg)] px-3 py-2.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                        <span className="mr-1.5 font-mono font-semibold text-[var(--fg)]">02</span>
                        In <strong className="text-[var(--fg)]">Voice</strong>, scan up to 40 posts &amp; 50 replies.
                      </div>
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--pill-bg)] px-3 py-2.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                        <span className="mr-1.5 font-mono font-semibold text-[var(--fg)]">03</span>
                        Synthesize your profile, then fine-tune any rule below.
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="voice-markdown"
                        className="text-[13px] font-medium text-[var(--muted-strong)]"
                      >
                        Voice profile (Markdown)
                      </label>
                      <span className="font-mono text-[11px] text-[var(--muted-foreground)] tabular-nums">
                        {profileMarkdown.length} chars
                      </span>
                    </div>
                    <Textarea
                      id="voice-markdown"
                      textareaSize="md"
                      autoResize
                      minRows={10}
                      maxRows={22}
                      textareaClassName="font-mono text-[13px] leading-relaxed"
                      value={profileMarkdown}
                      onChange={(e) => {
                        voiceDirtyRef.current = true;
                        setIsVoiceDirty(true);
                        setProfileMarkdown(e.target.value);
                      }}
                      placeholder={`# Style\n- Direct, concise, lowercase-friendly\n- Lead with a concrete observation\n\n# Never use\n- "Great post!", "Spot on", "Game changer"`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-guidance"
                      className="mb-2 block text-[13px] font-medium text-[var(--muted-strong)]"
                    >
                      Extra context or current focus
                    </label>
                    <Textarea
                      id="custom-guidance"
                      textareaSize="sm"
                      autoResize
                      minRows={2}
                      maxRows={6}
                      value={customGuidance}
                      onChange={(e) => {
                        voiceDirtyRef.current = true;
                        setIsVoiceDirty(true);
                        setCustomGuidance(e.target.value);
                      }}
                      placeholder="Optional: what you are building right now, topics you care about..."
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Reply Memory Tab */}
          <TabsContent value="memory">
            <ReplyMemoryTab
              apiBase={API_BASE}
              getAuthToken={getMemoryAuthToken}
              onSuggestionCountChange={setPendingSuggestionsCount}
              onSummaryChange={setMemorySummary}
            />
          </TabsContent>

          {/* Reply Dials Tab */}
          <TabsContent value="dials" className="pt-2">
            <div className="craft-frame frame-master">
              <Card className="craft-inner border-0 bg-transparent shadow-none">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CardTitle className="text-[19px]">
                          Default Reply Dials
                        </CardTitle>
                        {isDialsDirty && (
                          <Badge variant="warning" size="sm">Unsaved changes</Badge>
                        )}
                      </div>
                      <CardDescription className="pt-1 text-[14px] text-[var(--muted-foreground)]">
                        These defaults load automatically whenever you open the Chrome Side Panel.
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="default"
                      size="md"
                      loading={isSavingPrefs}
                      onClick={handleSavePreferences}
                      leftIcon={<Save className="size-4" />}
                    >
                      Save dials
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="mb-2.5 text-[13px] font-medium text-[var(--muted-strong)]">
                        Tone
                      </div>
                      <RadioGroup
                        orientation="horizontal"
                        variant="segment"
                        radioSize="sm"
                        value={tone}
                        onValueChange={setTone}
                      >
                        <RadioOption value="Friendly" label="Casual" />
                        <RadioOption value="Empathetic" label="Warm" />
                        <RadioOption value="Witty" label="Witty" />
                        <RadioOption value="Bold" label="Direct" />
                      </RadioGroup>
                    </div>

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="mb-2.5 text-[13px] font-medium text-[var(--muted-strong)]">
                        Length
                      </div>
                      <RadioGroup
                        orientation="horizontal"
                        variant="segment"
                        radioSize="sm"
                        value={length}
                        onValueChange={setLength}
                      >
                        <RadioOption value="Short" label="Short" />
                        <RadioOption value="Medium" label="Medium" />
                        <RadioOption value="Full" label="Long" />
                      </RadioGroup>
                    </div>

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="mb-2.5 text-[13px] font-medium text-[var(--muted-strong)]">
                        Style
                      </div>
                      <RadioGroup
                        orientation="horizontal"
                        variant="segment"
                        radioSize="sm"
                        value={style}
                        onValueChange={setStyle}
                      >
                        <RadioOption value="Plain" label="Plain" />
                        <RadioOption value="Sharp" label="Sharp" />
                        <RadioOption value="Expert" label="Expert" />
                      </RadioGroup>
                    </div>

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="mb-2.5 text-[13px] font-medium text-[var(--muted-strong)]">
                        Approach
                      </div>
                      <RadioGroup
                        orientation="horizontal"
                        variant="segment"
                        radioSize="sm"
                        value={approach}
                        onValueChange={(v) =>
                          setApproach(v as typeof approach)
                        }
                      >
                        <RadioOption value="auto" label="Match post" />
                        <RadioOption value="value_first" label="Agree & add" />
                        <RadioOption value="contrarian" label="Contrarian" />
                        <RadioOption value="question" label="Ask question" />
                      </RadioGroup>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <SwitchSettingsGroup
                      title="Voice & Style Modifiers"
                      description="Shape how replies sound and whether emojis or subtle plugs are allowed."
                    >
                      <SwitchCard
                        checked={useMyVoice}
                        onCheckedChange={setUseMyVoice}
                        leading={<Mic />}
                        label="Use my voice profile"
                        description="Apply your saved Voice Studio profile to drafts."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                      <SwitchCard
                        checked={humanTone}
                        onCheckedChange={setHumanTone}
                        leading={<Sparkles />}
                        label="Human tone"
                        description="Strip generic AI phrases and em dashes."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                      <SwitchCard
                        checked={allowEmoji}
                        onCheckedChange={setAllowEmoji}
                        leading={<Smile />}
                        label="Emojis"
                        description="Permit light emoji when matching post tone."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                      <SwitchCard
                        checked={softPitch}
                        onCheckedChange={setSoftPitch}
                        leading={<Megaphone />}
                        label="Soft pitch"
                        description="Subtly reference your work when relevant."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                    </SwitchSettingsGroup>

                    <SwitchSettingsGroup
                      title="Context & Automation"
                      description="Control thread awareness, conversation hooks, and side panel startup."
                    >
                      <SwitchCard
                        checked={contextAware}
                        onCheckedChange={setContextAware}
                        leading={<MessageSquare />}
                        label="Context aware"
                        description="Read nearby replies for thread context."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                      <SwitchCard
                        checked={algoMode}
                        onCheckedChange={setAlgoMode}
                        leading={<TrendingUp />}
                        label="Algo boost"
                        description="Bias toward replies that invite follow-up."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                      <SwitchCard
                        checked={autoStart}
                        onCheckedChange={setAutoStart}
                        leading={<Zap />}
                        label="Auto-generate on open"
                        description="Start a draft automatically when opening the side panel on a post."
                        trailingOn="On"
                        trailingOff="Off"
                      />
                    </SwitchSettingsGroup>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="pt-2">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="craft-frame frame-card flex flex-col">
                <Card className="craft-inner flex-1 border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-[18px]">Plan and billing</CardTitle>
                      <Badge variant="brand" size="sm" className="capitalize">
                        {billing?.entitlements?.publicPlanName || publicPlanName || userPlan}
                      </Badge>
                    </div>
                    <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-1">
                      {billing?.subscription ? `Subscription status: ${billing.subscription.status.replaceAll("_", " ")}.` : "No paid subscription is linked to this account."}
                      {` Your current allowance is ${billing?.entitlements?.limits?.generation?.effectiveLimit ?? dailyLimit} generations per UTC day.`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-[13.5px] text-[var(--muted-strong)]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-[var(--good)]" />
                      <span>Chrome Side Panel access</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-[var(--good)]" />
                      <span>Anti-slop deterministic cleanup</span>
                    </div>
                    {billing?.subscription?.current_period_end && <p className="text-xs text-[var(--muted-foreground)]">Current period ends {new Date(billing.subscription.current_period_end).toLocaleDateString()}.</p>}
                    {billingError && <Alert variant="error" title="Billing needs attention" description={billingError} />}
                    <div className="flex flex-wrap gap-3 pt-1">
                      {billing?.subscription ? (
                        <Button type="button" size="md" onClick={handleOpenBillingPortal} disabled={billingBusy !== null || billingLoading}>
                          <CreditCard className="size-4" /> {billingBusy === "portal" ? "Opening portal…" : "Manage subscription"}
                        </Button>
                      ) : billing?.checkoutEnabled ? (
                        <Button type="button" size="md" onClick={handleStartCheckout} disabled={billingBusy !== null || billingLoading || checkoutReconciliationPending}>
                          <CreditCard className="size-4" /> {billingBusy === "checkout" ? "Opening checkout…" : checkoutReconciliationPending ? "Payment syncing…" : "Upgrade to Creator"}
                        </Button>
                      ) : (
                        <div className="w-full space-y-3">
                          <Alert
                            variant="info"
                            title="Beta testing is live — billing disabled"
                            description="Paid checkout is paused during open beta. Request a 1-month free Creator trial for your beta account."
                          />
                          <Button type="button" size="md" onClick={() => setWaitlistOpen(true)} leftIcon={<Sparkles className="size-4" />}>
                            Request Creator trial
                          </Button>
                        </div>
                      )}
                      <Button type="button" variant="secondary" size="md" onClick={() => void refreshBilling()} disabled={billingLoading || billingBusy !== null}>
                        {billingLoading ? "Refreshing…" : "Refresh billing"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="craft-frame frame-master flex flex-col">
                <Card className="craft-inner flex-1 border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <CardTitle className="text-[18px]">Your saved data</CardTitle>
                    <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-1">
                      Export your saved OneReply data or delete your account and cloud data.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" variant="secondary" size="md" onClick={handleExportData}>Export saved data</Button>
                      <Button type="button" variant="ghost" size="md" onClick={handleDeleteAccount}>Delete account</Button>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">The export includes OneReply cloud records, not browser-local extension samples or preferences. If the extension is not connected during deletion, clear its local data from Chrome separately. Cancellation and payment method changes are handled through the billing portal.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          </div>
        </Tabs>
        <BetaWaitlistDialog open={waitlistOpen} onOpenChange={setWaitlistOpen} />
        </SignedIn>
      </main>
    </div>
  );
}
