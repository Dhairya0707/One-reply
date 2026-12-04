let latestPost = null;

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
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
    const pageUrl = sender.url || "";
    let senderOrigin = "";
    try { senderOrigin = new URL(pageUrl).origin; } catch {}
    const allowedOrigins = new Set([DEFAULT_WEB_APP_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"]);
    if (!allowedOrigins.has(senderOrigin)) {
      sendResponse({ success: false });
      return;
    }
    latestPost = null;
    chrome.storage.local.clear(() => sendResponse({ success: !chrome.runtime.lastError }));
    return true;
  }

  if (message?.type === "SYNC_CLERK_TOKEN" && message.token) {
    (async () => {
      try {
        if (message.apiBase && message.apiBase.replace(/\/$/, "") !== DEFAULT_API_BASE_URL.replace(/\/$/, "")) {
          throw new Error("Dashboard and extension use different API servers. Rebuild the extension with the dashboard API URL.");
        }
        const response = await fetch(`${DEFAULT_API_BASE_URL.replace(/\/$/, "")}/api/usage`, {
          headers: { Authorization: `Bearer ${message.token}`, Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`Could not verify session with extension API (${response.status}).`);
        await chrome.storage.local.set({
          clerk_token: message.token, authToken: message.token,
          user_email: message.userEmail || "", user_name: message.userName || "", user_image_url: message.userImageUrl || "",
        });
        sendResponse({ success: true });
      } catch (error) {
        sendResponse({ success: false, error: error.message || "Could not connect to extension API." });
      }
    })();
    return true;
  }

  if (message?.type === "OPEN_INLINE_REPLY" && sender.tab?.id) {
    chrome.sidePanel.open({ tabId: sender.tab.id }).then(
      () => sendResponse({ success: true }),
      (error) => sendResponse({ success: false, error: error.message }),
    );
    return true;
  }

  if (message?.type === "POST_CONTEXT") {
    latestPost = message.post || null;
    return;
  }

function parseTokenPayload(token) {
  try {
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

  if (
    ![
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

    // 1. Analyze Voice Profile (Voice Studio)
    if (message.type === "ANALYZE_VOICE") {
      const posts = (message.posts || [])
        .map((p) => (typeof p === "string" ? p : p?.text || "").trim())
        .filter(Boolean);

      const replies = (message.replies || [])
        .map((r) => {
          if (typeof r === "string") return r.trim();
          const txt = (r?.text || "").trim();
          return r?.reactingToMedia ? `[Reacting to visual media/image]: ${txt}` : txt;
        })
        .filter(Boolean);
      const notes = typeof message.notes === "string" ? message.notes.slice(0, 5000) : "";

      let res;
      try {
        res = await fetch(`${apiBase}/api/voice/analyze`, {
          method: "POST",
          headers,
          body: JSON.stringify({ posts, replies, notes }),
          signal: AbortSignal.timeout(120_000),
        });
      } catch (error) {
        if (error?.name === "TimeoutError") throw new Error("Voice analysis is taking too long. Please retry; your saved samples are still here.");
        throw new Error("Could not connect to the OneReply API. Check that the backend is running and retry.");
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = res.status === 401
          ? "Your OneReply session expired. Sign in again, then retry voice synthesis."
          : res.status === 400
            ? "Some samples or notes are too long or exceed the allowed count. Review the 40 post / 50 reply limits and retry."
            : res.status === 403
              ? (err.error || "Voice analysis is disabled for this account.")
              : res.status === 429
                ? (err.error || "Daily voice analysis allowance reached. Resets at midnight UTC.")
          : res.status >= 500
              ? (err.error && err.error !== "Internal server error"
                  ? `Voice synthesis failed: ${err.error}`
                  : "Voice synthesis failed on the backend. Check that NVIDIA is configured and available, then retry.")
                : err.error || `Voice synthesis failed (${res.status}).`;
        throw new Error(message);
      }

      const data = await res.json();
      sendResponse({ profile: data.profile, reasoning: data.reasoning });
      return;
    }

    if (message.type === "ENHANCE_DRAFT") {
      const res = await fetch(`${apiBase}/api/enhance`, {
        method: "POST", headers: { ...headers, "Idempotency-Key": message.requestId },
        body: JSON.stringify({ draft: message.draft, action: message.action, post: message.post || null }),
        signal: AbortSignal.timeout(120_000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 429 || res.status === 403) chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
        const error = res.status === 401 ? "Sign in to OneReply to enhance your draft." : (data.error || "Could not enhance this draft. Try again.");
        sendResponse({ error, status: res.status });
        return;
      }
      chrome.runtime.sendMessage({ type: "ONEREPLY_USAGE_CHANGED" }).catch(() => {});
      sendResponse({ text: data.text, usage: data.usage });
      return;
    }

    // 2. Generate Reply Draft
    if (message.type === "GENERATE_REPLY") {
      const focalImage = message.imageUrl || (
        message.images && Array.isArray(message.images) && message.images.length > 0
          ? message.images[0]
          : null);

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
        imageUrl: focalImage,
        take: message.take || "",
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

      const res = await fetch(`${apiBase}/api/generate`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          throw new Error("Please sign in to OneReply to draft replies.");
        }
        if (res.status === 429) {
          throw new Error(errData.error || "Daily generation allowance reached. Resets at midnight UTC.");
        }
        throw new Error(errData.error || `Generation failed (${res.status})`);
      }

      const data = await res.json();
      sendResponse({
        text: data.text,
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
      const focalImage = message.imageUrl || (
        message.images && Array.isArray(message.images) && message.images.length > 0
          ? message.images[0]
          : null);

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
        imageUrl: focalImage,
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

      const res = await fetch(`${apiBase}/api/refine`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Refinement failed (${res.status})`);
      }

      const data = await res.json();
      sendResponse({
        text: data.text,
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
        const verifyRes = await fetch(`${apiBase}/api/usage`, {
          method: "GET",
          headers: tokenHeaders,
        });

        if (verifyRes.status === 401 || verifyRes.status === 403) {
          const errData = await verifyRes.json().catch(() => ({}));
          sendResponse({
            success: false,
            error: errData.error || "Token rejected by server. Please sign in again on the Dashboard.",
          });
          return;
        }

        const usageData = verifyRes.ok ? await verifyRes.json().catch(() => null) : null;
        const emailFromToken = usageData?.userEmail || payload.email || "";
        await chrome.storage.local.set({
          clerk_token: rawToken,
          authToken: rawToken,
          ...(emailFromToken ? { user_email: emailFromToken } : {}),
        });
        sendResponse({ success: true, usage: usageData, offline: false });
        return;
      } catch {
        // API server offline: allow saving structurally valid, non-expired token
        const emailFromToken = payload.email || "";
        await chrome.storage.local.set({
          clerk_token: rawToken,
          authToken: rawToken,
          ...(emailFromToken ? { user_email: emailFromToken } : {}),
        });
        sendResponse({ success: true, offline: true });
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

      try {
        const res = await fetch(`${apiBase}/api/usage`, {
          method: "GET",
          headers,
        });

        if (res.status === 401 || res.status === 403) {
          await chrome.storage.local.remove([
            "clerk_token",
            "authToken",
            "token",
            "user_email",
            "user_name",
            "user_image_url",
          ]);
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Session expired (${res.status})`);
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Failed to fetch usage (${res.status})`);
        }

        const data = await res.json();
        sendResponse({
          success: true,
          usage: {
            ...data,
            userEmail: data.userEmail || storedProfile.user_email || "",
            userName: data.userName || storedProfile.user_name || "",
            userImageUrl: data.userImageUrl || storedProfile.user_image_url || "",
          },
        });
        return;
      } catch (err) {
        // A token does not contain authoritative plan or usage information.
        // Preserve it on network failures and report the API as unavailable.
        throw err;
      }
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
        throw new Error(errData.error || `Preferences sync failed (${res.status})`);
      }

      const data = await res.json();
      if (method === "PUT") {
        const tabs = await chrome.tabs.query({});
        const allowedOrigins = new Set([DEFAULT_WEB_APP_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"]);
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
        throw new Error(errData.error || `Voice sync failed (${res.status})`);
      }

      const data = await res.json();
      if (method === "PUT") {
        const tabs = await chrome.tabs.query({});
        const origins = new Set([DEFAULT_WEB_APP_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"]);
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
    if (/fetch failed|failed to fetch|networkerror/i.test(msg)) {
      msg = "Could not connect to the OneReply API. Check that the backend is running and retry.";
    }
    sendResponse({ error: msg });
  });

  return true;
});
