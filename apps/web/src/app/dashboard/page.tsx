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
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Feather,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BetaWaitlistDialog } from "@/components/AnnouncementBar";
import { OneReplyMark } from "@/components/OneReplyMark";
import { useToastManager } from "@/components/wensity/toast";
import {
  OverviewView,
  type StudioTab,
} from "@/components/dashboard/OverviewView";
import { VoiceStudioView } from "@/components/dashboard/VoiceStudioView";
import { ReplyDefaultsView } from "@/components/dashboard/ReplyDefaultsView";
import { BillingAccountView } from "@/components/dashboard/BillingAccountView";
import "./dashboard.css";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8787";

const NAV_ITEMS: readonly {
  id: StudioTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}[] = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "voice", label: "Voice Studio", Icon: Feather },
  { id: "dials", label: "Reply defaults", Icon: SlidersHorizontal },
  { id: "billing", label: "Billing & account", Icon: CreditCard },
];

export default function DashboardPage() {
  const { user } = useUser();
  const { getToken, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const toast = useToastManager();

  const [activeTab, setActiveTab] = React.useState<StudioTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  // Reply defaults state
  const [mode, setMode] = React.useState("auto");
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

  // Usage & billing state
  const [usageCount, setUsageCount] = React.useState<number>(0);
  const [dailyLimit, setDailyLimit] = React.useState<number>(20);
  const [userPlan, setUserPlan] = React.useState<string>("free");
  const [publicPlanName, setPublicPlanName] = React.useState<string>("Free");
  const [accessSource, setAccessSource] = React.useState<string>("legacy_plan");
  const [activeGrantExpiresAt, setActiveGrantExpiresAt] = React.useState<
    number | null
  >(null);
  const [refineSummary, setRefineSummary] = React.useState<{
    used: number;
    limit: number;
  } | null>(null);
  const [voiceSummary, setVoiceSummary] = React.useState<{
    used: number;
    limit: number;
  } | null>(null);
  const [isLoadingUsage, setIsLoadingUsage] = React.useState<boolean>(true);
  const [apiWarning, setApiWarning] = React.useState<string>("");
  const [billing, setBilling] = React.useState<any>(null);
  const [billingLoading, setBillingLoading] = React.useState(false);
  const [billingBusy, setBillingBusy] = React.useState<
    "checkout" | "portal" | null
  >(null);
  const [billingError, setBillingError] = React.useState("");
  const [waitlistOpen, setWaitlistOpen] = React.useState(false);
  const [checkoutReconciliationPending, setCheckoutReconciliationPending] =
    React.useState(false);
  const checkoutIdempotencyKey = React.useRef<string | null>(null);

  // Chrome Extension sync state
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
      if (event.source !== window || event.origin !== window.location.origin) {
        return;
      }
      if (event.data?.type === "ONEREPLY_VOICE_SAVED" && !voiceDirtyRef.current) {
        void (async () => {
          const token = await getToken().catch(() => null);
          if (!token) return;
          const response = await fetch(`${API_BASE}/api/voice`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!response.ok || voiceDirtyRef.current) return;
          const voice = await response.json();
          if (!voiceDirtyRef.current) {
            setProfileMarkdown(voice.profileMarkdown || "");
            setCustomGuidance(voice.customGuidance || "");
          }
        })().catch(() => {});
      }
      if (
        event.data?.type === "ONEREPLY_PREFERENCES_SAVED" &&
        event.data.preferences
      ) {
        const prefs = event.data.preferences;
        setMode(prefs.mode ?? "manual");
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
            mode: prefs.mode ?? "manual",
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
      if (
        event.data?.type === "ONEREPLY_AUTH_SYNC_ACK" &&
        !event.data?.success
      ) {
        setIsExtensionSynced(false);
        toast.add({
          title: "Extension sync failed",
          description:
            event.data?.error || "Could not verify the extension session.",
          data: { variant: "warning" },
        });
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
            description: "Your Chrome side panel is connected.",
            data: { variant: "success" },
          });
        }
      }
    }

    window.addEventListener("message", handleMessage);
    window.postMessage({ type: "CHECK_ONEREPLY_EXTENSION" }, "*");

    return () => window.removeEventListener("message", handleMessage);
  }, [postAuthSync, toast, getToken]);

  // Initial account, usage, preferences & voice fetch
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
          setPublicPlanName(
            usageData.publicPlanName ||
              (usageData.plan === "pro" ? "Creator" : "Free"),
          );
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
          const nextMode = prefs.mode ?? "manual";
          const nextTone = prefs.tone || "Friendly";
          const nextStyle = prefs.style || "Plain";
          const nextLength = prefs.length || "Short";
          const nextApproach = prefs.tactic || "auto";
          const nextSoftPitch =
            typeof prefs.pitch === "string" ? prefs.pitch === "soft" : false;
          const nextAllowEmoji =
            typeof prefs.allowEmoji === "boolean" ? prefs.allowEmoji : true;
          const nextAlgoMode =
            typeof prefs.algoMode === "boolean" ? prefs.algoMode : false;
          const nextHumanTone =
            typeof prefs.humanTone === "boolean" ? prefs.humanTone : false;
          const nextContextAware =
            typeof prefs.contextAware === "boolean" ? prefs.contextAware : true;
          const nextUseMyVoice =
            typeof prefs.useMyVoice === "boolean" ? prefs.useMyVoice : true;
          const nextAutoStart = prefs.autoStart === true;

          setMode(nextMode);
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
              mode: nextMode,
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
          "Could not reach the OneReply API server. Local edits will not save until the API is reachable.",
        );
      } finally {
        setIsLoadingUsage(false);
      }
    }

    fetchInitialData();
  }, [getToken, isSignedIn, postAuthSync]);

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
      if (!response.ok)
        throw new Error(data.error || "Could not load billing details");
      setBilling(data);
      if (data?.entitlements) {
        const ent = data.entitlements;
        if (ent.effectivePlan) setUserPlan(ent.effectivePlan);
        if (ent.publicPlanName) setPublicPlanName(ent.publicPlanName);
        if (ent.accessSource) setAccessSource(ent.accessSource);
        setActiveGrantExpiresAt(ent.activeGrant?.expiresAt ?? null);
        if (typeof ent.limits?.generation?.effectiveLimit === "number") {
          setDailyLimit(ent.limits.generation.effectiveLimit);
        }
        if (ent.limits?.refine) {
          setRefineSummary({
            used: ent.limits.refine.used ?? 0,
            limit: ent.limits.refine.effectiveLimit ?? 100,
          });
        }
        if (ent.limits?.voice_analysis) {
          setVoiceSummary({
            used: ent.limits.voice_analysis.used ?? 0,
            limit: ent.limits.voice_analysis.effectiveLimit ?? 5,
          });
        }
      }
      const isNowPaidActive =
        data?.entitlements?.accessSource === "subscription" ||
        Boolean(
          data?.subscription &&
            ["active", "past_due"].includes(String(data.subscription.status)),
        );
      if (isNowPaidActive) setCheckoutReconciliationPending(false);
      return data;
    } catch (error) {
      setBillingError(
        error instanceof Error
          ? error.message
          : "Could not load billing details",
      );
      return null;
    } finally {
      setBillingLoading(false);
    }
  }, [getToken, isSignedIn]);

  React.useEffect(() => {
    void refreshBilling();
  }, [refreshBilling]);

  // Read ?tab= and handle post-checkout reconciliation
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (
      tabParam === "overview" ||
      tabParam === "voice" ||
      tabParam === "dials" ||
      tabParam === "billing"
    ) {
      setActiveTab(tabParam);
    }
    const checkout = params.get("checkout");
    if (!checkout) return;
    const providerStatus = (params.get("status") || "").toLowerCase();
    const clearCheckoutParams = () => {
      params.delete("checkout");
      params.delete("status");
      params.delete("subscription_id");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
      );
    };

    const markAttemptAbandoned = async (attemptId: string | null, reason: "cancelled" | "failed") => {
      try {
        const token = await getToken();
        await fetch(`${API_BASE}/api/billing/checkout/cancel`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ attemptId, reason }),
        });
      } catch {
        // Best-effort cleanup
      }
    };

    if (checkout === "cancelled" || providerStatus === "cancelled") {
      checkoutIdempotencyKey.current = null;
      setCheckoutReconciliationPending(false);
      setBillingError("Checkout was cancelled. No charge was made.");
      clearCheckoutParams();
      void markAttemptAbandoned(checkout === "cancelled" ? null : checkout, "cancelled");
      return;
    }

    if (providerStatus === "failed") {
      checkoutIdempotencyKey.current = null;
      setCheckoutReconciliationPending(false);
      setBillingError(
        "Payment did not complete. No subscription was started. Try another card or start checkout again.",
      );
      clearCheckoutParams();
      void markAttemptAbandoned(checkout, "failed").then(() => refreshBilling());
      return;
    }

    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    setCheckoutReconciliationPending(true);
    const reconcile = async () => {
      const [data, attemptRes] = await Promise.all([
        refreshBilling(),
        (async () => {
          try {
            const token = await getToken();
            const res = await fetch(
              `${API_BASE}/api/billing/checkout/${encodeURIComponent(checkout)}`,
              {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                cache: "no-store",
              },
            );
            return res.ok ? await res.json().catch(() => null) : null;
          } catch {
            return null;
          }
        })(),
      ]);
      if (stopped) return;

      const activated =
        data?.entitlements?.accessSource === "subscription" ||
        Boolean(
          data?.subscription &&
            ["active", "past_due"].includes(String(data.subscription.status)),
        );
      if (activated) {
        checkoutIdempotencyKey.current = null;
        setBillingError("");
        setCheckoutReconciliationPending(false);
        if (sessionToken) postAuthSync(sessionToken);
        clearCheckoutParams();
        return;
      }

      if (attemptRes?.status === "failed" || attemptRes?.status === "cancelled") {
        checkoutIdempotencyKey.current = null;
        setCheckoutReconciliationPending(false);
        setBillingError(
          attemptRes.status === "failed"
            ? "Payment failed. No charge was completed. Check your card details and try again."
            : "Checkout was cancelled. No charge was made.",
        );
        clearCheckoutParams();
        return;
      }

      attempts += 1;
      if (attempts >= 12) {
        checkoutIdempotencyKey.current = null;
        setCheckoutReconciliationPending(false);
        setBillingError(
          "We haven’t received payment confirmation yet. Click Refresh status in a moment, or start checkout again if you left before paying.",
        );
        clearCheckoutParams();
        return;
      }
      timer = setTimeout(() => void reconcile(), 2500);
    };
    void reconcile();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [getToken, postAuthSync, refreshBilling, sessionToken]);

  const handleStartCheckout = async () => {
    setBillingBusy("checkout");
    setBillingError("");
    try {
      const token = await getToken();
      const idempotencyKey =
        checkoutIdempotencyKey.current ?? crypto.randomUUID();
      checkoutIdempotencyKey.current = idempotencyKey;
      const response = await fetch(`${API_BASE}/api/billing/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ idempotencyKey }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok && response.status !== 202) {
        checkoutIdempotencyKey.current = null;
        throw new Error(data.error || "Could not start checkout");
      }
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      setCheckoutReconciliationPending(true);
      setBillingError(
        data.error || "Checkout is reconciling. Refresh this page shortly.",
      );
    } catch (error) {
      setBillingError(
        error instanceof Error ? error.message : "Could not start checkout",
      );
    } finally {
      setBillingBusy(null);
    }
  };

  const handleOpenBillingPortal = async () => {
    setBillingBusy("portal");
    setBillingError("");
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/billing/portal`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url)
        throw new Error(data.error || "Billing portal is unavailable");
      window.location.assign(data.url);
    } catch (error) {
      setBillingError(
        error instanceof Error ? error.message : "Billing portal is unavailable",
      );
    } finally {
      setBillingBusy(null);
    }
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
          mode,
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
      if (!res.ok) throw new Error("Failed to save reply defaults");
      const extensionSynced = await new Promise<boolean>((resolve) => {
        const finish = (success: boolean) => {
          window.clearTimeout(timer);
          window.removeEventListener("message", onSync);
          resolve(success);
        };
        const onSync = (event: MessageEvent) => {
          if (
            event.source !== window ||
            event.origin !== window.location.origin
          ) {
            return;
          }
          if (event.data?.type === "ONEREPLY_PREFERENCES_SYNC_ACK") {
            finish(event.data.success === true);
          }
        };
        const timer = window.setTimeout(() => finish(false), 4000);
        window.addEventListener("message", onSync);
        window.postMessage(
          { type: "ONEREPLY_PREFERENCES_UPDATED" },
          window.location.origin,
        );
      });
      toast.add({
        title: "Reply defaults saved",
        description: extensionSynced
          ? "Synced with your Chrome side panel."
          : "Saved to your account. Reconnect the extension to sync Chrome.",
        data: { variant: "success" },
      });
      setSavedDialsKey(
        JSON.stringify({
          mode,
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
        err instanceof Error ? err.message : "Could not save reply defaults";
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
      window.postMessage(
        { type: "ONEREPLY_VOICE_UPDATED" },
        window.location.origin,
      );
      toast.add({
        title: "Voice profile saved",
        description: "Your updated rules are now live.",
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

  const handleManualSync = () => {
    if (!sessionToken) {
      toast.add({
        title: "Sign in required",
        description: "Sign in first to pair your Chrome side panel.",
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
      const response = await fetch(`${API_BASE}/api/me/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok)
        throw new Error("Could not export saved OneReply data.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "onereply-data.json";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.add({
        title: "Export failed",
        description:
          error instanceof Error ? error.message : "Try again later.",
        data: { variant: "error" },
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Delete your OneReply account and saved cloud data? This cannot be undone. Local extension data is also cleared if the extension is connected.",
      )
    ) {
      return;
    }
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/me`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error(
          "Account deletion could not be completed. Contact support.",
        );
      }
      if (response.status === 202) {
        window.alert(
          "Account access is revoked. Subscription cancellation and cleanup are processing automatically.",
        );
      }
      window.postMessage(
        { type: "ONEREPLY_CLEAR_LOCAL_DATA" },
        window.location.origin,
      );
      await signOut({ redirectUrl: "/" });
    } catch (error) {
      toast.add({
        title: "Deletion failed",
        description:
          error instanceof Error ? error.message : "Try again later.",
        data: { variant: "error" },
      });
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
        mode,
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
    [
      mode,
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
    ],
  );
  const isDialsDirty =
    savedDialsKey !== null && savedDialsKey !== currentDialsKey;
  const voiceRuleLines = React.useMemo(
    () =>
      profileMarkdown.split("\n").filter((l) => l.trim().length > 0).length,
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

  const handleTabChange = (tab: StudioTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    try {
      const url = new URL(window.location.href);
      if (tab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    } catch {
      // Ignore history restrictions
    }
  };

  const railContent = (
    <>
      <div className="studio-brand-row">
        <Link href="/" className="studio-wordmark">
          <OneReplyMark size={20} />
          <span>OneReply</span>
        </Link>
        <span
          className={
            userPlan === "pro" ? "studio-plan-chip pro" : "studio-plan-chip"
          }
        >
          {publicPlanName}
        </span>
      </div>

      <nav className="studio-nav" aria-label="Dashboard navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const dirty =
            (id === "voice" && isVoiceDirty) ||
            (id === "dials" && isDialsDirty);
          return (
            <button
              key={id}
              type="button"
              className="studio-nav-btn"
              aria-current={activeTab === id ? "page" : undefined}
              onClick={() => handleTabChange(id)}
            >
              <Icon size={16} strokeWidth={1.8} />
              <span>{label}</span>
              {dirty ? (
                <span
                  className="studio-dirty-dot"
                  aria-label="Unsaved changes"
                />
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="studio-rail-foot">
        <div className="studio-meter-card">
          <div className="studio-meter-head">
            <span>Replies today</span>
            <strong>
              {usageCount}/{dailyLimit}
            </strong>
          </div>
          <div className="studio-bar">
            <div
              className={
                percentage >= 85 ? "studio-bar-fill warn" : "studio-bar-fill"
              }
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="studio-ext-row">
            <span className="studio-ext-status">
              <span
                className={
                  isExtensionSynced
                    ? "studio-dot good"
                    : isExtensionDetected
                      ? "studio-dot sky"
                      : "studio-dot"
                }
              />
              <span>
                {isExtensionSynced
                  ? "Chrome paired"
                  : isExtensionDetected
                    ? "Detected"
                    : "Extension offline"}
              </span>
            </span>
            <button
              type="button"
              className="studio-rail-sync"
              onClick={handleManualSync}
            >
              Sync
            </button>
          </div>
        </div>

        <Link href="/" className="studio-home-link">
          <ArrowLeft size={14} aria-hidden />
          Back to website
        </Link>

        <div className="studio-account-row">
          <div
            className="studio-account-user"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              const trigger = e.currentTarget.querySelector<HTMLButtonElement>(
                ".cl-userButtonTrigger, button",
              );
              trigger?.click();
            }}
          >
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: "w-7 h-7 rounded-full border border-[#dce5ec]",
                },
              }}
            />
            <div className="studio-account-meta">
              <b>{user?.fullName || user?.firstName || "Account"}</b>
              <small>
                {user?.primaryEmailAddress?.emailAddress ||
                  user?.username ||
                  "Signed in"}
              </small>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <SignedOut>
        <div className="studio-shell" style={{ display: "block" }}>
          <div className="studio-gate">
            <div className="studio-gate-card">
              <Link href="/" className="studio-wordmark">
                <OneReplyMark size={22} />
                <span>OneReply</span>
              </Link>
              <h1>Sign in to your workspace</h1>
              <p>
                Manage your daily reply allowance, Voice Studio rules, default
                reply settings, and Chrome side panel pairing.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <SignInButton mode="modal">
                  <button type="button" className="st-btn primary">
                    Sign in
                  </button>
                </SignInButton>
                <Link href="/" className="st-btn secondary">
                  Back to home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </SignedOut>

      <SignedIn>
        <div className="studio-shell">
          <aside className="studio-rail">{railContent}</aside>

          <div className="studio-main-wrap">
            <header className="studio-mobile-bar">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  className="st-btn ghost sm"
                  aria-label="Open menu"
                  onClick={() => setMobileNavOpen(true)}
                  style={{ padding: "0 8px" }}
                >
                  <Menu size={18} />
                </button>
                <Link href="/" className="studio-wordmark">
                  <OneReplyMark size={19} />
                  <span>OneReply</span>
                </Link>
              </div>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "w-7 h-7 rounded-full border border-[#dce5ec]",
                  },
                }}
              />
            </header>

            <main className="studio-main">
              {apiWarning ? (
                <div className="st-banner warn" role="status">
                  <AlertTriangle
                    size={16}
                    aria-hidden
                    style={{ marginTop: 2, flex: "none" }}
                  />
                  <span>{apiWarning}</span>
                </div>
              ) : null}

              {activeTab === "overview" ? (
                <OverviewView
                  firstName={user?.firstName}
                  usageCount={usageCount}
                  dailyLimit={dailyLimit}
                  remaining={remaining}
                  percentage={percentage}
                  isLoadingUsage={isLoadingUsage}
                  publicPlanName={publicPlanName}
                  userPlan={userPlan}
                  accessSource={accessSource}
                  activeGrantExpiresAt={activeGrantExpiresAt}
                  refineSummary={refineSummary}
                  voiceSummary={voiceSummary}
                  isExtensionDetected={isExtensionDetected}
                  isExtensionSynced={isExtensionSynced}
                  sessionToken={sessionToken}
                  onManualSync={handleManualSync}
                  voiceRuleLines={voiceRuleLines}
                  profileMarkdown={profileMarkdown}
                  mode={mode}
                  tone={tone}
                  length={length}
                  style={style}
                  approachLabel={approachLabel}
                  useMyVoice={useMyVoice}
                  contextAware={contextAware}
                  onNavigate={handleTabChange}
                />
              ) : null}

              {activeTab === "voice" ? (
                <VoiceStudioView
                  profileMarkdown={profileMarkdown}
                  customGuidance={customGuidance}
                  isVoiceDirty={isVoiceDirty}
                  isSavingVoice={isSavingVoice}
                  voiceRuleLines={voiceRuleLines}
                  onChangeMarkdown={(val) => {
                    voiceDirtyRef.current = true;
                    setIsVoiceDirty(true);
                    setProfileMarkdown(val);
                  }}
                  onChangeGuidance={(val) => {
                    voiceDirtyRef.current = true;
                    setIsVoiceDirty(true);
                    setCustomGuidance(val);
                  }}
                  onSave={handleSaveVoice}
                />
              ) : null}

              {activeTab === "dials" ? (
                <ReplyDefaultsView
                  mode={mode}
                  tone={tone}
                  length={length}
                  style={style}
                  approach={approach}
                  useMyVoice={useMyVoice}
                  humanTone={humanTone}
                  allowEmoji={allowEmoji}
                  softPitch={softPitch}
                  contextAware={contextAware}
                  algoMode={algoMode}
                  autoStart={autoStart}
                  isDialsDirty={isDialsDirty}
                  isSavingPrefs={isSavingPrefs}
                  onModeChange={setMode}
                  onToneChange={setTone}
                  onLengthChange={setLength}
                  onStyleChange={setStyle}
                  onApproachChange={setApproach}
                  onUseMyVoiceChange={setUseMyVoice}
                  onHumanToneChange={setHumanTone}
                  onAllowEmojiChange={setAllowEmoji}
                  onSoftPitchChange={setSoftPitch}
                  onContextAwareChange={setContextAware}
                  onAlgoModeChange={setAlgoMode}
                  onAutoStartChange={setAutoStart}
                  onSave={handleSavePreferences}
                />
              ) : null}

              {activeTab === "billing" ? (
                <BillingAccountView
                  billing={billing}
                  billingLoading={billingLoading}
                  billingBusy={billingBusy}
                  billingError={billingError}
                  checkoutReconciliationPending={checkoutReconciliationPending}
                  publicPlanName={publicPlanName}
                  userPlan={userPlan}
                  accessSource={accessSource}
                  activeGrantExpiresAt={activeGrantExpiresAt}
                  dailyLimit={dailyLimit}
                  onStartCheckout={handleStartCheckout}
                  onOpenPortal={handleOpenBillingPortal}
                  onRefreshBilling={() => void refreshBilling()}
                  onOpenWaitlist={() => setWaitlistOpen(true)}
                  onExportData={handleExportData}
                  onDeleteAccount={handleDeleteAccount}
                />
              ) : null}
            </main>
          </div>
        </div>

        {mobileNavOpen ? (
          <div
            className="studio-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="studio-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="studio-drawer-head">
                <Link
                  href="/"
                  className="studio-wordmark"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <OneReplyMark size={20} />
                  <span>OneReply</span>
                </Link>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    className={
                      userPlan === "pro"
                        ? "studio-plan-chip pro"
                        : "studio-plan-chip"
                    }
                  >
                    {publicPlanName}
                  </span>
                  <button
                    type="button"
                    className="studio-drawer-close"
                    aria-label="Close menu"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              {railContent}
            </div>
          </div>
        ) : null}

        <BetaWaitlistDialog
          open={waitlistOpen}
          onOpenChange={setWaitlistOpen}
        />
      </SignedIn>
    </>
  );
}
