let latestPost = null;
const inFlightUsageRequests = new Map();

function parseTokenPayload(token) {
  try {
    if (!token || typeof atob !== "function") return null;
    let b64 = "";
    if (token.startsWith("onereply_ext_")) {
      const parts = token.slice("onereply_ext_".length).split(".");
      if (parts.length !== 2) return null;
      b64 = parts[0];
    } else {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      b64 = parts[1];
    }
    const json = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function getTokenAccountId(token) {
  return parseTokenPayload(token)?.sub || "guest";
}

// API errors can be a string, a list of issues, or a validation object. Always
// return a short readable message so the UI never shows "[object Object]".
function apiErrorMessage(data, fallback) {
  const raw = data?.error ?? data?.message;
  if (typeof raw === "string" && raw.trim()) return raw;
  if (Array.isArray(raw) && raw[0]?.message) return String(raw[0].message);
  if (raw && typeof raw === "object") {
    if (Array.isArray(raw.issues) && raw.issues[0]?.message) return String(raw.issues[0].message);
    if (typeof raw.message === "string") {
      try {
        const list = JSON.parse(raw.message);
        if (Array.isArray(list) && list[0]?.message) return String(list[0].message);
      } catch {}
      if (raw.message.trim()) return raw.message;
    }
  }
  return fallback;
}

function withProfileUsage(usageData, profile = {}) {
  return {
    ...usageData,
    userEmail: usageData.userEmail || profile.user_email || "",
    userName: usageData.userName || profile.user_name || "",
    userImageUrl: usageData.userImageUrl || profile.user_image_url || "",
  };
}

async function cacheUsageSnapshot(token, usageData, profile = {}) {
  if (!usageData || typeof chrome.storage?.local?.set !== "function") return null;
  const usage = withProfileUsage(usageData, profile);
  const cachedUsage = {
    accountId: getTokenAccountId(token),
    usage,
    updatedAt: Date.now(),
  };
  await chrome.storage.local.set({ cachedUsage }).catch(() => {});
  return usage;
}

async function patchCachedGenerationUsage(token, generationUsage) {
  if (
    !generationUsage ||
    typeof chrome.storage?.local?.get !== "function" ||
    typeof chrome.storage?.local?.set !== "function"
  ) {
    return;
  }
  const accountId = getTokenAccountId(token);
  const stored = await chrome.storage.local.get(["cachedUsage"]).catch(() => ({}));
  const existing = stored?.cachedUsage;
  if (!existing?.usage || existing.accountId !== accountId) return;

  const nextLimit = typeof generationUsage.limit === "number" ? generationUsage.limit : existing.usage.limit;
  const nextCount = typeof generationUsage.generationCount === "number"
    ? generationUsage.generationCount
    : existing.usage.generationCount;
  const nextRemaining = typeof generationUsage.remaining === "number"
    ? generationUsage.remaining
    : existing.usage.remaining;

  const updatedLimits = existing.usage.limits
    ? {
        ...existing.usage.limits,
        ...(existing.usage.limits.generation
          ? {
              generation: {
                ...existing.usage.limits.generation,
                effectiveLimit: nextLimit,
                used: nextCount,
                remaining: nextRemaining,
              },
            }
          : {}),
      }
    : undefined;

  const updatedUsage = {
    ...existing.usage,
    plan: generationUsage.plan || existing.usage.plan,
    isPro: (generationUsage.plan || existing.usage.plan) === "pro",
    limit: nextLimit,
    generationCount: nextCount,
    remaining: nextRemaining,
    resetAt: generationUsage.resetAt || existing.usage.resetAt,
    ...(updatedLimits ? { limits: updatedLimits } : {}),
  };
  await chrome.storage.local.set({
    cachedUsage: { accountId, usage: updatedUsage, updatedAt: Date.now() },
  }).catch(() => {});
}

async function patchCachedOperationQuota(token, operation, remaining, extra = {}) {
  if (
    typeof chrome.storage?.local?.get !== "function" ||
    typeof chrome.storage?.local?.set !== "function"
  ) {
    return;
  }
  const accountId = getTokenAccountId(token);
  const stored = await chrome.storage.local.get(["cachedUsage"]).catch(() => ({}));
  const existing = stored?.cachedUsage;
  if (!existing?.usage || existing.accountId !== accountId) return;

  const prevLimits = existing.usage.limits || {};
  const prevOp = prevLimits[operation] || {};
  const nextOp = {
    ...prevOp,
    ...(typeof extra.limit === "number" ? { effectiveLimit: extra.limit } : {}),
    ...(typeof extra.used === "number" ? { used: extra.used } : {}),
    remaining,
  };

  const updatedUsage = {
    ...existing.usage,
    ...(operation === "generation"
      ? {
          remaining,
          ...(typeof extra.limit === "number" ? { limit: extra.limit } : {}),
          ...(typeof extra.used === "number" ? { generationCount: extra.used } : {}),
        }
      : {}),
    ...(extra.resetAt ? { resetAt: extra.resetAt } : {}),
    limits: {
      ...prevLimits,
      [operation]: nextOp,
    },
  };
  await chrome.storage.local.set({
    cachedUsage: { accountId, usage: updatedUsage, updatedAt: Date.now() },
  }).catch(() => {});
}

function isUsageWindowActive(cached) {
  const usage = cached?.usage;
  if (!usage) return false;
  if (usage.resetAt) {
    const resetMs = Date.parse(usage.resetAt);
    if (Number.isFinite(resetMs)) return Date.now() < resetMs;
  }
  const todayUtc = new Date().toISOString().slice(0, 10);
  if (usage.dateUtc) return usage.dateUtc === todayUtc;
  if (typeof cached.updatedAt === "number") {
    return new Date(cached.updatedAt).toISOString().slice(0, 10) === todayUtc;
  }
  return false;
}

async function getExhaustedQuotaError(operation, customLimitMessage = null) {
  if (typeof chrome.storage?.local?.get !== "function") return null;
  const stored = await chrome.storage.local
    .get(["clerk_token", "authToken", "token", "cachedUsage"])
    .catch(() => ({}));
  const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
  const accountId = getTokenAccountId(activeToken);
  const cached = stored?.cachedUsage;
  // Only short-circuit locally while the cached snapshot is fresh (< 60s),
  // so admin complimentary grants, bonus quota, or Dodo upgrades unlock immediately.
  const cacheFresh = typeof cached?.updatedAt === "number" && Date.now() - cached.updatedAt < 60_000;
  if (!cached?.usage || cached.accountId !== accountId || !isUsageWindowActive(cached) || !cacheFresh) {
    return null;
  }

  const usage = cached.usage;
  if (operation === "generation") {
    if (usage.limits?.generation?.disabled) {
      return { status: 403, error: "Generation is disabled for this account." };
    }
    const remaining = typeof usage.remaining === "number"
      ? usage.remaining
      : usage.limits?.generation?.remaining;
    if (typeof remaining === "number" && remaining <= 0) {
      return {
        status: 429,
        error: customLimitMessage || "Daily generation allowance reached. Resets at midnight UTC.",
      };
    }
  } else if (operation === "refine") {
    if (usage.features?.refinements === false || usage.limits?.refine?.disabled) {
      return { status: 403, error: "Refinements are disabled for this account." };
    }
    const remaining = usage.limits?.refine?.remaining;
    if (typeof remaining === "number" && remaining <= 0) {
      return {
        status: 429,
        error: customLimitMessage || "Daily refinement allowance reached. Resets at midnight UTC.",
      };
    }
  } else if (operation === "voice_analysis") {
    if (usage.features?.voiceStudio === false || usage.limits?.voice_analysis?.disabled) {
      return { status: 403, error: "Voice analysis is disabled for this account." };
    }
    const remaining = usage.limits?.voice_analysis?.remaining;
    if (typeof remaining === "number" && remaining <= 0) {
      return {
        status: 429,
        error: customLimitMessage || "Daily voice analysis allowance reached. Resets at midnight UTC.",
      };
    }
  }
  return null;
}

async function fetchAndCacheUsage(apiBase, token, profile = {}) {
  const dedupeKey = `${apiBase}|${token || "guest"}`;
  if (inFlightUsageRequests.has(dedupeKey)) {
    return inFlightUsageRequests.get(dedupeKey);
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const task = (async () => {
    const res = await fetch(`${apiBase}/api/usage`, { method: "GET", headers });

    if (res.status === 401 || res.status === 403) {
      await chrome.storage?.local?.remove?.([
        "clerk_token",
        "authToken",
        "token",
        "user_email",
        "user_name",
        "user_image_url",
        "cachedUsage",
      ])?.catch?.(() => {});
      const errData = await res.json().catch(() => ({}));
      const err = new Error(apiErrorMessage(errData, `Session expired (${res.status})`));
      err.authError = true;
      throw err;
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(apiErrorMessage(errData, `Failed to fetch usage (${res.status})`));
    }

    const data = await res.json();
    const usage = withProfileUsage(data, profile);
    await cacheUsageSnapshot(token, usage, profile);
    return usage;
  })().finally(() => {
    inFlightUsageRequests.delete(dedupeKey);
  });

  inFlightUsageRequests.set(dedupeKey, task);
  return task;
}

function enableSidePanelOnActionClick() {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true })?.catch?.(() => {});
}
enableSidePanelOnActionClick();
chrome.runtime.onInstalled.addListener(enableSidePanelOnActionClick);

const DEFAULT_API_BASE_URL =
  typeof __API_BASE_URL__ !== "undefined" && __API_BASE_URL__
    ? __API_BASE_URL__
    : "http://localhost:8787";
const DEFAULT_WEB_APP_ORIGIN =
  typeof __WEB_APP_ORIGIN__ !== "undefined" && __WEB_APP_ORIGIN__
    ? __WEB_APP_ORIGIN__
    : "http://localhost:3000";

async function getApiConfig() {
  const data = await chrome.storage.local.get([
    "clerk_token",
    "authToken",
    "token",
  ]);
  const token = data.clerk_token || data.authToken || data.token || "";
  const apiBase = DEFAULT_API_BASE_URL.replace(/\/$/, "");
  return {
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    apiBase,
    hasToken: Boolean(token),
  };
}

let activeDraftController = null;
const inlineControllers = new Map();

function beginInlineRequest(requestId, timeoutMs = 90_000) {
  const Abort = globalThis.AbortController;
  if (!Abort) {
    return {
      signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(timeoutMs) : undefined,
      finish() {},
    };
  }
  const key = requestId || `inline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const prev = inlineControllers.get(key);
  if (prev) prev.abort("replaced");
  const controller = new Abort();
  inlineControllers.set(key, controller);
  const timer = typeof setTimeout === "function"
    ? setTimeout(() => controller.abort("timeout"), timeoutMs)
    : null;
  return {
    signal: controller.signal,
    finish() {
      if (timer !== null && typeof clearTimeout === "function") clearTimeout(timer);
      if (inlineControllers.get(key) === controller) inlineControllers.delete(key);
    },
  };
}

function beginDraftRequest(inline = false, requestId = null) {
  if (inline) return beginInlineRequest(requestId, 90_000);
  const Abort = globalThis.AbortController;
  if (!Abort) return { signal: undefined, finish() {} };
  activeDraftController?.abort("replaced");
  const controller = new Abort();
  const timer = typeof setTimeout === "function"
    ? setTimeout(() => controller.abort("timeout"), 90_000)
    : null;
  activeDraftController = controller;
  return {
    signal: controller.signal,
    finish() {
      if (timer !== null && typeof clearTimeout === "function") clearTimeout(timer);
      if (activeDraftController === controller) activeDraftController = null;
    },
  };
}

function draftFailure(error, signal) {
  if (signal?.aborted && (signal.reason === "replaced" || signal.reason === "cancelled")) {
    return { cancelled: true };
  }
  if (signal?.aborted && signal.reason === "timeout") {
    return { error: "OneReply took too long to answer. Try again." };
  }
  throw error;
}

function makeStatusError(message, status) {
  const err = new Error(message);
  if (typeof status === "number") err.status = status;
  return err;
}

async function hydrateInlinePreferences(payload) {
  const data = await chrome.storage.local.get(["oneReplyDials", "dials", "cachedUsage"]);
  const saved = data.oneReplyDials || data.dials || {};
  if ("mode" in payload) {
    payload.mode = saved.mode ?? (saved.tone ? "manual" : "auto");
  }
  for (const key of ["tone", "style", "length", "tactic", "pitch", "allowEmoji", "useMyVoice", "algoMode", "humanTone", "contextAware", "liveWeb"]) {
    if (key in payload && typeof saved[key] === typeof payload[key]) {
      payload[key] = saved[key];
    }
  }
  if ("humanTone" in payload) {
    payload.humanTone = saved.humanTone ?? saved.features?.human ?? true;
  }
  if ("contextAware" in payload) {
    payload.contextAware = (saved.contextAware ?? saved.features?.context) !== false;
    if (!payload.contextAware) payload.threadComments = [];
  }
  if ("liveWeb" in payload && data.cachedUsage?.usage?.features?.liveWebSearch === false) {
    payload.liveWeb = false;
  }
  return payload;
}

// Restrict the entire area, including existing sessions from older installs.
const storageReady = (async () => {
  const local = chrome.storage.local;
  await local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  const old = await local.get(["clerk_token", "authToken", "token"]);
  if (old.authToken || old.token) {
    if (!old.clerk_token) await local.set({ clerk_token: old.authToken || old.token });
    await local.remove(["authToken", "token"]);
  }
  return true;
})().catch(() => false);

async function contentSettings() {
  const data = await chrome.storage.local.get(["oneReplyDials", "dials", "oneReplyShowInline"]);
  const saved = data.oneReplyDials || data.dials;
  return {
    showInline: data.oneReplyShowInline !== false,
    contextAware: (saved?.contextAware ?? saved?.features?.context) !== false,
  };
}

chrome.storage.onChanged?.addListener(async (changes, area) => {
  if (area !== "local" || !(changes.oneReplyDials || changes.dials || changes.oneReplyShowInline)) return;
  const tabs = await chrome.tabs.query({ url: ["https://x.com/*", "https://twitter.com/*"] });
  for (const tab of tabs) {
    if (tab.id) chrome.tabs.sendMessage(tab.id, { type: "CONTENT_SETTINGS_CHANGED" }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "GET_CONTENT_SETTINGS") {
    contentSettings().then(sendResponse, () => sendResponse(null));
    return true;
  }
  if (["SYNC_CLERK_TOKEN", "CLEAR_ONEREPLY_LOCAL_DATA"].includes(message?.type)) {
    if (!sender.url?.startsWith(DEFAULT_WEB_APP_ORIGIN + "/") || sender.frameId !== 0) {
      sendResponse({ success: false });
      return;
    }
  }
  if (message?.type === "SAVE_MANUAL_TOKEN" && sender.url !== chrome.runtime.getURL("sidepanel.html")) {
    sendResponse({ success: false });
    return;
  }
  if (message?.type === "REFRESH_PREFERENCES") {
    (async () => {
      try {
        const { headers, apiBase, hasToken } = await getApiConfig();
        if (!hasToken) throw new Error("Sign in required");
        const response = await fetch(`${apiBase}/api/preferences`, { headers });
        if (!response.ok) throw new Error("Preference refresh failed");
        const preferences = await response.json();
        await chrome.storage.local.set({ oneReplyDials: preferences });
        await chrome.storage.local.remove("pendingPreferences");
        chrome.runtime.sendMessage({ type: "PREFERENCES_UPDATED", preferences }).catch(() => {});
        sendResponse({ success: true });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
    })();
    return true;
  }
  if (message?.type === "CLEAR_ONEREPLY_LOCAL_DATA") {
    latestPost = null;
    // Finish any legacy writes before clearing, even when setup failed.
    storageReady.then(() => {
      chrome.storage.local.clear(() => sendResponse({ success: !chrome.runtime.lastError }));
    });
    return true;
  }

  if (message?.type === "SYNC_CLERK_TOKEN" && message.token) {
    (async () => {
      try {
        if (!await storageReady) throw new Error("Secure storage unavailable");
        if (message.apiBase && message.apiBase.replace(/\/$/, "") !== DEFAULT_API_BASE_URL.replace(/\/$/, "")) {
          throw new Error("Dashboard and extension use different API servers. Rebuild the extension with the dashboard API URL.");
        }
        const response = await fetch(`${DEFAULT_API_BASE_URL.replace(/\/$/, "")}/api/usage`, {
          headers: { Authorization: `Bearer ${message.token}`, Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`Could not verify session with extension API (${response.status}).`);
        const usageData = await response.json().catch(() => null);
        const profile = {
          user_email: message.userEmail || "",
          user_name: message.userName || "",
          user_image_url: message.userImageUrl || "",
        };
        const cachedUsage = usageData
          ? {
              accountId: getTokenAccountId(message.token),
              usage: withProfileUsage(usageData, profile),
              updatedAt: Date.now(),
            }
          : null;
        await chrome.storage.local.set({
          clerk_token: message.token,
          user_email: profile.user_email, user_name: profile.user_name, user_image_url: profile.user_image_url,
          ...(cachedUsage ? { cachedUsage } : {}),
        });
        sendResponse({ success: true });
      } catch (error) {
        sendResponse({ success: false, error: error.message || "Could not connect to extension API." });
      }
    })();
    return true;
  }

  if (message?.type === "OPEN_INLINE_REPLY" && sender.tab?.id) {
    // Pre-warm usage cache while Chrome opens the side panel so the UI renders immediately.
    (async () => {
      try {
        const stored = await chrome.storage?.local?.get?.([
          "clerk_token",
          "authToken",
          "token",
          "user_email",
          "user_name",
          "user_image_url",
          "cachedUsage",
        ]);
        const token = stored?.clerk_token || stored?.authToken || stored?.token || "";
        const accountId = getTokenAccountId(token);
        const ageMs = Date.now() - (stored?.cachedUsage?.updatedAt || 0);
        if (!stored?.cachedUsage || stored.cachedUsage.accountId !== accountId || ageMs > 15_000) {
          await fetchAndCacheUsage(DEFAULT_API_BASE_URL.replace(/\/$/, ""), token, stored || {});
        }
      } catch { /* Side panel handles retries cleanly. */ }
    })();

    chrome.sidePanel.open({ tabId: sender.tab.id }).then(
      () => sendResponse({ success: true }),
      (error) => sendResponse({ success: false, error: error.message }),
    );
    return true;
  }

  if (message?.type === "CANCEL_DRAFT") {
    activeDraftController?.abort("replaced");
    sendResponse({ cancelled: true });
    return;
  }

  if (message?.type === "CANCEL_INLINE_REQUEST") {
    const controller = message.requestId ? inlineControllers.get(message.requestId) : null;
    if (controller) {
      controller.abort("cancelled");
      inlineControllers.delete(message.requestId);
    }
    sendResponse({ cancelled: Boolean(controller) });
    return;
  }

  if (message?.type === "POST_CONTEXT") {
    latestPost = {
      tabId: sender.tab?.id || null,
      url: sender.tab?.url || "",
      post: message.post || null,
      updatedAt: Date.now(),
    };
    return;
  }

  if (message?.type === "GET_CACHED_POST") {
    const match = latestPost && latestPost.tabId === message.tabId && Date.now() - latestPost.updatedAt < 60_000
      ? latestPost.post
      : null;
    sendResponse({ post: match });
    return;
  }

  if (
    ![
      "REPLY_MEMORY",
      "REPLY_FEEDBACK",
      "ANALYZE_VOICE",
      "GENERATE_REPLY",
      "REFINE_REPLY",
      "ENHANCE_DRAFT",
      "GET_USAGE",
      "SAVE_MANUAL_TOKEN",
      "SYNC_PREFERENCES",
      "SYNC_VOICE",
    ].includes(message?.type)
  ) {
    return;
  }

  (async () => {
    const { headers, apiBase } = await getApiConfig();

    if (message.type === "REPLY_MEMORY") {
      const { method, id, preference, enabled, learnFromNotes } = message;
      const fromPanel = sender.url === chrome.runtime.getURL("sidepanel.html");
      const validId = id === undefined || (typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id));
      if (!fromPanel || !validId || !["GET", "POST", "PUT", "DELETE"].includes(method)) {
        sendResponse({ error: "Invalid Reply Memory request." });
        return;
      }
      const suffix = id ? `/preferences/${id}` : method === "POST" ? "/preferences" : "";
      const body = method === "POST" || method === "PUT"
        ? JSON.stringify(id || method === "POST" ? { preference } : { enabled, learnFromNotes })
        : undefined;
      const response = await fetch(`${apiBase}/api/reply-memory${suffix}`, {
        headers, method, body, signal: AbortSignal.timeout(10000),
      });
      const result = await response.json();
      sendResponse(response.ok ? result : { error: typeof result.error === "string" ? result.error : "Reply Memory unavailable." });
      return;
    }

    if (message.type === "REPLY_FEEDBACK") {
      const { outputId, method, body } = message;
      if (typeof outputId !== "string" || !outputId || outputId.length > 256 ||
          !["GET", "PUT", "DELETE"].includes(method)) {
        sendResponse({ error: "Invalid feedback request." });
        return;
      }
      const response = await fetch(`${apiBase}/api/reply-feedback/${encodeURIComponent(outputId)}`, {
        headers, method,
        body: method === "PUT" ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10000),
      });
      sendResponse(response.ok ? await response.json() : { error: "Feedback unavailable." });
      return;
    }

    // 1. Analyze Voice Profile (Voice Studio)
    if (message.type === "ANALYZE_VOICE") {
      const blocked = await getExhaustedQuotaError("voice_analysis");
      if (blocked) {
        throw new Error(blocked.error);
      }
      // Keep the full batch within the API payload limit, even for long X articles.
      const excerpt = value => {
        const text = String(value || "").trim();
        return text.length > 1000 ? text.slice(0, 700) + " … " + text.slice(-297) : text;
      };
      const posts = (message.posts || [])
        .map(p => excerpt(typeof p === "string" ? p : p?.text))
        .filter(Boolean).slice(0, 40);
      const replies = (message.replies || [])
        .map(r => {
          const text = excerpt(typeof r === "string" ? r : r?.text);
          return text && r?.reactingToMedia ? `[Reacting to visual media/image]: ${text}` : text;
        })
        .filter(Boolean).slice(0, 100);
      const notes = typeof message.notes === "string" ? message.notes.slice(0, 5000) : "";

      let res;
      try {
        res = await fetch(`${apiBase}/api/voice/analyze`, {
          method: "POST",
          headers,
          body: JSON.stringify({ posts, replies, notes, includeReplyMemory: message.includeReplyMemory === true }),
          signal: AbortSignal.timeout(120_000),
        });
      } catch (error) {
        if (error?.name === "TimeoutError") throw new Error("Voice analysis is taking too long. Please retry; your saved samples are still here.");
        throw new Error("Could not connect to the OneReply API. Check that the backend is running and retry.");
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 429 && typeof err.currentVoiceCount === "number") {
          const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
          const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
          await patchCachedOperationQuota(activeToken, "voice_analysis", 0, err);
        }
        const messages = {
          400: "Check your samples and notes, then try again.",
          401: "Your OneReply session expired. Sign in again, then retry.",
          403: "Voice analysis is disabled for this account.",
          409: "A profile build is already in progress. Wait for it to finish.",
          413: "The samples are too large. Shorten long examples and retry.",
          429: "Too many requests. Try again shortly.",
        };
        const message = res.status >= 500
          ? "We couldn't build your profile this time. Your samples and previous profile are unchanged. Try again in a few minutes."
          : apiErrorMessage(err, messages[res.status] || "Couldn't build your voice profile. Please retry.");
        throw new Error(message);
      }

      const data = await res.json();
      sendResponse({ profile: data.profile, reasoning: data.reasoning, replyMemoryCount: data.replyMemoryCount });
      return;
    }

    if (message.type === "ENHANCE_DRAFT") {
      const blocked = await getExhaustedQuotaError("generation", "Daily AI action allowance reached. Resets at midnight UTC.");
      if (blocked) {
        sendResponse({ error: blocked.error, status: blocked.status });
        return;
      }
      const req = beginInlineRequest(message.requestId, 20_000);
      let res;
      try {
        res = await fetch(`${apiBase}/api/enhance`, {
          method: "POST", headers: { ...headers, "Idempotency-Key": message.requestId },
          body: JSON.stringify({
            draft: message.draft, post: message.post || null, references: message.references,
            // Older API versions understand grammar and ignore the source hint.
            ...(message.action === "polish" ? { action: "grammar", inlineDraft: true } : { action: message.action }),
            ...(message.instruction ? { instruction: String(message.instruction).slice(0, 500) } : {}),
            ...(Array.isArray(message.previousDrafts) && message.previousDrafts.length
              ? { previousDrafts: message.previousDrafts.slice(-5) }
              : {}),
          }),
          signal: req.signal,
        });
      } catch (error) {
        sendResponse(draftFailure(error, req.signal));
        return;
      } finally {
        req.finish();
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.noChange) {
        sendResponse({ noChange: true, message: data.message });
        return;
      }
      if (!res.ok) {
        if (res.status === 429) {
          const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
          const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
          await patchCachedOperationQuota(activeToken, "generation", 0, data);
        }
        if (res.status === 429 || res.status === 403) chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
        const error = res.status === 401 ? "Sign in to OneReply to enhance your draft." : apiErrorMessage(data, "Could not enhance this draft. Try again.");
        sendResponse({ error, status: res.status });
        return;
      }
      if (data?.usage) {
        const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
        const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
        patchCachedGenerationUsage(activeToken, data.usage).catch(() => {});
      }
      chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
      sendResponse({ text: data.text, outputId: data.outputId, usage: data.usage });
      return;
    }

    const buildMediaFields = (msg) => {
      const incomingUrls = Array.isArray(msg.imageUrls)
        ? msg.imageUrls.filter((u) => typeof u === "string" && u)
        : [];
      const legacyImages = Array.isArray(msg.images)
        ? msg.images.filter((u) => typeof u === "string" && u)
        : [];
      const mergedImages = [];
      for (const candidate of [msg.imageUrl, ...incomingUrls, ...legacyImages]) {
        if (typeof candidate === "string" && candidate && !mergedImages.includes(candidate)) {
          mergedImages.push(candidate);
          if (mergedImages.length >= 3) break;
        }
      }
      return {
        postId: typeof msg.postId === "string" && msg.postId ? msg.postId : null,
        postUrl: typeof msg.postUrl === "string" && msg.postUrl ? msg.postUrl : null,
        postTimestamp: typeof msg.postTimestamp === "string" && msg.postTimestamp ? msg.postTimestamp : null,
        imageUrl: mergedImages[0] || null,
        imageUrls: mergedImages,
        videoUrl: typeof msg.videoUrl === "string" && msg.videoUrl ? msg.videoUrl : null,
        videoTranscript: typeof msg.videoTranscript === "string" && msg.videoTranscript ? msg.videoTranscript : null,
        videoDurationSec: typeof msg.videoDurationSec === "number" ? msg.videoDurationSec : null,
        liveWeb: Boolean(msg.liveWeb),
      };
    };

    // 2. Generate Reply Draft
    if (message.type === "GENERATE_REPLY") {
      const blocked = await getExhaustedQuotaError("generation");
      if (blocked) {
        throw makeStatusError(blocked.error, blocked.status);
      }

      const payload = {
        post: message.post || "",
        postAuthor: message.postAuthor,
        authorHandle: message.authorHandle,
        cardContext: message.cardContext || null,
        quoteContext: message.quoteContext || null,
        parentContext: message.parentContext || null,
        linkUrl: message.linkUrl || null,
        linkDomain: message.linkDomain || null,
        cardTitle: message.cardTitle || null,
        hasLink: Boolean(message.hasLink),
        hasImage: Boolean(message.hasImage),
        hasVideo: Boolean(message.hasVideo),
        isGif: Boolean(message.isGif),
        imageAlt: message.imageAlt || null,
        ...buildMediaFields(message),
        take: message.take || "",
        takeIsInstruction: Boolean(message.inline && message.take),
        mode: message.mode === "manual" ? "manual" : "auto",
        tone: message.tone || "Friendly",
        style: message.style || "Plain",
        length: message.length || "Short",
        allowEmoji: message.allowEmoji !== false,
        useMyVoice: message.useMyVoice !== false,
        tactic: message.tactic || "auto",
        pitch: message.pitch || "off",
        spin: message.spin || "steady",
        algoMode: Boolean(message.algoMode),
        humanTone: Boolean(message.humanTone),
        contextAware: message.contextAware !== false,
        threadComments: Array.isArray(message.threadComments) ? message.threadComments : [],
        previousDrafts: Array.isArray(message.previousDrafts) ? message.previousDrafts : [],
      };

      // Preferences stay in the trusted worker, outside the X page.
      if (message.inline) {
        await hydrateInlinePreferences(payload);
      }

      const draft = beginDraftRequest(message.inline, message.requestId);
      let res;
      try {
        res = await fetch(`${apiBase}/api/generate`, {
          method: "POST",
          headers: { ...headers, "Idempotency-Key": message.requestId || `draft-${Date.now()}` },
          body: JSON.stringify(payload),
          signal: draft.signal,
        });
      } catch (error) {
        sendResponse(draftFailure(error, draft.signal));
        return;
      } finally {
        draft.finish();
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          throw makeStatusError("Please sign in to OneReply to draft replies.", 401);
        }
        if (res.status === 429) {
          const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
          const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
          await patchCachedOperationQuota(activeToken, "generation", 0, errData);
          chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
          throw makeStatusError(apiErrorMessage(errData, "Daily generation allowance reached. Resets at midnight UTC."), 429);
        }
        if (res.status === 403) chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
        throw makeStatusError(apiErrorMessage(errData, `Generation failed (${res.status})`), res.status);
      }

      const data = await res.json();
      if (data?.usage) {
        const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
        const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
        patchCachedGenerationUsage(activeToken, data.usage).catch(() => {});
      }
      if (message.inline) {
        chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
      }
      sendResponse({
        text: data.text,
        outputId: data.outputId,
        takeaway: data.takeaway,
        intent: data.intent,
        mood: data.mood,
        fit: data.fit,
        vibe: data.vibe,
        freshness: data.freshness,
        reasoning: data.reasoning || "",
        provider: data.provider,
        usage: data.usage || null,
      });
      return;
    }

    // 3. Refine Draft Action
    if (message.type === "REFINE_REPLY") {
      const blocked = await getExhaustedQuotaError("refine");
      if (blocked) {
        throw makeStatusError(blocked.error, blocked.status);
      }

      const payload = {
        draft: message.draft || "",
        action: message.action || "punchier",
        post: message.post || "",
        postAuthor: message.postAuthor,
        authorHandle: message.authorHandle,
        cardContext: message.cardContext || null,
        quoteContext: message.quoteContext || null,
        parentContext: message.parentContext || null,
        linkUrl: message.linkUrl || null,
        linkDomain: message.linkDomain || null,
        cardTitle: message.cardTitle || null,
        hasLink: Boolean(message.hasLink),
        hasImage: Boolean(message.hasImage),
        hasVideo: Boolean(message.hasVideo),
        isGif: Boolean(message.isGif),
        imageAlt: message.imageAlt || null,
        ...buildMediaFields(message),
        take: message.take || "",
        length: message.length || "Short",
        allowEmoji: message.allowEmoji !== false,
        useMyVoice: message.useMyVoice !== false,
        algoMode: Boolean(message.algoMode),
        humanTone: Boolean(message.humanTone),
        contextAware: message.contextAware !== false,
        threadComments: Array.isArray(message.threadComments) ? message.threadComments : [],
        previousDrafts: Array.isArray(message.previousDrafts) ? message.previousDrafts : [],
      };

      if (message.inline) {
        await hydrateInlinePreferences(payload);
      }

      const draft = beginDraftRequest(message.inline, message.requestId);
      let res;
      try {
        res = await fetch(`${apiBase}/api/refine`, {
          method: "POST",
          headers: { ...headers, "Idempotency-Key": message.requestId || `draft-${Date.now()}` },
          body: JSON.stringify(payload),
          signal: draft.signal,
        });
      } catch (error) {
        sendResponse(draftFailure(error, draft.signal));
        return;
      } finally {
        draft.finish();
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          throw makeStatusError("Please sign in to OneReply to refine replies.", 401);
        }
        if (res.status === 429) {
          const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
          const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
          await patchCachedOperationQuota(activeToken, "refine", 0, errData);
          chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
          throw makeStatusError(apiErrorMessage(errData, "Daily refinement allowance reached. Resets at midnight UTC."), 429);
        }
        if (res.status === 403) chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
        throw makeStatusError(apiErrorMessage(errData, `Refinement failed (${res.status})`), res.status);
      }

      const data = await res.json();
      if (data?.usage && typeof data.usage.remaining === "number") {
        const stored = await chrome.storage?.local?.get?.(["clerk_token", "authToken", "token"])?.catch?.(() => ({}));
        const activeToken = stored?.clerk_token || stored?.authToken || stored?.token || "";
        patchCachedOperationQuota(activeToken, "refine", data.usage.remaining, data.usage).catch(() => {});
      }
      if (message.inline) {
        chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
      }
      sendResponse({
        text: data.text,
        outputId: data.outputId,
        intent: data.intent,
        freshness: data.freshness,
        reasoning: data.reasoning || "",
        provider: data.provider,
        usage: data.usage || null,
      });
      return;
    }

    // 4a. Validate & Save Manual Token
    if (message.type === "SAVE_MANUAL_TOKEN") {
      const rawToken = String(message.token || "").trim();
      const payload = parseTokenPayload(rawToken);
      if (!rawToken || !payload || !payload.sub) {
        sendResponse({ success: false, error: "Invalid token format. Copy the token from your Dashboard." });
        return;
      }
      const nowSec = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < nowSec) {
        sendResponse({ success: false, error: "This token has expired. Copy a fresh token from your Dashboard." });
        return;
      }

      const tokenHeaders = {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${rawToken}`,
      };

      try {
        if (!await storageReady) throw new Error("Secure storage unavailable");
        const verifyRes = await fetch(`${apiBase}/api/usage`, {
          method: "GET",
          headers: tokenHeaders,
        });

        if (!verifyRes.ok) {
          const errData = await verifyRes.json().catch(() => ({}));
          sendResponse({
            success: false,
            error: apiErrorMessage(errData, "Token rejected by server. Please sign in again on the Dashboard."),
          });
          return;
        }

        const usageData = await verifyRes.json();
        const emailFromToken = usageData?.userEmail || payload.email || "";
        const cachedUsage = usageData
          ? {
              accountId: getTokenAccountId(rawToken),
              usage: withProfileUsage(usageData, { user_email: emailFromToken }),
              updatedAt: Date.now(),
            }
          : null;
        await chrome.storage.local.set({
          clerk_token: rawToken,
          ...(emailFromToken ? { user_email: emailFromToken } : {}),
          ...(cachedUsage ? { cachedUsage } : {}),
        });
        sendResponse({ success: true, usage: usageData, offline: false });
        return;
      } catch {
        sendResponse({ success: false, error: "Could not verify or securely save your session. Try again." });
        return;
      }
    }

    // 4. Get Daily Usage
    if (message.type === "GET_USAGE") {
      const storedProfile = await chrome.storage.local.get([
        "clerk_token",
        "authToken",
        "token",
        "user_email",
        "user_name",
        "user_image_url",
      ]);
      const activeToken = storedProfile.clerk_token || storedProfile.authToken || storedProfile.token || "";
      const usage = await fetchAndCacheUsage(apiBase, activeToken, storedProfile);
      sendResponse({ success: true, usage });
      return;
    }

    // 5. Sync Preferences (GET or PUT)
    if (message.type === "SYNC_PREFERENCES") {
      const method = message.action === "save" ? "PUT" : "GET";
      const fetchOpts = {
        method,
        headers,
        ...(method === "PUT" && message.preferences
          ? { body: JSON.stringify(message.preferences) }
          : {}),
      };

      const res = await fetch(`${apiBase}/api/preferences`, fetchOpts);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(apiErrorMessage(errData, `Preferences sync failed (${res.status})`));
      }

      const data = await res.json();
      if (method === "PUT") {
        const tabs = await chrome.tabs.query({});
        const allowedOrigins = new Set([DEFAULT_WEB_APP_ORIGIN]);
        for (const tab of tabs) {
          try {
            if (tab.id && allowedOrigins.has(new URL(tab.url).origin)) {
              chrome.tabs.sendMessage(tab.id, { type: "ONEREPLY_PREFERENCES_SAVED", preferences: data.preferences }).catch(() => {});
            }
          } catch { /* Ignore tabs without an accessible URL. */ }
        }
      }
      sendResponse({ success: true, data });
      return;
    }

    // 6. Sync Voice Profile (GET or PUT)
    if (message.type === "SYNC_VOICE") {
      const method = message.action === "save" ? "PUT" : "GET";
      const fetchOpts = {
        method,
        headers,
        ...(method === "PUT"
          ? {
              body: JSON.stringify({
                profileMarkdown: message.profileMarkdown || "",
                customGuidance: message.customGuidance || "",
              }),
            }
          : {}),
      };

      const res = await fetch(`${apiBase}/api/voice`, fetchOpts);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(apiErrorMessage(errData, `Voice sync failed (${res.status})`));
      }

      const data = await res.json();
      if (method === "PUT") {
        const tabs = await chrome.tabs.query({});
        const origins = new Set([DEFAULT_WEB_APP_ORIGIN]);
        for (const tab of tabs) {
          try {
            if (tab.id && origins.has(new URL(tab.url).origin)) {
              chrome.tabs.sendMessage(tab.id, { type: "ONEREPLY_VOICE_SAVED" }).catch(() => {});
            }
          } catch { /* Ignore inaccessible tabs. */ }
        }
      }
      sendResponse({ success: true, data });
      return;
    }
  })().catch((error) => {
    let msg = error?.message || "AI request failed.";
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      msg = "OneReply took too long to answer. Try again.";
    } else if (/fetch failed|failed to fetch|networkerror/i.test(msg)) {
      msg = "Could not connect to the OneReply API. Check that the backend is running and retry.";
    }
    sendResponse({
      error: msg,
      ...(typeof error?.status === "number" ? { status: error.status } : {}),
      ...(error?.authError ? { authError: true } : {}),
    });
  });

  return true;
});
