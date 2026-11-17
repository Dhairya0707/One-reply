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
  const data = await chrome.storage.local.get(["voiceProfile", "voiceProfileMarkdown"]);
  const profileStr = (data.voiceProfile || data.voiceProfileMarkdown || "").trim();
  hasVoiceProfile = Boolean(profileStr);

  const statusPill = $("btnVoiceStatus");
  const statusTxt = $("txtVoiceStatus");
  const callout = $("voiceCallout");

  if (statusPill && statusTxt) {
    if (hasVoiceProfile) {
      statusPill.className = "voice-pill ready";
      statusTxt.textContent = "Voice: Ready";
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
    },
  });
}

function syncDialsUIToState() {
  // 1. Style segments
  document.querySelectorAll("#styleSegments .segment-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.style === selectedStyle);
  });

  // 2. Tactic pills
  document.querySelectorAll("#tacticPills .tactic-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tactic === selectedTactic);
  });

  // 3. Pitch knob
  const pitchVal = $("dialPitchVal");
  if (pitchVal) pitchVal.textContent = selectedPitch;
  const pitchVisual = $("dialPitchVisual");
  if (pitchVisual) {
    const ind = pitchVisual.querySelector(".rotary-indicator");
    if (ind) ind.className = `rotary-indicator ${selectedPitch}`;
  }

  // 4. Spin knob
  const spinVal = $("dialSpinVal");
  if (spinVal) spinVal.textContent = selectedSpin;
  const spinVisual = $("dialSpinVisual");
  if (spinVisual) {
    const ind = spinVisual.querySelector(".rotary-indicator");
    if (ind) ind.className = `rotary-indicator ${selectedSpin}`;
  }

  // 5. Algo Mode toggle (Off by default)
  const algoVal = $("dialAlgoVal");
  if (algoVal) algoVal.textContent = algoMode ? "on" : "off";
  const algoSwitch = $("algoSwitchVisual");
  if (algoSwitch) {
    const led = algoSwitch.querySelector(".switch-led");
    const handle = algoSwitch.querySelector(".switch-handle");
    if (led) led.className = `switch-led ${algoMode ? "on algo-on" : "off"}`;
    if (handle) handle.className = `switch-handle ${algoMode ? "up" : "down"}`;
  }

  // 6. Emoji toggle
  const emojiVal = $("dialEmojiVal");
  if (emojiVal) emojiVal.textContent = allowEmoji ? "on" : "off";
  const emojiSwitch = $("emojiSwitchVisual");
  if (emojiSwitch) {
    const led = emojiSwitch.querySelector(".switch-led");
    const handle = emojiSwitch.querySelector(".switch-handle");
    if (led) led.className = `switch-led ${allowEmoji ? "on" : "off"}`;
    if (handle) handle.className = `switch-handle ${allowEmoji ? "up" : "down"}`;
  }

  // 7. My Voice toggle
  const voiceVal = $("dialVoiceVal");
  if (voiceVal) voiceVal.textContent = useMyVoice ? "on" : "off";
  const voiceSwitch = $("voiceSwitchVisual");
  if (voiceSwitch) {
    const led = voiceSwitch.querySelector(".switch-led");
    const handle = voiceSwitch.querySelector(".switch-handle");
    if (led) led.className = `switch-led ${useMyVoice ? "on" : "off"}`;
    if (handle) handle.className = `switch-handle ${useMyVoice ? "up" : "down"}`;
  }

  // 8. Tone pills
  document.querySelectorAll("#tonePills .tone-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tone === selectedTone);
  });

  // 9. Length segments
  document.querySelectorAll("#lengthSegments .segment-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.length === selectedLength);
  });
}

async function loadDialSettings() {
  const data = await chrome.storage.local.get([
    DIAL_SETTINGS_KEY,
    "voiceProfile",
    "voiceProfileMarkdown",
  ]);
  const profileStr = (data.voiceProfile || data.voiceProfileMarkdown || "").trim();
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
  const tacticLabel = selectedTactic === "auto" ? "Auto" : selectedTactic.replace("_", " ");
  if (summaryEl) {
    const voiceStr = hasVoiceProfile && useMyVoice ? "Voice profile" : "Standard voice";
    summaryEl.textContent = `${voiceStr} · ${selectedStyle} · ${selectedTone} · ${selectedLength}`;
  }

  const activeTacticBadge = $("activeTacticBadge");
  if (activeTacticBadge) {
    activeTacticBadge.textContent = `Approach: ${tacticLabel}`;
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
      group.classList.toggle("settings-section-hidden", group.dataset.settingsGroup !== selected);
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
  "#8C7355",
  "#3B82F6",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EC4899",
  "#06B6D4",
  "#6366F1",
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
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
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
    const initial = (authorName.replace(/^@/, "").trim()[0] || "A").toUpperCase();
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

  const postText = post?.text || "";
  $("postText").textContent =
    postText || "No post detected. Open an X post, then refresh.";
  $("postLink").textContent = post?.url || "";
  $("postLink").href = post?.url || "#";
  $("postLink").style.display = post?.url ? "inline-block" : "none";

  // Collapsible clamp for posts longer than 3 lines / ~140 chars
  const toggleExpandBtn = $("btnTogglePostExpand");
  if (toggleExpandBtn) {
    if (postText && (postText.length > 140 || postText.includes("\n"))) {
      toggleExpandBtn.classList.remove("hidden");
      $("postText").classList.toggle("clamped", !isPostExpanded);
      toggleExpandBtn.textContent = isPostExpanded ? "Show less" : "Show more";
    } else {
      toggleExpandBtn.classList.add("hidden");
      $("postText").classList.remove("clamped");
    }
  }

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
    generateReply();
  }
}

// Post Expand / Collapse Toggle
$("btnTogglePostExpand")?.addEventListener("click", () => {
  isPostExpanded = !isPostExpanded;
  $("postText").classList.toggle("clamped", !isPostExpanded);
  $("btnTogglePostExpand").textContent = isPostExpanded
    ? "Show less"
    : "Show more";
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
  const refreshBtn = $("refresh");
  const oldText = refreshBtn ? refreshBtn.textContent : "Refresh";
  if (refreshBtn) refreshBtn.textContent = "Refreshing…";
  await refreshPost(true);
  if (refreshBtn) refreshBtn.textContent = oldText;
};

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "POST_CONTEXT") {
    renderPost(message.post);
  }
});

function formatErrorMessage(err) {
  const raw = (err || "").trim();
  if (!raw) return "Draft generation failed. Please retry.";
  if (
    raw.includes("503") ||
    raw.includes("429") ||
    raw.includes("unavailable") ||
    raw.includes("high demand") ||
    raw.includes("busy") ||
    raw.includes("resource_exhausted") ||
    raw.includes("overloaded") ||
    raw.startsWith("{")
  ) {
    return "Gemini is busy right now. Select Regenerate to try again.";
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
  userPoint = $("take").value.trim();
  $("pointDisplay").textContent = userPoint || "None";
  $("pointInputWrap").classList.add("hidden");
});

$("take")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    $("btnSavePoint").click();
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
  const pills = Array.from(document.querySelectorAll("#tacticPills .tactic-pill"));
  const currentIndex = pills.findIndex((p) => p.dataset.tactic === selectedTactic);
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
  if (latencyEl) latencyEl.textContent = "Drafting…";
  $("btnRegenerate").disabled = true;
  $("btnInsertReply").disabled = true;
  if ($("btnDrawerGenerate")) $("btnDrawerGenerate").disabled = true;
  $("status").textContent = "";

  generationStartTime = performance.now();

  const saved = await chrome.storage.local.get([
    "voiceProfile",
    "voiceProfileMarkdown",
    "customInstructions",
  ]);

  chrome.runtime.sendMessage(
    {
      type: "GENERATE_REPLY",
      post: currentPost.text,
      postAuthor: currentPost.authorName || "",
      authorHandle: currentPost.authorHandle || "",
      cardContext: currentPost.cardContext || null,
      quoteContext: currentPost.quoteContext || null,
      hasImage: Boolean(currentPost.hasImage),
      hasVideo: Boolean(currentPost.hasVideo),
      imageAlt: currentPost.imageAlt || null,
      images: currentPost.images || [],
      take: userPoint,
      profile: (saved.voiceProfile || saved.voiceProfileMarkdown || "").trim(),
      guidance: saved.customInstructions || "",
      tone: selectedTone,
      style: selectedStyle,
      length: selectedLength,
      allowEmoji,
      useMyVoice,
      tactic: selectedTactic,
      pitch: selectedPitch,
      spin: selectedSpin,
      algoMode,
      previousDrafts,
    },
    (response) => {
      $("btnRegenerate").disabled = false;
      $("btnInsertReply").disabled = false;
      if ($("btnDrawerGenerate")) $("btnDrawerGenerate").disabled = false;

      if (chrome.runtime.lastError || response?.error) {
        $("status").textContent = formatErrorMessage(
          response?.error || chrome.runtime.lastError.message,
        );
        if (latencyEl) latencyEl.textContent = "Error";
        return;
      }

      const elapsed = ((performance.now() - generationStartTime) / 1000).toFixed(1);
      if (latencyEl) latencyEl.textContent = `Done in ${elapsed}s`;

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
        }
      }

      if (typeof response?.freshness === "number") {
        const freshEl = $("freshnessBadge");
        if (freshEl) freshEl.textContent = `Variation ${response.freshness}%`;
      }

      if (generated && !previousDrafts.includes(generated)) {
        previousDrafts.push(generated);
        if (previousDrafts.length > 5) previousDrafts.shift();
      }

      updateCharCount();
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
  $("copy").textContent = "Copied";
  setTimeout(() => {
    $("copy").textContent = "Copy";
  }, 1200);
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

  const refineStartTime = performance.now();

  const saved = await chrome.storage.local.get([
    "voiceProfile",
    "voiceProfileMarkdown",
    "customInstructions",
  ]);

  chrome.runtime.sendMessage(
    {
      type: "REFINE_REPLY",
      action,
      draft,
      post: currentPost.text,
      authorHandle: currentPost.authorHandle || "",
      cardContext: currentPost.cardContext || null,
      quoteContext: currentPost.quoteContext || null,
      profile: (saved.voiceProfile || saved.voiceProfileMarkdown || "").trim(),
      guidance: saved.customInstructions || "",
      tone: selectedTone,
      style: selectedStyle,
      length: selectedLength,
      allowEmoji,
      useMyVoice,
      algoMode,
      take: userPoint,
      previousDrafts,
    },
    (response) => {
      buttonEl.textContent = originalText;
      buttonEl.disabled = false;

      if (chrome.runtime.lastError || response?.error) {
        $("status").textContent = formatErrorMessage(
          response?.error || chrome.runtime.lastError.message,
        );
        if (latencyEl) latencyEl.textContent = "Error";
        return;
      }

      const elapsed = ((performance.now() - refineStartTime) / 1000).toFixed(1);
      if (latencyEl) latencyEl.textContent = `Done in ${elapsed}s`;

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
        }
      }

      if (typeof response?.freshness === "number") {
        const freshEl = $("freshnessBadge");
        if (freshEl) freshEl.textContent = `Variation ${response.freshness}%`;
      }

      if (refined && !previousDrafts.includes(refined)) {
        previousDrafts.push(refined);
        if (previousDrafts.length > 5) previousDrafts.shift();
      }

      updateCharCount();
      $("status").textContent = "";
    },
  );
}

document.querySelectorAll(".refine-pill").forEach((btn) => {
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

  countEl.textContent = posts.length;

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
    const row = document.createElement("div");
    row.className = "sample-preview-item";
    row.classList.toggle("active", index === postSampleIndex);

    const indexSpan = document.createElement("span");
    indexSpan.className = "sample-index";
    indexSpan.textContent = String(index + 1).padStart(2, "0");

    const snippetSpan = document.createElement("span");
    snippetSpan.className = "sample-snippet";
    snippetSpan.textContent =
      item.text || (typeof item === "string" ? item : "");

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-sample-btn";
    deleteBtn.textContent = "×";
    deleteBtn.title = "Remove this post sample";
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = posts.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedPosts: updated });
      refreshVoiceStudio();
    };

    row.append(indexSpan, snippetSpan, deleteBtn);
    list.appendChild(row);
  });
  $("postsSamplePosition").textContent = `${postSampleIndex + 1} of ${posts.length}`;
}

function renderRepliesPreview(replies, handle) {
  const container = $("repliesPreviewContainer");
  const list = $("repliesPreviewList");
  const countEl = $("repliesPreviewCount");

  countEl.textContent = replies.length;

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
    const row = document.createElement("div");
    row.className = "sample-preview-item";
    row.classList.toggle("active", index === replySampleIndex);

    const indexSpan = document.createElement("span");
    indexSpan.className = "sample-index";
    indexSpan.textContent = String(index + 1).padStart(2, "0");

    const snippetSpan = document.createElement("span");
    snippetSpan.className = "sample-snippet";
    snippetSpan.textContent =
      item.text || (typeof item === "string" ? item : "");

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-sample-btn";
    deleteBtn.textContent = "×";
    deleteBtn.title = "Remove this reply sample";
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = replies.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedReplies: updated });
      refreshVoiceStudio();
    };

    row.append(indexSpan, snippetSpan, deleteBtn);
    list.appendChild(row);
  });
  $("repliesSamplePosition").textContent = `${replySampleIndex + 1} of ${replies.length}`;
}

function moveSample(kind, direction) {
  const isPost = kind === "post";
  const rows = document.querySelectorAll(`#${isPost ? "postsPreviewList" : "repliesPreviewList"} .sample-preview-item`);
  if (!rows.length) return;
  const current = isPost ? postSampleIndex : replySampleIndex;
  const next = (current + direction + rows.length) % rows.length;
  if (isPost) postSampleIndex = next;
  else replySampleIndex = next;
  rows.forEach((row, index) => row.classList.toggle("active", index === next));
  $(`${isPost ? "posts" : "replies"}SamplePosition`).textContent = `${next + 1} of ${rows.length}`;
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
    ? "Hide samples"
    : "Show samples";
};

$("btnToggleRepliesPreview").onclick = () => {
  repliesPreviewVisible = !repliesPreviewVisible;
  $("repliesPreviewList").classList.toggle("hidden", !repliesPreviewVisible);
  $("btnToggleRepliesPreview").textContent = repliesPreviewVisible
    ? "Hide samples"
    : "Show samples";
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
  $("btnScanPosts").textContent = "Stop Scan";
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
      $("btnTogglePostsPreview").textContent = "Hide samples";
    }
  } catch (err) {
    $("postsScanStatus").textContent = err.message || "Scan interrupted.";
  } finally {
    isScanningPosts = false;
    $("btnScanPosts").textContent = "Scan Posts";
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
  $("btnScanReplies").textContent = "Stop Scan";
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
      $("btnToggleRepliesPreview").textContent = "Hide samples";
    }
  } catch (err) {
    $("repliesScanStatus").textContent = err.message || "Scan interrupted.";
  } finally {
    isScanningReplies = false;
    $("btnScanReplies").textContent = "Scan Replies";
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
  $("buildProfileStatus").textContent =
    "Synthesizing voice profile with Gemini…";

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
    $("btnBuildProfile").textContent = "Build / Rebuild Voice Profile";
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
// Initialization
// -------------------------------------------------------------
(async () => {
  await updateVoiceHeaderPill();
  await loadDialSettings();
  refreshPost();
})();
