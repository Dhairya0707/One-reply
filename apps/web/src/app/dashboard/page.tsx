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
} from "lucide-react";
import { ReplyMemoryTab } from "@/components/dashboard/ReplyMemoryTab";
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
import { Switch } from "@/components/wensity/switch";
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

  // Voice Studio state
  const [profileMarkdown, setProfileMarkdown] = React.useState("");
  const voiceDirtyRef = React.useRef(false);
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
          if (prefs.tone) setTone(prefs.tone);
          if (prefs.style) setStyle(prefs.style);
          if (prefs.length) setLength(prefs.length);
          if (prefs.tactic) setApproach(prefs.tactic);
          if (typeof prefs.pitch === "string") setSoftPitch(prefs.pitch === "soft");
          if (typeof prefs.allowEmoji === "boolean")
            setAllowEmoji(prefs.allowEmoji);
          if (typeof prefs.algoMode === "boolean") setAlgoMode(prefs.algoMode);
          if (typeof prefs.humanTone === "boolean")
            setHumanTone(prefs.humanTone);
          if (typeof prefs.contextAware === "boolean")
            setContextAware(prefs.contextAware);
          if (typeof prefs.useMyVoice === "boolean") setUseMyVoice(prefs.useMyVoice);
          setAutoStart(prefs.autoStart === true);
        }

        if (voiceRes.ok) {
          const voiceData = await voiceRes.json();
          if (voiceData.profileMarkdown)
            setProfileMarkdown(voiceData.profileMarkdown);
          if (voiceData.customGuidance)
            setCustomGuidance(voiceData.customGuidance);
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
    if (params.get("tab") === "billing") setActiveTab("billing");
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

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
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
          onValueChange={(v) => setActiveTab(v as DashboardTab)}
          variant="pills"
          size="md"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 pb-2">
            <TabsList className="max-w-full flex-wrap">
              <TabsTrigger value="overview">
                <LayoutDashboard className="size-3.5" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="voice">
                <Sparkles className="size-3.5" />
                Voice Studio
              </TabsTrigger>
              <TabsTrigger value="memory">
                <Brain className="size-3.5" />
                Reply Memory
                {pendingSuggestionsCount > 0 && (
                  <Badge variant="brand" size="sm" className="ml-1 tabular-nums">
                    {pendingSuggestionsCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="dials">
                <Sliders className="size-3.5" />
                Reply Dials
              </TabsTrigger>
              <TabsTrigger value="billing">
                <CreditCard className="size-3.5" />
                Account data
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="relative [&>[role=tabpanel][data-ending-style]]:absolute [&>[role=tabpanel][data-ending-style]]:inset-x-0 [&>[role=tabpanel][data-ending-style]]:top-0">
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Usage Card */}
              <div className="craft-frame frame-card">
                <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <div className="flex items-center justify-between">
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
                  <CardContent className="space-y-3">
                    {isLoadingUsage ? (
                      <Skeleton className="h-4 w-full rounded-md" />
                    ) : (
                      <>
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
                        {accessSource === "complimentary_grant" && (
                          <div className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-1.5 text-[12px] text-[var(--fg)]">
                            Complimentary {publicPlanName} access active
                            {activeGrantExpiresAt
                              ? ` until ${new Date(activeGrantExpiresAt * 1000).toLocaleDateString()}`
                              : ""}
                            .
                          </div>
                        )}
                        {(refineSummary || voiceSummary) && (
                          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap gap-4 text-[12px] text-[var(--muted-foreground)] tabular-nums">
                            {refineSummary && (
                              <span>
                                Refinements: <strong className="text-[var(--fg)]">{refineSummary.used} / {refineSummary.limit}</strong>
                              </span>
                            )}
                            {voiceSummary && (
                              <span>
                                Voice analyses: <strong className="text-[var(--fg)]">{voiceSummary.used} / {voiceSummary.limit}</strong>
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Chrome Extension Pairing Card */}
              <div className="craft-frame frame-card">
                <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-[17px] flex items-center gap-2">
                        <Chrome className="size-4 text-[var(--accent)]" />
                        Chrome Side Panel
                      </CardTitle>
                      <Badge
                        variant={
                          isExtensionSynced
                            ? "success"
                            : isExtensionDetected
                              ? "info"
                              : "neutral"
                        }
                        size="sm"
                      >
                        {isExtensionSynced
                          ? "Paired"
                          : isExtensionDetected
                            ? "Detected"
                            : "Waiting for extension"}
                      </Badge>
                    </div>
                    <CardDescription className="text-[13.5px] text-[var(--muted-foreground)]">
                      Keep this dashboard open once to sync your session token with the Chrome extension.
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
          </TabsContent>

          {/* Voice Studio Tab */}
          <TabsContent value="voice" className="pt-2">
            <div className="craft-frame frame-master">
              <Card className="craft-inner border-0 bg-transparent shadow-none">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-[19px]">
                        Voice Studio
                      </CardTitle>
                      <CardDescription className="max-w-2xl text-[14px] text-[var(--muted-foreground)] pt-1">
                        Capture real writing from your X profile, then review or edit the voice profile OneReply uses for drafts.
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
                <CardContent className="space-y-4">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="max-w-xl">
                        <p className="text-sm font-semibold text-[var(--fg)]">Build your voice from real posts</p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">Open the OneReply side panel on your X profile. In Voice Studio, scan your posts and replies, review the samples, then synthesize your profile.</p>
                      </div>
                      <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                        <span className="font-semibold text-[var(--fg)]">In Chrome:</span> click the OneReply icon, then choose <span className="font-semibold text-[var(--fg)]">Voice</span>.
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-[var(--muted-foreground)]">The extension captures up to 40 posts and 50 replies. You choose when to scan and synthesize.</p>
                  </div>
                  <div>
                    <label
                      htmlFor="voice-markdown"
                      className="block text-[13px] font-medium text-[var(--muted-strong)] mb-2"
                    >
                      Voice profile (Markdown)
                    </label>
                    <Textarea
                      id="voice-markdown"
                      textareaSize="md"
                      minRows={6}
                      className="font-mono text-[13px]"
                      value={profileMarkdown}
                      onChange={(e) => { voiceDirtyRef.current = true; setProfileMarkdown(e.target.value); }}
                      placeholder={`# Style\n- Direct, concise, lowercase-friendly\n- Lead with a concrete observation\n\n# Never use\n- "Great post!", "Spot on", "Game changer"`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-guidance"
                      className="block text-[13px] font-medium text-[var(--muted-strong)] mb-2"
                    >
                      Extra context or current focus
                    </label>
                    <Textarea
                      id="custom-guidance"
                      textareaSize="sm"
                      minRows={2}
                      value={customGuidance}
                      onChange={(e) => { voiceDirtyRef.current = true; setCustomGuidance(e.target.value); }}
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
            />
          </TabsContent>

          {/* Reply Dials Tab */}
          <TabsContent value="dials" className="pt-2">
            <div className="craft-frame frame-master">
              <Card className="craft-inner border-0 bg-transparent shadow-none">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-[19px]">
                        Default Reply Dials
                      </CardTitle>
                      <CardDescription className="text-[14px] text-[var(--muted-foreground)] pt-1">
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="text-[13px] font-medium text-[var(--muted-strong)] mb-2">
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

                    <div>
                      <div className="text-[13px] font-medium text-[var(--muted-strong)] mb-2">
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

                    <div>
                      <div className="text-[13px] font-medium text-[var(--muted-strong)] mb-2">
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

                    <div>
                      <div className="text-[13px] font-medium text-[var(--muted-strong)] mb-2">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border)]">
                    <Switch checked={useMyVoice} onCheckedChange={setUseMyVoice} label="Use my voice profile" description="Apply your saved Voice Studio profile to drafts." />
                    <Switch
                      checked={humanTone}
                      onCheckedChange={setHumanTone}
                      label="Human tone"
                      description="Strip generic AI phrases and em dashes."
                    />
                    <Switch
                      checked={contextAware}
                      onCheckedChange={setContextAware}
                      label="Context aware"
                      description="Use nearby replies for context."
                    />
                    <Switch
                      checked={allowEmoji}
                      onCheckedChange={setAllowEmoji}
                      label="Emojis"
                      description="Permit light emoji when matching post tone."
                    />
                    <Switch
                      checked={algoMode}
                      onCheckedChange={setAlgoMode}
                      label="Algo boost"
                      description="Bias toward replies that invite follow-up."
                    />
                    <Switch
                      checked={softPitch}
                      onCheckedChange={setSoftPitch}
                      label="Soft pitch"
                      description="Subtly reference your work when relevant."
                    />
                  </div>
                  <div className="pt-5 border-t border-[var(--border)]">
                    <Switch
                      checked={autoStart}
                      onCheckedChange={setAutoStart}
                      label="Auto-generate on open"
                      description="Start a draft automatically when opening the side panel on a post. Save dials to sync this setting."
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="craft-frame frame-card">
                <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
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
                        <p className="text-xs text-[var(--muted-foreground)]">Paid plans are being prepared. Checkout is not enabled yet.</p>
                      )}
                      <Button type="button" variant="secondary" size="md" onClick={() => void refreshBilling()} disabled={billingLoading || billingBusy !== null}>
                        {billingLoading ? "Refreshing…" : "Refresh billing"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="craft-frame frame-master">
                <Card className="craft-inner h-full border-0 bg-transparent shadow-none">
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
        </SignedIn>
      </main>
    </div>
  );
}
