const $ = (id) => document.getElementById(id);

let currentPost = null;
let currentPostId = null;
let lastDraftedPostId = null;
let previousDrafts = [];
let isScanningPosts = false;
let isScanningReplies = false;
let postsPreviewVisible = true;
let repliesPreviewVisible = true;
let postSampleIndex = 0;
let replySampleIndex = 0;

// UI State
let isPostExpanded = false;

// -------------------------------------------------------------
// Live Character Counter
// -------------------------------------------------------------
function updateCharCount() {
  const text = $("result")?.value || "";
  const len = text.length;
  const countEl = $("charCount");
  if (countEl) {
    countEl.textContent = `${len} / 280`;
    if (len > 280) {
      countEl.classList.add("over-limit");
    } else {
      countEl.classList.remove("over-limit");
    }
  }
}

$("result")?.addEventListener("input", updateCharCount);

// Global Keyboard Shortcut: ⌘↵ / Ctrl+↵ to Insert into active reply
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    const insertBtn = $("btnInsertReply");
    if (insertBtn && !insertBtn.disabled && $("result")?.value.trim()) {
      e.preventDefault();
      insertBtn.click();
    }
  }
});



// -------------------------------------------------------------
// View Navigation
// -------------------------------------------------------------
function showView(viewName) {
  if (viewName === "voice") {
    $("view-drafting").classList.add("hidden");
    $("view-voice").classList.remove("hidden");
    refreshVoiceStudio();
  } else {
    $("view-voice").classList.add("hidden");
    $("view-drafting").classList.remove("hidden");
    updateVoiceHeaderPill();
    refreshPost();
  }
}

$("btnVoiceStatus").onclick = () => showView("voice");
$("btnSetupVoiceCallout").onclick = () => showView("voice");
$("btnBackToReply").onclick = () => showView("drafting");

// -------------------------------------------------------------
// Voice Status Pill & Callout
// -------------------------------------------------------------
async function updateVoiceHeaderPill() {
  const data = await chrome.storage.local.get([
    "voiceProfile",
    "voiceProfileMarkdown",
  ]);
  const profileStr = (
    data.voiceProfile ||
    data.voiceProfileMarkdown ||
    ""
  ).trim();
  hasVoiceProfile = Boolean(profileStr);

  const statusPill = $("btnVoiceStatus");
  const statusTxt = $("txtVoiceStatus");
  const callout = $("voiceCallout");

  if (statusPill && statusTxt) {
    if (hasVoiceProfile) {
      statusPill.className = "voice-pill ready";
      statusTxt.textContent = "Voice ready";
    } else {
      statusPill.className = "voice-pill setup";
      statusTxt.textContent = "Set up voice";
    }
  }

  if (callout) {
    if (hasVoiceProfile) {
      callout.classList.add("hidden");
      callout.style.display = "none";
    } else {
      callout.classList.remove("hidden");
      callout.style.display = "flex";
    }
  }

  updateDialsSummary();
  return hasVoiceProfile;
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// Usage Quota Badge, Account Controls & Pip Mascot
// -------------------------------------------------------------
async function updateUsageBadge() {
  try {
    chrome.runtime.sendMessage({ type: "GET_USAGE" }, (res) => {
      const badge = $("usageBadge");
      const accountDot = $("accountDot");
      const accountName = $("accountName");
      const btnSignInHeader = $("btnSignInHeader");

      if (res?.success && res.usage) {
        const u = res.usage;
        const isGuest = Boolean(u.isGuest);
        const limit = u.limit || 20;
        const used = u.generationCount || 0;
        const remaining =
          typeof u.remaining === "number"
            ? u.remaining
            : Math.max(0, limit - used);
        const pct = Math.min(100, Math.round((used / limit) * 100));

        // 1. Header controls
        if (badge) {
          badge.textContent = `${remaining} left`;
          badge.style.display = "inline-flex";
          badge.classList.remove("badge-unauth");
          badge.title = `${used} / ${limit} used today (${u.plan || "free"} plan) · Resets at midnight UTC`;
        }

        if (accountDot) {
          accountDot.className = `account-dot ${isGuest ? "guest" : "active"}`;
        }

        if (accountName) {
          if (isGuest) {
            accountName.textContent = "Guest";
          } else if (u.userEmail) {
            accountName.textContent = u.userEmail.split("@")[0];
          } else {
            accountName.textContent = "Pro";
          }
        }

        if (btnSignInHeader) {
          if (isGuest) {
            btnSignInHeader.classList.remove("hidden");
          } else {
            btnSignInHeader.classList.add("hidden");
          }
        }

        // 2. Account Drawer fields
        if ($("drawerAccountAvatar")) {
          $("drawerAccountAvatar").className =
            `drawer-avatar-circle ${isGuest ? "guest" : ""}`;
          $("drawerAccountAvatar").textContent = isGuest
            ? "G"
            : u.userEmail
              ? u.userEmail[0].toUpperCase()
              : "P";
        }
        if ($("drawerAccountTitle")) {
          $("drawerAccountTitle").textContent = isGuest
            ? "Guest Mode (Local)"
            : u.userEmail || "Signed In";
        }
        if ($("drawerAccountPlan")) {
          $("drawerAccountPlan").textContent =
            `${(u.plan || "free").toUpperCase()} Plan · ${limit} drafts/day`;
        }
        if ($("drawerQuotaUsedText")) {
          $("drawerQuotaUsedText").textContent =
            `${used} / ${limit} drafts used`;
        }
        if ($("drawerQuotaRemainingText")) {
          $("drawerQuotaRemainingText").textContent = `${remaining} left`;
        }
        if ($("drawerQuotaBarFill")) {
          $("drawerQuotaBarFill").style.width = `${pct}%`;
        }
        if ($("btnSignOutAccount")) {
          $("btnSignOutAccount").style.display = isGuest ? "none" : "block";
        }
        if ($("btnOpenDashboardAccount")) {
          $("btnOpenDashboardAccount").textContent = isGuest
            ? "Sign In / Open Dashboard"
            : "Open Web Dashboard";
        }
      } else {
        // Locked / Sign In Required state
        if (badge) {
          badge.style.display = "none";
          badge.classList.add("badge-unauth");
        }
        if (accountDot) accountDot.className = "account-dot guest";
        if (accountName) accountName.textContent = "Guest";
        if (btnSignInHeader) btnSignInHeader.classList.remove("hidden");
        if ($("drawerAccountTitle"))
          $("drawerAccountTitle").textContent = "Sign In Required";
        if ($("drawerAccountPlan"))
          $("drawerAccountPlan").textContent = "Unlock 20 Free Drafts/Day";
      }
    });
  } catch {}
}

// Account Drawer Controls
$("btnAccountToggle")?.addEventListener("click", () => {
  const drawer = $("accountDrawer");
  if (drawer) {
    drawer.classList.toggle("collapsed");
  }
});

$("btnCloseAccount")?.addEventListener("click", () => {
  $("accountDrawer")?.classList.add("collapsed");
});

$("btnSignInHeader")?.addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/dashboard" });
});

$("btnOpenDashboardAccount")?.addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/dashboard" });
});

$("btnOpenDashboardAuth")?.addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/dashboard" });
});

$("btnPasteTokenAuth")?.addEventListener("click", () => {
  $("tokenInputContainer")?.classList.toggle("hidden");
});

$("btnSyncAccountSession")?.addEventListener("click", async () => {
  $("drawerAccountPlan").textContent = "Syncing with active tabs...";
  try {
    const tabs = await chrome.tabs.query({
      url: ["http://localhost:3000/*", "https://*.onereply.app/*"],
    });
    if (!tabs || tabs.length === 0) {
      chrome.tabs.create({ url: "http://localhost:3000/dashboard" });
      $("drawerAccountPlan").textContent = "Opening dashboard to sync...";
      return;
    }
    for (const t of tabs) {
      if (t.id) {
        chrome.tabs
          .sendMessage(t.id, { type: "TRIGGER_ONEREPLY_SYNC" })
          .catch(() => {});
      }
    }
    setTimeout(updateUsageBadge, 800);
  } catch {
    updateUsageBadge();
  }
});

$("btnSignOutAccount")?.addEventListener("click", async () => {
  await chrome.storage.local.remove(["clerk_token", "authToken", "token"]);
  $("accountDrawer")?.classList.add("collapsed");
  await updateUsageBadge();
});

$("btnToggleManualToken")?.addEventListener("click", () => {
  $("manualTokenBox")?.classList.toggle("hidden");
});

$("btnSaveDirectToken")?.addEventListener("click", async () => {
  const token = ($("txtDirectToken")?.value || "").trim();
  if (token) {
    await chrome.storage.local.set({ clerk_token: token, authToken: token });
    $("txtDirectToken").value = "";
    $("manualTokenBox")?.classList.add("hidden");
    await updateUsageBadge();
  }
});

$("headerPipMascot")?.addEventListener("click", () => {
  const pip = $("headerPipMascot");
  pip?.classList.add("reacting");
  setTimeout(() => pip?.classList.remove("reacting"), 1800);
});

// -------------------------------------------------------------
// Active Tab Communication Helper
// -------------------------------------------------------------
async function sendTabMessage(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["dist/content.js"],
      });
      await new Promise((resolve) => setTimeout(resolve, 150));
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      throw new Error("Cannot connect to X page. Please refresh the X tab.");
    }
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  return tab;
}

// State
let selectedStyle = "Plain";
let selectedTone = "Friendly";
let selectedLength = "Short";
let allowEmoji = true;
let useMyVoice = true;
let hasVoiceProfile = false;
let selectedTactic = "auto";
let selectedPitch = "off";
let selectedSpin = "steady";
let algoMode = false;
let humanTone = false; // Extra human tone (default: OFF, optional feature)
let contextAware = false; // Context awareness: thread comments & mood (default: OFF)
let userPoint = "";
let generationStartTime = 0;

const DIAL_SETTINGS_KEY = "oneReplyDials";

async function saveDialSettings() {
  await chrome.storage.local.set({
    [DIAL_SETTINGS_KEY]: {
      style: selectedStyle,
      tone: selectedTone,
      length: selectedLength,
      allowEmoji,
      useMyVoice,
      tactic: selectedTactic,
      pitch: selectedPitch,
      spin: selectedSpin,
      algoMode,
      humanTone,
      contextAware,
    },
  });
}

function syncDialsUIToState() {
  // 1. Style segments
  document.querySelectorAll("#styleSegments .segment-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.style === selectedStyle);
  });

  // 2. Select dropdowns
  const toneSelect = $("toneSelect");
  if (toneSelect) toneSelect.value = selectedTone;

  const tacticSelect = $("tacticSelect");
  if (tacticSelect) tacticSelect.value = selectedTactic;

  // 3. Length segments
  document.querySelectorAll("#lengthSegments .segment-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.length === selectedLength);
  });

  // 4. Voice profile toggle
  const btnVoice = $("btnToggleMyVoice");
  if (btnVoice) {
    btnVoice.classList.toggle("active", useMyVoice);
    btnVoice.setAttribute("aria-checked", String(useMyVoice));
  }
  const voiceVal = $("dialVoiceVal");
  if (voiceVal) {
    voiceVal.textContent = useMyVoice ? "on" : "off";
    voiceVal.className = `option-pill-badge ${useMyVoice ? "on" : "off"}`;
  }

  // 5. Emoji toggle
  const btnEmoji = $("btnToggleEmoji");
  if (btnEmoji) {
    btnEmoji.classList.toggle("active", allowEmoji);
    btnEmoji.setAttribute("aria-checked", String(allowEmoji));
  }
  const emojiVal = $("dialEmojiVal");
  if (emojiVal) {
    emojiVal.textContent = allowEmoji ? "on" : "off";
    emojiVal.className = `option-pill-badge ${allowEmoji ? "on" : "off"}`;
  }

  // 6. Algo Mode toggle
  const btnAlgo = $("btnToggleAlgo");
  if (btnAlgo) {
    btnAlgo.classList.toggle("active", algoMode);
    btnAlgo.setAttribute("aria-checked", String(algoMode));
  }
  const algoVal = $("dialAlgoVal");
  if (algoVal) {
    algoVal.textContent = algoMode ? "on" : "off";
    algoVal.className = `option-pill-badge ${algoMode ? "on" : "off"}`;
  }

  // 7. Pitch toggle
  const isPitchOn = selectedPitch !== "off";
  const btnPitch = $("btnDialPitch");
  if (btnPitch) {
    btnPitch.classList.toggle("active", isPitchOn);
    btnPitch.setAttribute("aria-checked", String(isPitchOn));
  }
  const pitchVal = $("dialPitchVal");
  if (pitchVal) {
    pitchVal.textContent = isPitchOn ? "soft" : "off";
    pitchVal.className = `option-pill-badge ${isPitchOn ? "on" : "off"}`;
  }

  // 8. Human Tone toggle (Anti-AI slop, default off)
  const btnHuman = $("btnToggleHumanTone");
  if (btnHuman) {
    btnHuman.classList.toggle("active", humanTone);
    btnHuman.setAttribute("aria-checked", String(humanTone));
  }
  const humanVal = $("dialHumanToneVal");
  if (humanVal) {
    humanVal.textContent = humanTone ? "on" : "off";
    humanVal.className = `option-pill-badge ${humanTone ? "on" : "off"}`;
  }

  // 9. Context Awareness toggle (Thread & room awareness, default on)
  const btnContext = $("btnToggleContextAware");
  if (btnContext) {
    btnContext.classList.toggle("active", contextAware);
    btnContext.setAttribute("aria-checked", String(contextAware));
  }
  const contextVal = $("dialContextAwareVal");
  if (contextVal) {
    contextVal.textContent = contextAware ? "on" : "off";
    contextVal.className = `option-pill-badge ${contextAware ? "on" : "off"}`;
  }
}

async function loadDialSettings() {
  const data = await chrome.storage.local.get([
    DIAL_SETTINGS_KEY,
    "voiceProfile",
    "voiceProfileMarkdown",
  ]);
  const profileStr = (
    data.voiceProfile ||
    data.voiceProfileMarkdown ||
    ""
  ).trim();
  hasVoiceProfile = Boolean(profileStr);

  const saved = data[DIAL_SETTINGS_KEY] || {};
  if (saved.style) selectedStyle = saved.style;
  if (saved.tone) selectedTone = saved.tone;
  if (saved.length) selectedLength = saved.length;
  if (typeof saved.allowEmoji === "boolean") allowEmoji = saved.allowEmoji;
  if (saved.tactic) selectedTactic = saved.tactic;
  if (saved.pitch) selectedPitch = saved.pitch;
  if (saved.spin) selectedSpin = saved.spin;
  if (typeof saved.algoMode === "boolean") algoMode = saved.algoMode;
  if (typeof saved.humanTone === "boolean") humanTone = saved.humanTone;
  if (typeof saved.contextAware === "boolean")
    contextAware = saved.contextAware;
  if (typeof saved.useMyVoice === "boolean") {
    useMyVoice = saved.useMyVoice;
  } else {
    useMyVoice = hasVoiceProfile;
  }

  syncDialsUIToState();
  updateDialsSummary();
}

function updateDialsSummary() {
  const summaryEl = $("dialsSummaryText");
  if (summaryEl) {
    const opts = [];
    if (useMyVoice && hasVoiceProfile) opts.push("Voice");
    if (!allowEmoji) opts.push("No emoji");
    if (algoMode) opts.push("Algo");
    if (humanTone) opts.push("Human");
    if (!contextAware) opts.push("Thread off");
    if (selectedPitch !== "off") opts.push("Pitch");
    const extra = opts.length > 0 ? ` · ${opts.join(", ")}` : "";
    summaryEl.textContent = `${selectedStyle}, ${selectedTone}, ${selectedLength}${extra}`;
  }
}

document.querySelectorAll("[data-settings-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const selected = tab.dataset.settingsTab;
    document.querySelectorAll("[data-settings-tab]").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll("[data-settings-group]").forEach((group) => {
      group.classList.toggle(
        "settings-section-hidden",
        group.dataset.settingsGroup !== selected,
      );
    });
  });
});

document.querySelectorAll("[data-studio-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const selected = tab.dataset.studioTab;
    document.querySelectorAll("[data-studio-tab]").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-studio-panel]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.studioPanel === selected);
    });
  });
});

// Avatar Palette
const AVATAR_COLORS = [
  "#4F46E5",
  "#059669",
  "#D97706",
  "#2563EB",
  "#7C3AED",
  "#DB2777",
  "#0D9488",
  "#475569",
];

function getAvatarColor(str) {
  if (!str) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

function extractHeuristicTakeaway(text) {
  if (!text) return "Loading post context…";
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  // Find line with a question mark first
  const questionLine = lines.find((l) => l.includes("?"));
  if (questionLine) {
    let q = questionLine.replace(/^what\s+would\s+/i, "");
    if (q.length > 50) q = q.slice(0, 48) + "…";
    return q.endsWith("?") ? q : q + "?";
  }
  // Otherwise take the first substantive clause
  const first = lines[0];
  if (first.length <= 45) return first;
  const commaIdx = first.indexOf(",");
  if (commaIdx > 15 && commaIdx < 45) return first.slice(0, commaIdx) + "?";
  return first.slice(0, 42) + "…";
}

// -------------------------------------------------------------
// Main Drafting View Logic
// -------------------------------------------------------------
function renderPost(post) {
  const newPostId =
    post?.id || post?.url || (post?.text ? post.text.slice(0, 50) : null);

  // Clear stale draft immediately if navigating to a new post
  if (lastDraftedPostId && newPostId && newPostId !== lastDraftedPostId) {
    $("result").value = "";
    previousDrafts = [];
    updateCharCount();
    $("status").textContent = "";
    const latencyEl = $("generationLatency");
    if (latencyEl) latencyEl.textContent = "Ready";
    const freshnessEl = $("freshnessBadge");
    if (freshnessEl) freshnessEl.textContent = "Variation";
  }

  currentPost = post;
  currentPostId = newPostId;

  // Author avatar & name info
  const authorName = post?.authorName || post?.authorHandle || "Author";
  const authorHandle = post?.authorHandle || "";
  const avatarEl = $("postAuthorAvatar");
  if (avatarEl) {
    const initial = (
      authorName.replace(/^@/, "").trim()[0] || "A"
    ).toUpperCase();
    avatarEl.textContent = initial;
    avatarEl.style.backgroundColor = getAvatarColor(authorHandle || authorName);
  }

  const nameEl = $("postAuthorName");
  if (nameEl) nameEl.textContent = authorName;

  const handleEl = $("postAuthorHandle");
  if (handleEl) {
    handleEl.textContent = authorHandle ? `@${authorHandle}` : "";
    handleEl.style.display = authorHandle ? "inline" : "none";
  }

  const targetHandleEl = $("replyingTargetHandle");
  if (targetHandleEl) {
    targetHandleEl.textContent = authorHandle ? `@${authorHandle}` : "post";
  }

  // Takeaway strip
  const takeawayTextEl = $("postTakeawayText");
  if (takeawayTextEl) {
    takeawayTextEl.textContent = extractHeuristicTakeaway(post?.text || "");
  }

  // Render link preview card metadata if present
  const cardMeta = $("postCardMeta");
  if (cardMeta) {
    if (post?.cardContext) {
      cardMeta.textContent = `🔗 ${post.cardContext}`;
      cardMeta.classList.remove("hidden");
    } else {
      cardMeta.classList.add("hidden");
    }
  }

  // -------------------------------------------------------------
  // Link / URL Context Indicator
  // -------------------------------------------------------------
  const linkBadge = $("postLinkBadge");
  const linkBadgeText = $("postLinkBadgeText");
  const draftLinkBadge = $("draftLinkContextBadge");
  const draftLinkBadgeText = $("draftLinkContextBadgeText");
  const linkPreviewRow = $("postLinkPreviewRow");
  const linkDomainEl = $("postLinkDomainText");
  const linkTitleEl = $("postLinkTitleText");
  const linkAnchor = $("postLinkAnchor");

  let linkDomain = post?.linkDomain || null;
  let linkUrl = post?.linkUrl || null;
  let cardTitle = post?.cardTitle || null;
  let cardContext = post?.cardContext || null;

  // Defensive fallback: check post.text if linkDomain is missing
  if (!linkDomain && post?.text) {
    const normText = post.text.replace(/https?:\/\/\s+/gi, "https://");
    const domainMatch = normText.match(
      /\b([a-zA-Z0-9.-]+\.(?:com|org|net|io|ai|co|xyz|dev|app|so|me|tv|sh|gg|is|tech|info|edu|gov|ca|uk|in|de|fr|jp|au|space|site|online|live|club|design|art))\b/i,
    );
    if (domainMatch) {
      const candidate = domainMatch[1]
        .toLowerCase()
        .replace(/^www\./, "")
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]+$/, "");
      if (
        !candidate.includes("twitter.com") &&
        !candidate.includes("x.com") &&
        !candidate.includes("t.co")
      ) {
        linkDomain = candidate;
        if (!linkUrl || linkUrl.includes("t.co")) {
          linkUrl = `https://${linkDomain}`;
        }
      }
    }
  }

  // Also resolve domain from linkUrl if needed
  if (linkUrl && !linkDomain) {
    try {
      const u = new URL(linkUrl, "https://x.com");
      if (
        !u.hostname.includes("twitter.com") &&
        !u.hostname.includes("x.com") &&
        !u.hostname.includes("t.co")
      ) {
        linkDomain = u.hostname.replace(/^www\./, "");
      }
    } catch {}
  }

  if (linkDomain && (!linkUrl || linkUrl.includes("t.co"))) {
    linkUrl = `https://${linkDomain}`;
  }

  const hasLink = Boolean(
    post?.hasLink ||
    linkDomain ||
    (linkUrl && !linkUrl.includes("t.co")) ||
    cardContext,
  );

  // Synchronize link properties back into post object
  if (post) {
    post.linkDomain = linkDomain;
    post.linkUrl = linkUrl;
    post.hasLink = hasLink;
  }

  const linkTitle =
    cardTitle ||
    (cardContext ? cardContext.slice(0, 50) : "Linked page referenced in post");

  if (hasLink && (linkDomain || linkUrl)) {
    if (linkBadge) {
      linkBadge.classList.remove("hidden");
      if (linkBadgeText) {
        linkBadgeText.textContent = "Link";
      }
    }
    if (draftLinkBadge) {
      draftLinkBadge.classList.remove("hidden");
      if (draftLinkBadgeText) {
        draftLinkBadgeText.textContent = "Link context";
      }
    }
    if (linkPreviewRow) {
      linkPreviewRow.classList.remove("hidden");
      if (linkDomainEl)
        linkDomainEl.textContent = linkDomain || linkUrl || "Linked resource";
      if (linkTitleEl) linkTitleEl.textContent = linkTitle;
      if (linkAnchor && linkUrl) {
        linkAnchor.href = linkUrl;
        linkAnchor.style.display = "inline-flex";
      }
      if (linkUrl) {
        linkPreviewRow.style.cursor = "pointer";
        linkPreviewRow.title = `Click to visit ${linkDomain || "link"}`;
        linkPreviewRow.onclick = (e) => {
          if (e.target.closest("#postLinkAnchor")) return;
          window.open(linkUrl, "_blank");
        };
      }
    }
  } else {
    if (linkBadge) linkBadge.classList.add("hidden");
    if (draftLinkBadge) draftLinkBadge.classList.add("hidden");
    if (linkPreviewRow) linkPreviewRow.classList.add("hidden");
  }

  // -------------------------------------------------------------
  // Media / GIF / Video Context Indicator
  // -------------------------------------------------------------
  const mediaBadge = $("postMediaBadge");
  const mediaBadgeText = $("postMediaBadgeText");
  const draftMediaBadge = $("draftMediaContextBadge");
  const draftMediaBadgeText = $("draftMediaContextBadgeText");
  const mediaPreviewRow = $("postMediaPreviewRow");
  const mediaTitleEl = $("postMediaTitleText");
  const mediaThumb = $("postMediaThumbnail");
  const mediaAlt = $("postMediaAltText");

  const hasImage = Boolean(
    post?.hasImage || (post?.images && post.images.length > 0),
  );
  const hasVideo = Boolean(post?.hasVideo);
  const isGif = Boolean(post?.isGif);
  const imageUrl = post?.videoPoster || post?.images?.[0] || null;
  const imageAltText = post?.imageAlt || "";

  if (hasImage || hasVideo || isGif) {
    if (mediaBadge) {
      mediaBadge.classList.remove("hidden");
      if (mediaBadgeText) {
        mediaBadgeText.textContent = isGif
          ? "GIF"
          : hasVideo
            ? "Video"
            : "Image";
      }
    }
    if (draftMediaBadge) {
      draftMediaBadge.classList.remove("hidden");
      if (draftMediaBadgeText) {
        draftMediaBadgeText.textContent = isGif
          ? "GIF"
          : hasVideo
            ? "Video"
            : "Photo";
      }
    }
    if (mediaPreviewRow) {
      mediaPreviewRow.classList.remove("hidden");
      if (mediaTitleEl) {
        mediaTitleEl.textContent = isGif
          ? "Attached GIF included in AI context"
          : hasVideo
            ? "Attached video clip included in AI context"
            : "Attached image included in AI context";
      }
      if (mediaThumb && imageUrl) {
        mediaThumb.src = imageUrl;
        mediaThumb.style.display = "block";
      } else if (mediaThumb) {
        mediaThumb.style.display = "none";
      }
      if (mediaAlt) {
        mediaAlt.textContent = imageAltText
          ? `Alt: "${imageAltText}"`
          : "Visual context included in AI prompt";
      }
      if (imageUrl) {
        mediaPreviewRow.style.cursor = "pointer";
        mediaPreviewRow.title = "Click to open image in new tab";
        mediaPreviewRow.onclick = (e) => {
          e.stopPropagation();
          window.open(imageUrl, "_blank");
        };
      }
    }
  } else {
    if (mediaBadge) mediaBadge.classList.add("hidden");
    if (draftMediaBadge) draftMediaBadge.classList.add("hidden");
    if (mediaPreviewRow) mediaPreviewRow.classList.add("hidden");
  }

  // -------------------------------------------------------------
  // Thread Context & Room Awareness Indicator
  // -------------------------------------------------------------
  const draftThreadBadge = $("draftThreadContextBadge");
  const threadPreviewRow = $("postThreadPreviewRow");
  const threadCommentsList = $("postThreadCommentsList");
  const threadPreviewTitle = $("postThreadPreviewTitle");

  const threadComments = post?.threadComments || [];
  if (contextAware && threadComments.length > 0) {
    if (draftThreadBadge) {
      draftThreadBadge.classList.remove("hidden");
      const draftThreadText = $("draftThreadContextBadgeText");
      if (draftThreadText) {
        draftThreadText.textContent = `Thread (${threadComments.length})`;
      }
    }
    if (threadPreviewRow) {
      threadPreviewRow.classList.remove("hidden");
      if (threadPreviewTitle) {
        const count = threadComments.length;
        threadPreviewTitle.textContent = `Thread awareness (${count} ${count === 1 ? "reply" : "replies"} analyzed)`;
      }
      if (threadCommentsList) {
        threadCommentsList.innerHTML = "";
        threadComments.forEach((c) => {
          const item = document.createElement("div");
          item.className = "thread-comment-item";
          const author = document.createElement("span");
          author.className = "thread-comment-author";
          author.textContent = c.handle ? `${c.handle}: ` : "User: ";
          const text = document.createElement("span");
          text.textContent = c.text;
          item.appendChild(author);
          item.appendChild(text);
          threadCommentsList.appendChild(item);
        });
      }
    }
  } else {
    if (draftThreadBadge) draftThreadBadge.classList.add("hidden");
    if (threadPreviewRow) threadPreviewRow.classList.add("hidden");
  }

  // Top collapsed bar thread badge
  const topThreadBadge = $("postThreadBadge");
  if (topThreadBadge) {
    if (contextAware && threadComments.length > 0) {
      topThreadBadge.classList.remove("hidden");
      const textEl = $("postThreadBadgeText");
      if (textEl) {
        textEl.textContent = `${threadComments.length}`;
      }
      topThreadBadge.title = `Context awareness: ${threadComments.length} ${threadComments.length === 1 ? "reply" : "replies"} included for room vibe & sarcasm calibration`;
    } else {
      topThreadBadge.classList.add("hidden");
    }
  }

  const postText = post?.text || "";
  $("postText").textContent =
    postText || "No post detected. Open an X post, then refresh.";
  const summaryEl = $("postTextSummary");
  if (summaryEl) {
    summaryEl.textContent = postText
      ? postText.replace(/\s+/g, " ").trim()
      : "Looking for active post on X…";
  }
  const postLinkEl = $("postLink");
  if (postLinkEl) {
    postLinkEl.href = post?.url || "#";
    postLinkEl.style.display = post?.url ? "inline-flex" : "none";
    const postLinkTextEl = $("postLinkText");
    if (postLinkTextEl) {
      postLinkTextEl.textContent = post?.authorHandle
        ? `Open ${post.authorHandle}'s post ↗`
        : "View post on X ↗";
    }
  }

  // Expand / collapse state
  setPostExpanded(isPostExpanded);

  // Ensure post display is visible and edit wrap is hidden
  if ($("postDisplayWrap")) $("postDisplayWrap").style.display = "block";
  if ($("postEditWrap")) $("postEditWrap").style.display = "none";
  if ($("btnEditPostText")) $("btnEditPostText").textContent = "Edit";

  // Auto-generate initial draft if new post detected and no draft exists
  if (
    postText &&
    (!lastDraftedPostId || lastDraftedPostId !== newPostId) &&
    !$("result")?.value
  ) {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.get(["clerk_token", "authToken", "token"], (data) => {
        const hasToken = Boolean(data?.clerk_token || data?.authToken || data?.token);
        if (hasToken) {
          generateReply();
        } else {
          const latencyEl = $("generationLatency");
          if (latencyEl) latencyEl.textContent = "Sign in needed";
          const statusEl = $("status");
          if (statusEl) statusEl.textContent = "Sign in to OneReply to draft replies. Click 'Sign In' above.";
        }
      });
    } else {
      generateReply();
    }
  }
}

// Post Expand / Collapse Toggle
function setPostExpanded(expanded) {
  isPostExpanded = expanded;
  const card = $("postCard");
  if (card) card.classList.toggle("expanded", isPostExpanded);
  const btn = $("btnTogglePostExpand");
  if (btn) btn.setAttribute("aria-expanded", String(isPostExpanded));
}

// Helper to expand and highlight context rows
function expandAndHighlightRow(rowId) {
  setPostExpanded(true);
  const row = $(rowId);
  if (row) {
    row.scrollIntoView({ behavior: "smooth", block: "nearest" });
    row.classList.add("highlight-pulse");
    setTimeout(() => row.classList.remove("highlight-pulse"), 1200);
  }
}

// Click anywhere on top summary bar to toggle expansion
$("postSummaryBar")?.addEventListener("click", (e) => {
  if (e.target.closest("#refresh") || e.target.closest("#btnTogglePostExpand"))
    return;
  setPostExpanded(!isPostExpanded);
});

$("btnTogglePostExpand")?.addEventListener("click", (e) => {
  e.stopPropagation();
  setPostExpanded(!isPostExpanded);
});

$("btnTogglePostExpandTrigger")?.addEventListener("click", () => {
  setPostExpanded(!isPostExpanded);
});

// Top bar badges click expands drawer & highlights context row
$("postMediaBadge")?.addEventListener("click", (e) => {
  e.stopPropagation();
  expandAndHighlightRow("postMediaPreviewRow");
});

$("postLinkBadge")?.addEventListener("click", (e) => {
  e.stopPropagation();
  expandAndHighlightRow("postLinkPreviewRow");
});

$("postThreadBadge")?.addEventListener("click", (e) => {
  e.stopPropagation();
  expandAndHighlightRow("postThreadPreviewRow");
});

// Composer context chips click expands drawer & highlights context row
$("draftMediaContextBadge")?.addEventListener("click", () => {
  expandAndHighlightRow("postMediaPreviewRow");
});

$("draftLinkContextBadge")?.addEventListener("click", () => {
  expandAndHighlightRow("postLinkPreviewRow");
});

$("draftThreadContextBadge")?.addEventListener("click", () => {
  expandAndHighlightRow("postThreadPreviewRow");
});

// Post Manual Edit & Paste Mode
$("btnEditPost")?.addEventListener("click", () => {
  const editWrap = $("postEditWrap");
  const displayWrap = $("postDisplayWrap");
  if (!editWrap || !displayWrap) return;

  const isEditing = editWrap.style.display !== "none";
  if (isEditing) {
    editWrap.style.display = "none";
    displayWrap.style.display = "block";
    $("btnEditPostText").textContent = "Edit";
  } else {
    $("postEditText").value = currentPost?.text || "";
    displayWrap.style.display = "none";
    editWrap.style.display = "flex";
    $("btnEditPostText").textContent = "Close";
    $("postEditText").focus();
  }
});

$("btnCancelEditPost")?.addEventListener("click", () => {
  if ($("postEditWrap")) $("postEditWrap").style.display = "none";
  if ($("postDisplayWrap")) $("postDisplayWrap").style.display = "block";
  if ($("btnEditPostText")) $("btnEditPostText").textContent = "Edit";
});

$("btnDoneEditPost")?.addEventListener("click", () => {
  const updatedText = $("postEditText").value.trim();
  if (currentPost) {
    currentPost.text = updatedText;
  } else {
    currentPost = {
      id: "manual-" + Date.now(),
      text: updatedText,
      authorName: "Author",
      authorHandle: "",
      url: "#",
    };
  }
  if ($("postEditWrap")) $("postEditWrap").style.display = "none";
  if ($("postDisplayWrap")) $("postDisplayWrap").style.display = "block";
  if ($("btnEditPostText")) $("btnEditPostText").textContent = "Edit";
  renderPost(currentPost);
});

async function refreshPost(forceRegen = false) {
  const tab = await getActiveTab();
  if (!tab?.url || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    renderPost(null);
    $("status").textContent = "Open an X page to detect its post.";
    return;
  }

  try {
    const response = await sendTabMessage(tab.id, { type: "GET_POST" });
    if (forceRegen) {
      lastDraftedPostId = null;
      $("result").value = "";
    }
    renderPost(response?.post || null);
    $("status").textContent = "";
  } catch (err) {
    renderPost(null);
    $("status").textContent = err.message;
  }
}

$("refresh").onclick = async () => {
  const refreshText = $("refreshText") || $("refresh");
  const oldText = refreshText ? refreshText.textContent : "Refresh";
  if (refreshText) refreshText.textContent = "Refreshing…";
  await refreshPost(true);
  if (refreshText) refreshText.textContent = oldText;
};

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "POST_CONTEXT") {
    renderPost(message.post);
  }
});

function formatErrorMessage(err) {
  const raw = (err || "").trim();
  if (!raw) return "Draft generation failed. Please try again.";
  if (
    raw.toLowerCase().includes("sign in") ||
    raw.toLowerCase().includes("unauthorized")
  ) {
    return "Sign in required to draft replies. Click 'Sign In' above.";
  }
  if (
    raw.includes("429") ||
    raw.toLowerCase().includes("allowance") ||
    raw.toLowerCase().includes("limit")
  ) {
    return "Daily allowance reached (resets at 00:00 UTC).";
  }
  if (
    raw.includes("503") ||
    raw.includes("unavailable") ||
    raw.includes("high demand") ||
    raw.includes("busy") ||
    raw.includes("resource_exhausted") ||
    raw.includes("overloaded") ||
    raw.startsWith("{")
  ) {
    return "AI provider is momentarily busy. Click ↻ to try again.";
  }
  return raw;
}

function showInsertToast(msg, type = "success") {
  const statusEl = $("insertStatus");
  if (!statusEl) return;
  statusEl.textContent = msg;
  statusEl.className = `insert-feedback ${type}`;
  clearTimeout(window.__insertToastTimer);
  window.__insertToastTimer = setTimeout(() => {
    if (statusEl) statusEl.textContent = "";
  }, 2600);
}

// -------------------------------------------------------------
// Your Point Inline Strip Controls
// -------------------------------------------------------------
$("btnTogglePointInput")?.addEventListener("click", () => {
  const inputWrap = $("pointInputWrap");
  if (!inputWrap) return;
  const isHidden = inputWrap.classList.contains("hidden");
  if (isHidden) {
    inputWrap.classList.remove("hidden");
    $("take").value = userPoint;
    $("take").focus();
  } else {
    inputWrap.classList.add("hidden");
  }
});

$("btnSavePoint")?.addEventListener("click", () => {
  userPoint = $("take")?.value.trim() || "";
  const display = $("pointDisplay");
  if (display) display.textContent = userPoint || "None";
  const wrap = $("pointInputWrap");
  if (wrap) wrap.classList.add("hidden");
  if (currentPost?.text) {
    generateReply();
  }
});

$("take")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    $("btnSavePoint")?.click();
  }
});

// Click parameter summary pill to toggle drawer
$("dialsSummaryText")?.addEventListener("click", () => {
  $("btnToggleAdjust")?.click();
});

// Keyboard shortcut: Cmd+Enter (Mac) / Ctrl+Enter (Win) to insert or generate
window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    if (document.activeElement === $("take")) {
      e.preventDefault();
      $("btnSavePoint")?.click();
      return;
    }
    const insertBtn = $("btnInsertReply");
    if (insertBtn && !insertBtn.disabled && $("result")?.value.trim()) {
      e.preventDefault();
      insertBtn.click();
    }
  }
});

// -------------------------------------------------------------
// Adjust Drawer & Dials Controls
// -------------------------------------------------------------
$("btnToggleAdjust")?.addEventListener("click", () => {
  const drawer = $("adjustDrawer");
  if (!drawer) return;
  const isCollapsed = drawer.classList.contains("collapsed");
  drawer.classList.toggle("collapsed", !isCollapsed);
  $("btnToggleAdjust").setAttribute("aria-expanded", String(isCollapsed));
  $("btnToggleAdjust").textContent = isCollapsed ? "Close" : "Adjust";
});

$("btnCloseAdjust")?.addEventListener("click", () => {
  $("adjustDrawer")?.classList.add("collapsed");
  $("btnToggleAdjust").setAttribute("aria-expanded", "false");
  $("btnToggleAdjust").textContent = "Adjust";
});

$("activeTacticBadge")?.addEventListener("click", () => {
  const pills = Array.from(
    document.querySelectorAll("#tacticPills .tactic-pill"),
  );
  const currentIndex = pills.findIndex(
    (p) => p.dataset.tactic === selectedTactic,
  );
  const nextPill = pills[(currentIndex + 1) % pills.length];
  if (nextPill) nextPill.click();
});

// Style segmented buttons
document.querySelectorAll("#styleSegments .segment-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#styleSegments .segment-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedStyle = btn.dataset.style || "Plain";
    updateDialsSummary();
    saveDialSettings();
  });
});

// Tone dropdown selector
$("toneSelect")?.addEventListener("change", (e) => {
  selectedTone = e.target.value || "Friendly";
  updateDialsSummary();
  saveDialSettings();
});

// Tactic/Approach dropdown selector
$("tacticSelect")?.addEventListener("change", (e) => {
  selectedTactic = e.target.value || "auto";
  updateDialsSummary();
  saveDialSettings();
});

// Tactic pills
document.querySelectorAll("#tacticPills .tactic-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#tacticPills .tactic-pill")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedTactic = btn.dataset.tactic || "auto";
    const noteEl = $("autoTacticNote");
    if (noteEl) {
      noteEl.textContent =
        selectedTactic === "auto"
          ? "Auto matches post context"
          : `Selected ${btn.textContent.trim()}`;
    }
    updateDialsSummary();
    saveDialSettings();
  });
});

// Pitch rotary dial toggle
$("btnDialPitch")?.addEventListener("click", () => {
  selectedPitch = selectedPitch === "off" ? "soft" : "off";
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// Spin rotary dial toggle
$("btnDialSpin")?.addEventListener("click", () => {
  selectedSpin = selectedSpin === "steady" ? "provocative" : "steady";
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// Algo Mode switch toggle (Off by default)
$("btnToggleAlgo")?.addEventListener("click", () => {
  algoMode = !algoMode;
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// Emoji switch toggle
$("btnToggleEmoji")?.addEventListener("click", () => {
  allowEmoji = !allowEmoji;
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// My Voice switch toggle
$("btnToggleMyVoice")?.addEventListener("click", () => {
  useMyVoice = !useMyVoice;
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// Human Tone switch toggle (Off by default, as requested)
$("btnToggleHumanTone")?.addEventListener("click", () => {
  humanTone = !humanTone;
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
});

// Context Awareness switch toggle (On by default)
$("btnToggleContextAware")?.addEventListener("click", () => {
  contextAware = !contextAware;
  syncDialsUIToState();
  updateDialsSummary();
  saveDialSettings();
  if (currentPost) renderPost(currentPost);
  chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(
        tabs[0].id,
        { type: "SET_CONTEXT_AWARENESS", enabled: contextAware },
        () => void chrome.runtime.lastError,
      );
    }
  });
});

// Tone pills
document.querySelectorAll("#tonePills .tone-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#tonePills .tone-pill")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedTone = btn.dataset.tone || "Friendly";
    updateDialsSummary();
    saveDialSettings();
  });
});

// Length segmented buttons
document.querySelectorAll("#lengthSegments .segment-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#lengthSegments .segment-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedLength = btn.dataset.length || "Short";
    updateDialsSummary();
    saveDialSettings();
  });
});

// -------------------------------------------------------------
// Draft Generation Engine
// -------------------------------------------------------------
async function generateReply() {
  if (!currentPost?.text) {
    $("status").textContent = "Open a post on X and refresh first.";
    return;
  }

  const latencyEl = $("generationLatency");
  if (latencyEl) {
    latencyEl.textContent = "Drafting…";
    latencyEl.classList.add("is-drafting");
  }
  const charCountEl = $("charCount");
  if (charCountEl) charCountEl.style.visibility = "hidden";
  $("btnRegenerate").disabled = true;
  $("btnInsertReply").disabled = true;
  if ($("btnDrawerGenerate")) $("btnDrawerGenerate").disabled = true;
  $("status").textContent = "";

  // Skeleton Loading Animation State
  const skeletonEl = $("composerSkeleton");
  const skeletonStatusText = $("skeletonStatusText");
  const resultTextarea = $("result");

  if (skeletonEl) skeletonEl.classList.remove("hidden");
  if (resultTextarea) resultTextarea.classList.add("drafting-hidden");

  let statusTimer1 = null;
  let statusTimer2 = null;
  let statusTimer3 = null;

  if (skeletonStatusText) {
    skeletonStatusText.textContent = "Reading post & thread context…";
    statusTimer1 = setTimeout(() => {
      if (skeletonStatusText)
        skeletonStatusText.textContent = "Calibrating room vibe & peer angle…";
    }, 2400);
    statusTimer2 = setTimeout(() => {
      if (skeletonStatusText)
        skeletonStatusText.textContent =
          "Purging AI tells & applying your voice…";
    }, 5200);
    statusTimer3 = setTimeout(() => {
      if (skeletonStatusText)
        skeletonStatusText.textContent = "Polishing conversational reply…";
    }, 8000);
  }

  $("headerPipMascot")?.classList.add("reacting");
  generationStartTime = performance.now();

  const saved = useMyVoice
    ? await chrome.storage.local.get([
        "voiceProfile",
        "voiceProfileMarkdown",
        "customInstructions",
      ])
    : {};

  chrome.runtime.sendMessage(
    {
      type: "GENERATE_REPLY",
      post: currentPost.text,
      postAuthor: currentPost.authorName || "",
      authorHandle: currentPost.authorHandle || "",
      linkUrl: currentPost.linkUrl || null,
      linkDomain: currentPost.linkDomain || null,
      cardTitle: currentPost.cardTitle || null,
      cardDescription: currentPost.cardDescription || null,
      cardContext: currentPost.cardContext || null,
      quoteContext: currentPost.quoteContext || null,
      parentContext: currentPost.parentContext || null,
      hasLink: Boolean(currentPost.hasLink),
      hasImage: Boolean(currentPost.hasImage),
      hasVideo: Boolean(currentPost.hasVideo),
      isGif: Boolean(currentPost.isGif),
      imageAlt: currentPost.imageAlt || null,
      images: currentPost.images || [],
      take: (userPoint || "").trim() || null,
      profile: useMyVoice
        ? (saved.voiceProfile || saved.voiceProfileMarkdown || "").trim()
        : "",
      guidance: useMyVoice ? (saved.customInstructions || "").trim() : "",
      tone: selectedTone,
      style: selectedStyle,
      length: selectedLength,
      allowEmoji: Boolean(allowEmoji),
      useMyVoice: Boolean(useMyVoice),
      tactic: selectedTactic,
      pitch: selectedPitch || "off",
      spin: selectedSpin || "steady",
      algoMode: Boolean(algoMode),
      humanTone: Boolean(humanTone),
      contextAware: Boolean(contextAware),
      threadComments: contextAware
        ? (currentPost.threadComments || []).slice(0, 3)
        : [],
      previousDrafts,
    },
    (response) => {
      clearTimeout(statusTimer1);
      clearTimeout(statusTimer2);
      clearTimeout(statusTimer3);
      if (skeletonEl) skeletonEl.classList.add("hidden");
      if (resultTextarea) resultTextarea.classList.remove("drafting-hidden");

      $("btnRegenerate").disabled = false;
      $("btnInsertReply").disabled = false;
      if ($("btnDrawerGenerate")) $("btnDrawerGenerate").disabled = false;

      $("headerPipMascot")?.classList.remove("reacting");

      if (chrome.runtime.lastError || response?.error) {
        const errorMsg =
          response?.error || chrome.runtime.lastError?.message || "";
        $("status").textContent = formatErrorMessage(errorMsg);
        if (latencyEl) {
          if (errorMsg.toLowerCase().includes("sign in") || errorMsg.toLowerCase().includes("unauthorized")) {
            latencyEl.textContent = "Sign in needed";
          } else if (errorMsg.toLowerCase().includes("allowance") || errorMsg.toLowerCase().includes("429")) {
            latencyEl.textContent = "Limit reached";
          } else {
            latencyEl.textContent = "Failed";
          }
        }
        return;
      }

      const elapsed = (
        (performance.now() - generationStartTime) /
        1000
      ).toFixed(1);
      if (latencyEl) {
        latencyEl.classList.remove("is-drafting");
        latencyEl.textContent = `Done in ${elapsed}s`;
      }
      const charCountEl = $("charCount");
      if (charCountEl) charCountEl.style.visibility = "visible";

      const generated = (response?.text || "")
        .replace(/^\[+/, "")
        .replace(/\]+$/, "")
        .trim();
      $("result").value = generated;
      lastDraftedPostId = currentPostId;

      if (response?.mood) {
        const catBadge = $("postCategoryBadge");
        if (catBadge) {
          catBadge.textContent = response.mood;
        }
      }

      if (response?.fit) {
        const fitBadge = $("postFitBadge");
        if (fitBadge) {
          fitBadge.textContent = response.fit;
          fitBadge.className = "post-badge fit";
          const fitLower = response.fit.toLowerCase();
          if (fitLower.includes("high")) fitBadge.classList.add("high");
          else if (fitLower.includes("okay")) fitBadge.classList.add("okay");
          else if (fitLower.includes("unfit")) fitBadge.classList.add("unfit");
        }
      }

      if (response?.takeaway) {
        const takeawayEl = $("postTakeawayText");
        if (takeawayEl) {
          const cleanTakeaway = String(response.takeaway)
            .replace(/^\[+/, "")
            .replace(/\]+$/, "")
            .trim();
          takeawayEl.textContent = cleanTakeaway;
        }
      }

      if (response?.intent) {
        const intentEl = $("intentBadge");
        if (intentEl) {
          const cleanIntent = String(response.intent)
            .replace(/^\[+/, "")
            .replace(/\]+$/, "")
            .trim();
          intentEl.textContent = cleanIntent;
          if (response?.vibe) {
            intentEl.title = `Vibe detected: ${response.vibe}`;
          }
        }
      }

      if (typeof response?.freshness === "number") {
        const freshEl = $("freshnessBadge");
        if (freshEl) freshEl.textContent = `Fresh ${response.freshness}%`;
      }

      // Preserve and ensure media and link context chips remain visible in composer
      if (currentPost?.hasLink || currentPost?.linkDomain) {
        const draftLink = $("draftLinkContextBadge");
        const draftLinkText = $("draftLinkContextBadgeText");
        if (draftLink) {
          draftLink.classList.remove("hidden");
          if (draftLinkText) {
            draftLinkText.textContent = "Link context";
          }
        }
      }
      if (
        currentPost?.hasImage ||
        currentPost?.hasVideo ||
        currentPost?.isGif
      ) {
        const draftMedia = $("draftMediaContextBadge");
        const draftMediaText = $("draftMediaContextBadgeText");
        if (draftMedia) {
          draftMedia.classList.remove("hidden");
          if (draftMediaText) {
            draftMediaText.textContent = currentPost.isGif
              ? "GIF context"
              : currentPost.hasVideo
                ? "Video context"
                : "Image context";
          }
        }
      }
      if (contextAware && currentPost?.threadComments?.length > 0) {
        const draftThread = $("draftThreadContextBadge");
        if (draftThread) draftThread.classList.remove("hidden");
      }

      if (generated && !previousDrafts.includes(generated)) {
        previousDrafts.push(generated);
        if (previousDrafts.length > 5) previousDrafts.shift();
      }

      updateCharCount();
      updateUsageBadge();
      $("status").textContent = "";
    },
  );
}

$("btnDrawerGenerate")?.addEventListener("click", () => {
  $("adjustDrawer")?.classList.add("collapsed");
  $("btnToggleAdjust").setAttribute("aria-expanded", "false");
  $("btnToggleAdjust").textContent = "Adjust";
  generateReply();
});

// 1-Click Regenerate
$("btnRegenerate")?.addEventListener("click", () => {
  generateReply();
});

$("copy").onclick = async () => {
  const text = $("result").value;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  const copyBtn = $("copy");
  const origHtml = copyBtn.innerHTML;
  copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent-emerald)"><path d="M20 6 9 17l-5-5"/></svg>`;
  copyBtn.title = "Copied to clipboard!";
  setTimeout(() => {
    copyBtn.innerHTML = origHtml;
    copyBtn.title = "Copy draft to clipboard (⌘C)";
  }, 1400);
};

// 1-Click Direct Insert into X Reply
$("btnInsertReply")?.addEventListener("click", async () => {
  const draft = $("result")?.value?.trim();
  if (!draft) return;

  const tab = await getActiveTab();
  if (!tab?.id || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url || "")) {
    await navigator.clipboard.writeText(draft);
    showInsertToast("Copied — open X to paste", "info");
    return;
  }

  try {
    const res = await sendTabMessage(tab.id, {
      type: "INSERT_REPLY_TEXT",
      text: draft,
      postId: currentPostId,
    });

    if (res?.fallbackCopied) {
      showInsertToast("Copied — paste into X", "info");
    } else if (res?.success) {
      showInsertToast("Inserted into X reply", "success");
    } else {
      await navigator.clipboard.writeText(draft);
      showInsertToast("Copied — paste into X", "info");
    }
  } catch {
    await navigator.clipboard.writeText(draft);
    showInsertToast("Copied — paste into X", "info");
  }
});

// -------------------------------------------------------------
// 1-Tap Refinement Actions
// -------------------------------------------------------------
async function refineDraft(action, buttonEl) {
  const draft = $("result").value.trim();
  if (!draft || !currentPost) return;

  const originalText = buttonEl.textContent;
  buttonEl.textContent = "…";
  buttonEl.disabled = true;
  const latencyEl = $("generationLatency");
  if (latencyEl) latencyEl.textContent = "Refining…";
  $("result")?.classList.add("is-refining");
  $("headerPipMascot")?.classList.add("reacting");

  const refineStartTime = performance.now();

  const saved = useMyVoice
    ? await chrome.storage.local.get([
        "voiceProfile",
        "voiceProfileMarkdown",
        "customInstructions",
      ])
    : {};

  chrome.runtime.sendMessage(
    {
      type: "REFINE_REPLY",
      action,
      draft,
      post: currentPost.text,
      authorHandle: currentPost.authorHandle || "",
      linkUrl: currentPost.linkUrl || null,
      linkDomain: currentPost.linkDomain || null,
      cardTitle: currentPost.cardTitle || null,
      cardContext: currentPost.cardContext || null,
      quoteContext: currentPost.quoteContext || null,
      parentContext: currentPost.parentContext || null,
      hasLink: Boolean(currentPost.hasLink),
      hasImage: Boolean(currentPost.hasImage),
      hasVideo: Boolean(currentPost.hasVideo),
      isGif: Boolean(currentPost.isGif),
      imageAlt: currentPost.imageAlt || null,
      images: currentPost.images || [],
      profile: useMyVoice
        ? (saved.voiceProfile || saved.voiceProfileMarkdown || "").trim()
        : "",
      guidance: useMyVoice ? (saved.customInstructions || "").trim() : "",
      tone: selectedTone,
      style: selectedStyle,
      length: selectedLength,
      allowEmoji: Boolean(allowEmoji),
      useMyVoice: Boolean(useMyVoice),
      algoMode: Boolean(algoMode),
      humanTone: Boolean(humanTone),
      contextAware: Boolean(contextAware),
      threadComments: contextAware
        ? (currentPost.threadComments || []).slice(0, 3)
        : [],
      take: (userPoint || "").trim() || null,
      previousDrafts,
    },
    (response) => {
      $("result")?.classList.remove("is-refining");
      buttonEl.textContent = originalText;
      buttonEl.disabled = false;

      $("headerPipMascot")?.classList.remove("reacting");

      if (chrome.runtime.lastError || response?.error) {
        const errorMsg =
          response?.error || chrome.runtime.lastError?.message || "";
        $("status").textContent = formatErrorMessage(errorMsg);
        if (latencyEl) {
          if (errorMsg.toLowerCase().includes("sign in") || errorMsg.toLowerCase().includes("unauthorized")) {
            latencyEl.textContent = "Sign in needed";
          } else if (errorMsg.toLowerCase().includes("allowance") || errorMsg.toLowerCase().includes("429")) {
            latencyEl.textContent = "Limit reached";
          } else {
            latencyEl.textContent = "Failed";
          }
        }
        return;
      }

      const elapsed = ((performance.now() - refineStartTime) / 1000).toFixed(1);
      if (latencyEl) {
        latencyEl.classList.remove("is-drafting");
        latencyEl.textContent = `Done in ${elapsed}s`;
      }
      const charCountEl = $("charCount");
      if (charCountEl) charCountEl.style.visibility = "visible";

      const refined = (response?.text || draft)
        .replace(/^\[+/, "")
        .replace(/\]+$/, "")
        .trim();
      $("result").value = refined;

      if (response?.intent) {
        const intentEl = $("intentBadge");
        if (intentEl) {
          const cleanIntent = String(response.intent)
            .replace(/^\[+/, "")
            .replace(/\]+$/, "")
            .trim();
          intentEl.textContent = cleanIntent;
          if (response?.vibe) {
            intentEl.title = `Vibe detected: ${response.vibe}`;
          }
        }
      }

      if (typeof response?.freshness === "number") {
        const freshEl = $("freshnessBadge");
        if (freshEl) freshEl.textContent = `Fresh ${response.freshness}%`;
      }

      if (refined && !previousDrafts.includes(refined)) {
        previousDrafts.push(refined);
        if (previousDrafts.length > 5) previousDrafts.shift();
      }

      updateCharCount();
      updateUsageBadge();
      $("status").textContent = "";
    },
  );
}

document.querySelectorAll(".refine-chip, .refine-pill").forEach((btn) => {
  btn.onclick = () => {
    const action = btn.dataset.action;
    if (action) refineDraft(action, btn);
  };
});

// -------------------------------------------------------------
// Auto-Detect & Persist User Handle
// -------------------------------------------------------------
async function resolveUserHandle(activeTabInfo = null) {
  // 1. Stored ownerHandle
  const stored = await chrome.storage.local.get(["ownerHandle"]);
  if (stored.ownerHandle) {
    return stored.ownerHandle.replace(/^@/, "");
  }

  // 2. Query active X tab's DOM for logged-in profile link
  if (activeTabInfo?.loggedInHandle) {
    const handle = activeTabInfo.loggedInHandle.replace(/^@/, "");
    await chrome.storage.local.set({ ownerHandle: handle });
    return handle;
  }

  // 3. Extract from current profile URL
  if (activeTabInfo?.isProfile && activeTabInfo?.username) {
    const handle = activeTabInfo.username.replace(/^@/, "");
    await chrome.storage.local.set({ ownerHandle: handle });
    return handle;
  }

  return null;
}

// -------------------------------------------------------------
// Shortcut Navigation to X Profile Tabs
// -------------------------------------------------------------
async function navigateToXTab(subpath) {
  const tab = await getActiveTab();
  let tabInfo = null;

  if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    try {
      tabInfo = await sendTabMessage(tab.id, { type: "CHECK_PROFILE_TAB" });
    } catch {}
  }

  const handle = await resolveUserHandle(tabInfo);

  if (handle) {
    const targetUrl = `https://x.com/${handle}${subpath}`;
    if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
      await chrome.tabs.update(tab.id, { url: targetUrl });
    } else {
      await chrome.tabs.create({ url: targetUrl });
    }
  } else {
    // Fallback if handle is not yet discovered
    const fallbackUrl = "https://x.com";
    if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
      await chrome.tabs.update(tab.id, { url: fallbackUrl });
    } else {
      await chrome.tabs.create({ url: fallbackUrl });
    }
    const statusHint = subpath === "" ? "postsScanStatus" : "repliesScanStatus";
    $(statusHint).textContent = "Sign in to X, then click again.";
  }
}

$("btnNavPosts").onclick = () => navigateToXTab("");
$("btnNavReplies").onclick = () => navigateToXTab("/with_replies");

// -------------------------------------------------------------
// Voice Studio Tab Guard & Status Checking
// -------------------------------------------------------------
async function checkProfileTabGuard() {
  const tab = await getActiveTab();
  if (!tab?.url || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    setTrackAGuard(false, "Open your X Profile → Posts tab to scan");
    setTrackBGuard(false, "Switch to your X Profile → Replies tab to scan");
    return;
  }

  try {
    const info = await sendTabMessage(tab.id, { type: "CHECK_PROFILE_TAB" });

    // Persist discovered handle
    if (info?.loggedInHandle || (info?.isProfile && info?.username)) {
      await chrome.storage.local.set({
        ownerHandle: info.loggedInHandle || info.username,
      });
    }

    if (!info?.isProfile) {
      setTrackAGuard(false, "Open your X Profile → Posts tab to scan");
      setTrackBGuard(false, "Switch to your X Profile → Replies tab to scan");
      return;
    }

    // Evaluate Track A (Posts tab)
    if (info.activeTab === "posts") {
      setTrackAGuard(true, `Ready to scan @${info.username}'s posts`);
    } else {
      setTrackAGuard(false, "Open X Profile Posts tab to scan");
    }

    // Evaluate Track B (Replies tab)
    if (info.activeTab === "replies") {
      setTrackBGuard(true, `Ready to scan @${info.username}'s replies`);
    } else {
      setTrackBGuard(false, "Switch to X Profile Replies tab to scan");
    }
  } catch {
    setTrackAGuard(false, "Open X Profile Posts tab to scan");
    setTrackBGuard(false, "Switch to X Profile Replies tab to scan");
  }
}

function setTrackAGuard(ready, message) {
  const dot = $("trackADot");
  const text = $("trackAText");
  if (dot) dot.className = ready ? "guard-dot green" : "guard-dot amber";
  if (text) text.textContent = message;
  if (!isScanningPosts) {
    $("btnScanPosts").disabled = !ready;
  }
}

function setTrackBGuard(ready, message) {
  const dot = $("trackBDot");
  const text = $("trackBText");
  if (dot) dot.className = ready ? "guard-dot green" : "guard-dot amber";
  if (text) text.textContent = message;
  if (!isScanningReplies) {
    $("btnScanReplies").disabled = !ready;
  }
}

// Reactive Tab change listeners
chrome.tabs.onActivated?.addListener(() => {
  if (!$("view-voice").classList.contains("hidden")) {
    checkProfileTabGuard();
  } else {
    refreshPost();
  }
});

chrome.tabs.onUpdated?.addListener((_tabId, changeInfo) => {
  if (changeInfo.status === "complete" || changeInfo.url) {
    if (!$("view-voice").classList.contains("hidden")) {
      checkProfileTabGuard();
    } else {
      refreshPost();
    }
  }
});

// -------------------------------------------------------------
// Sample Preview Renderers & Individual Deletion
// -------------------------------------------------------------
function renderPostsPreview(posts, handle) {
  const container = $("postsPreviewContainer");
  const list = $("postsPreviewList");
  const countEl = $("postsPreviewCount");

  countEl.textContent = `${posts.length} / 40`;

  if (!posts || posts.length === 0) {
    postSampleIndex = 0;
    container.classList.add("hidden");
    list.innerHTML = "";
    $("postsSamplePosition").textContent = "0 of 0";
    return;
  }

  postSampleIndex = Math.min(postSampleIndex, posts.length - 1);
  container.classList.remove("hidden");
  list.innerHTML = "";

  posts.forEach((item, index) => {
    const rawText = item.text || (typeof item === "string" ? item : "");
    const charCount = rawText.length;

    const card = document.createElement("div");
    card.className = "sample-preview-card sample-preview-item";
    card.classList.toggle("active", index === postSampleIndex);

    const header = document.createElement("div");
    header.className = "sample-card-header";

    const badgeGroup = document.createElement("div");
    badgeGroup.className = "sample-badge-group";

    const indexPill = document.createElement("span");
    indexPill.className = "sample-index-pill";
    indexPill.textContent = `#${String(index + 1).padStart(2, "0")}`;

    const charPill = document.createElement("span");
    charPill.className = "sample-meta-pill";
    charPill.textContent = `${charCount} chars`;

    badgeGroup.append(indexPill, charPill);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-sample-btn";
    deleteBtn.type = "button";
    deleteBtn.title = "Remove this post sample";
    deleteBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 6L6 18M6 6l12 12"/>
      </svg>
    `;
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = posts.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedPosts: updated });
      refreshVoiceStudio();
    };

    header.append(badgeGroup, deleteBtn);

    const body = document.createElement("div");
    body.className = "sample-card-body sample-snippet";
    body.textContent = rawText;

    card.append(header, body);
    list.appendChild(card);
  });
  $("postsSamplePosition").textContent =
    `${postSampleIndex + 1} of ${posts.length}`;
}

function renderRepliesPreview(replies, handle) {
  const container = $("repliesPreviewContainer");
  const list = $("repliesPreviewList");
  const countEl = $("repliesPreviewCount");

  countEl.textContent = `${replies.length} / 50`;

  if (!replies || replies.length === 0) {
    replySampleIndex = 0;
    container.classList.add("hidden");
    list.innerHTML = "";
    $("repliesSamplePosition").textContent = "0 of 0";
    return;
  }

  replySampleIndex = Math.min(replySampleIndex, replies.length - 1);
  container.classList.remove("hidden");
  list.innerHTML = "";

  replies.forEach((item, index) => {
    const rawText = item.text || (typeof item === "string" ? item : "");
    const charCount = rawText.length;

    const card = document.createElement("div");
    card.className = "sample-preview-card sample-preview-item";
    card.classList.toggle("active", index === replySampleIndex);

    const header = document.createElement("div");
    header.className = "sample-card-header";

    const badgeGroup = document.createElement("div");
    badgeGroup.className = "sample-badge-group";

    const indexPill = document.createElement("span");
    indexPill.className = "sample-index-pill";
    indexPill.textContent = `#${String(index + 1).padStart(2, "0")}`;

    const charPill = document.createElement("span");
    charPill.className = "sample-meta-pill";
    charPill.textContent = `${charCount} chars`;

    badgeGroup.append(indexPill, charPill);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-sample-btn";
    deleteBtn.type = "button";
    deleteBtn.title = "Remove this reply sample";
    deleteBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 6L6 18M6 6l12 12"/>
      </svg>
    `;
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = replies.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedReplies: updated });
      refreshVoiceStudio();
    };

    header.append(badgeGroup, deleteBtn);

    const body = document.createElement("div");
    body.className = "sample-card-body sample-snippet";
    body.textContent = rawText;

    card.append(header, body);
    list.appendChild(card);
  });
  $("repliesSamplePosition").textContent =
    `${replySampleIndex + 1} of ${replies.length}`;
}

function moveSample(kind, direction) {
  const isPost = kind === "post";
  const rows = document.querySelectorAll(
    `#${isPost ? "postsPreviewList" : "repliesPreviewList"} .sample-preview-item`,
  );
  if (!rows.length) return;
  const current = isPost ? postSampleIndex : replySampleIndex;
  const next = (current + direction + rows.length) % rows.length;
  if (isPost) postSampleIndex = next;
  else replySampleIndex = next;
  rows.forEach((row, index) => row.classList.toggle("active", index === next));
  $(`${isPost ? "posts" : "replies"}SamplePosition`).textContent =
    `${next + 1} of ${rows.length}`;
}

$("btnPrevPostSample").onclick = () => moveSample("post", -1);
$("btnNextPostSample").onclick = () => moveSample("post", 1);
$("btnPrevReplySample").onclick = () => moveSample("reply", -1);
$("btnNextReplySample").onclick = () => moveSample("reply", 1);

// Toggle preview visibility
$("btnTogglePostsPreview").onclick = () => {
  postsPreviewVisible = !postsPreviewVisible;
  $("postsPreviewList").classList.toggle("hidden", !postsPreviewVisible);
  $("btnTogglePostsPreview").textContent = postsPreviewVisible
    ? "Hide"
    : "Show";
};

$("btnToggleRepliesPreview").onclick = () => {
  repliesPreviewVisible = !repliesPreviewVisible;
  $("repliesPreviewList").classList.toggle("hidden", !repliesPreviewVisible);
  $("btnToggleRepliesPreview").textContent = repliesPreviewVisible
    ? "Hide"
    : "Show";
};

// -------------------------------------------------------------
// Voice Studio State & Synchronized Refresh
// -------------------------------------------------------------
async function refreshVoiceStudio() {
  await checkProfileTabGuard();

  const data = await chrome.storage.local.get([
    "adoptedPosts",
    "adoptedReplies",
    "voicePosts",
    "voiceReplies",
    "voiceProfile",
    "voiceProfileUpdatedAt",
    "customInstructions",
    "ownerHandle",
  ]);

  const posts = data.adoptedPosts || data.voicePosts || [];
  const replies = data.adoptedReplies || data.voiceReplies || [];
  const handle = data.ownerHandle
    ? `@${data.ownerHandle.replace(/^@/, "")}`
    : "";

  // Clean tabular count in card header row
  $("postsCountBadge").textContent = `${posts.length} / 40`;
  $("repliesCountBadge").textContent = `${replies.length} / 50`;
  $("studioPostsCount").textContent = posts.length;
  $("studioRepliesCount").textContent = replies.length;

  if (posts.length > 0) {
    $("postsScanStatus").textContent =
      `Saved ${posts.length} posts${handle ? ` from ${handle}` : ""}.`;
  } else {
    $("postsScanStatus").textContent = "";
  }

  if (replies.length > 0) {
    $("repliesScanStatus").textContent =
      `Saved ${replies.length} replies${handle ? ` from ${handle}` : ""}.`;
  } else {
    $("repliesScanStatus").textContent = "";
  }

  // Render previews
  renderPostsPreview(posts, handle);
  renderRepliesPreview(replies, handle);

  // Profile synthesis readiness
  const total = posts.length + replies.length;
  $("btnBuildProfile").disabled = total === 0;

  if (total === 0) {
    $("buildProfileStatus").textContent =
      "Adopt at least one post or reply to build your profile.";
  } else {
    $("buildProfileStatus").textContent =
      `${total} samples ready for synthesis.`;
  }

  updateProfileView(data.voiceProfile);

  if (data.customInstructions) {
    $("txtCustomRules").value = data.customInstructions;
  }
}

// -------------------------------------------------------------
// Voice Profile Display & Clean Edit Toggle
// -------------------------------------------------------------
let isEditingProfile = false;

function updateProfileView(profileText) {
  const card = $("profileViewCard");
  const txt = $("txtVoiceProfile");
  const editBtn = $("btnEditProfile");
  const val = (profileText || "").trim();

  txt.value = val;

  if (val) {
    card.textContent = val;
    card.classList.remove("empty");
    if (editBtn) editBtn.classList.remove("hidden");
    $("profileMeta").textContent = "ready";
    $("profileMeta").className = "meta-tag ready";
  } else {
    card.textContent =
      "Click 'Build / Rebuild Voice Profile' once you have adopted posts or replies...";
    card.classList.add("empty");
    if (editBtn) editBtn.classList.add("hidden");
    $("profileMeta").textContent = "not built yet";
    $("profileMeta").className = "meta-tag";
  }

  if (!isEditingProfile) {
    card.classList.remove("hidden");
    txt.classList.add("hidden");
    if (editBtn) editBtn.textContent = "Edit";
  } else {
    card.classList.add("hidden");
    txt.classList.remove("hidden");
    if (editBtn) editBtn.textContent = "Done";
  }
}

if ($("btnEditProfile")) {
  $("btnEditProfile").onclick = async () => {
    isEditingProfile = !isEditingProfile;
    const card = $("profileViewCard");
    const txt = $("txtVoiceProfile");
    const editBtn = $("btnEditProfile");

    if (isEditingProfile) {
      card.classList.add("hidden");
      txt.classList.remove("hidden");
      txt.focus();
      editBtn.textContent = "Done";
    } else {
      const val = txt.value.trim();
      await chrome.storage.local.set({
        voiceProfile: val,
        voiceProfileUpdatedAt: Date.now(),
      });
      updateProfileView(val);
      $("profileMeta").textContent = "edited";
      $("profileMeta").className = "meta-tag";
      updateVoiceHeaderPill();
    }
  };
}

// -------------------------------------------------------------
// Track A — Scan & Clear Posts
// -------------------------------------------------------------
$("btnScanPosts").onclick = async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningPosts) {
    $("postsScanStatus").textContent = "Stopping scan…";
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "STOP_SCAN" });
    } catch {}
    return;
  }

  isScanningPosts = true;
  $("btnScanPosts").textContent = "Stop scan";
  $("btnScanPosts").classList.add("scanning");
  $("postsScanStatus").textContent = "Scanning visible posts on X…";

  try {
    const response = await sendTabMessage(tab.id, {
      type: "START_SCAN",
      kind: "posts",
      limit: 40,
    });

    if (response?.error) {
      $("postsScanStatus").textContent = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get([
        "adoptedPosts",
        "voicePosts",
      ]);
      const currentList = stored.adoptedPosts || stored.voicePosts || [];

      // Deduplicate by status ID
      const map = new Map();
      currentList.forEach((item) => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach((item) => {
        if (map.size < 40) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, 40);
      await chrome.storage.local.set({ adoptedPosts: updated });

      // Automatically expand preview after scan
      postsPreviewVisible = true;
      $("postsPreviewList").classList.remove("hidden");
      $("btnTogglePostsPreview").textContent = "Hide";
    }
  } catch (err) {
    $("postsScanStatus").textContent = err.message || "Scan interrupted.";
  } finally {
    isScanningPosts = false;
    $("btnScanPosts").textContent = "Scan posts";
    $("btnScanPosts").classList.remove("scanning");
    refreshVoiceStudio();
  }
};

$("btnClearPosts").onclick = async () => {
  await chrome.storage.local.remove(["adoptedPosts", "voicePosts"]);
  refreshVoiceStudio();
};

// -------------------------------------------------------------
// Track B — Scan & Clear Replies
// -------------------------------------------------------------
$("btnScanReplies").onclick = async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningReplies) {
    $("repliesScanStatus").textContent = "Stopping scan…";
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "STOP_SCAN" });
    } catch {}
    return;
  }

  isScanningReplies = true;
  $("btnScanReplies").textContent = "Stop scan";
  $("btnScanReplies").classList.add("scanning");
  $("repliesScanStatus").textContent = "Scanning user replies on X…";

  try {
    const response = await sendTabMessage(tab.id, {
      type: "START_SCAN",
      kind: "replies",
      limit: 50,
    });

    if (response?.error) {
      $("repliesScanStatus").textContent = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get([
        "adoptedReplies",
        "voiceReplies",
      ]);
      const currentList = stored.adoptedReplies || stored.voiceReplies || [];

      // Deduplicate by status ID
      const map = new Map();
      currentList.forEach((item) => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach((item) => {
        if (map.size < 50) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, 50);
      await chrome.storage.local.set({ adoptedReplies: updated });

      // Automatically expand preview after scan
      repliesPreviewVisible = true;
      $("repliesPreviewList").classList.remove("hidden");
      $("btnToggleRepliesPreview").textContent = "Hide";
    }
  } catch (err) {
    $("repliesScanStatus").textContent = err.message || "Scan interrupted.";
  } finally {
    isScanningReplies = false;
    $("btnScanReplies").textContent = "Scan replies";
    $("btnScanReplies").classList.remove("scanning");
    refreshVoiceStudio();
  }
};

$("btnClearReplies").onclick = async () => {
  await chrome.storage.local.remove(["adoptedReplies", "voiceReplies"]);
  refreshVoiceStudio();
};

// -------------------------------------------------------------
// Card 3 — Build / Rebuild Profile & Custom Rules
// -------------------------------------------------------------
$("btnBuildProfile").onclick = async () => {
  $("btnBuildProfile").disabled = true;
  $("btnBuildProfile").textContent = "Analyzing writing style…";
  $("buildProfileStatus").textContent = "Synthesizing voice profile…";

  try {
    const data = await chrome.storage.local.get([
      "adoptedPosts",
      "adoptedReplies",
      "voicePosts",
      "voiceReplies",
    ]);

    const posts = data.adoptedPosts || data.voicePosts || [];
    const replies = data.adoptedReplies || data.voiceReplies || [];

    if (posts.length + replies.length === 0) {
      throw new Error("Adopt posts or replies first before building profile.");
    }

    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: "ANALYZE_VOICE",
          posts,
          replies,
        },
        (res) => {
          if (chrome.runtime.lastError)
            reject(new Error(chrome.runtime.lastError.message));
          else if (res?.error) reject(new Error(res.error));
          else resolve(res);
        },
      );
    });

    let profile = (response.profile || "").trim();
    // Strip enclosing markdown code fences if model wrapped them
    const fenceMatch = profile.match(
      /^```(?:markdown)?\s*\n?([\s\S]*?)\n?```$/i,
    );
    if (fenceMatch) {
      profile = fenceMatch[1].trim();
    }

    await chrome.storage.local.set({
      voiceProfile: profile,
      voiceProfileUpdatedAt: Date.now(),
    });

    isEditingProfile = false;
    updateProfileView(profile);
    $("buildProfileStatus").textContent = "Voice profile successfully built!";
    updateVoiceHeaderPill();
  } catch (err) {
    $("buildProfileStatus").textContent =
      err.message || "Failed to synthesize profile.";
  } finally {
    $("btnBuildProfile").disabled = false;
    $("btnBuildProfile").textContent = "Synthesize voice profile";
  }
};

$("txtVoiceProfile").onchange = async () => {
  await chrome.storage.local.set({ voiceProfile: $("txtVoiceProfile").value });
  $("profileMeta").textContent = "edited";
  $("profileMeta").className = "meta-tag";
  updateVoiceHeaderPill();
};

$("btnSaveRules").onclick = async () => {
  const rules = $("txtCustomRules").value;
  await chrome.storage.local.set({ customInstructions: rules });
  $("saveRulesFeedback").textContent = "Rules saved";
  setTimeout(() => {
    $("saveRulesFeedback").textContent = "";
  }, 2000);
};

// -------------------------------------------------------------
// Initialization & Automatic Auth Sync Listener
// -------------------------------------------------------------
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.clerk_token || changes.authToken)) {
    updateUsageBadge();
  }
});

(async () => {
  await updateVoiceHeaderPill();
  await loadDialSettings();
  await updateUsageBadge();
  refreshPost();
})();
