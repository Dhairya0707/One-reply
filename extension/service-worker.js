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
    "api_base_url",
  ]);
  const token = data.clerk_token || data.authToken || data.token || "";
  const apiBase = data.api_base_url || DEFAULT_API_BASE_URL;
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
    chrome.storage.local.set(
      {
        clerk_token: message.token,
        authToken: message.token,
      },
      () => {
        sendResponse({ success: true });
      }
    );
    return true;
  }

  if (message?.type === "POST_CONTEXT") {
    latestPost = message.post || null;
    return;
  }

  if (
    ![
      "ANALYZE_VOICE",
      "GENERATE_REPLY",
      "REFINE_REPLY",
      "GET_USAGE",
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

      const res = await fetch(`${apiBase}/api/voice/analyze`, {
        method: "POST",
        headers,
        body: JSON.stringify({ posts, replies }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Voice analysis failed (${res.status})`);
      }

      const data = await res.json();
      sendResponse({ profile: data.profile, reasoning: data.reasoning });
      return;
    }

    // 2. Generate Reply Draft
    if (message.type === "GENERATE_REPLY") {
      const focalImage =
        message.images && Array.isArray(message.images) && message.images.length > 0
          ? message.images[0]
          : null;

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
      });
      return;
    }

    // 3. Refine Draft Action
    if (message.type === "REFINE_REPLY") {
      const focalImage =
        message.images && Array.isArray(message.images) && message.images.length > 0
          ? message.images[0]
          : null;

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
      });
      return;
    }

    // 4. Get Daily Usage
    if (message.type === "GET_USAGE") {
      const res = await fetch(`${apiBase}/api/usage`, {
        method: "GET",
        headers,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to fetch usage (${res.status})`);
      }

      const data = await res.json();
      sendResponse({ success: true, usage: data });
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
        throw new Error(errData.error || `Preferences sync failed (${res.status})`);
      }

      const data = await res.json();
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
      sendResponse({ success: true, data });
      return;
    }
  })().catch((error) => {
    let msg = error?.message || "AI request failed.";
    if (
      msg.includes("503") ||
      msg.includes("busy") ||
      msg.includes("Failed to fetch")
    ) {
      msg = "Backend API is momentarily busy — click Shape my reply to retry.";
    }
    sendResponse({ error: msg });
  });

  return true;
});
