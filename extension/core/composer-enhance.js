import { replyContextPayload } from "./post-context.js";
import { sanitizeReplyText } from "./reply-text.js";
import { mountReplyFeedback } from "./reply-feedback.js";
import {
  dispatchPasteEvent,
  getEditableComposer,
  NATIVE_COMPOSER,
  registerReplyEditor,
  verifyComposerContent,
} from "./composer-insertion.js";

function getDraftText(composer) {
  if (!composer) return "";
  return composer.tagName === "TEXTAREA" || composer.tagName === "INPUT"
    ? (composer.value || "")
    : (composer.innerText || "");
}

export function replaceDraftText(composer, text) {
  composer.focus();
  if (composer.tagName === "TEXTAREA" || composer.tagName === "INPUT") {
    const proto = composer.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(composer, text);
    else composer.value = text;
    composer.dispatchEvent(new Event("input", { bubbles: true }));
    composer.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  const selection = composer.ownerDocument.getSelection();
  if (!selection || composer.ownerDocument.activeElement !== composer) return false;
  const range = composer.ownerDocument.createRange();
  range.selectNodeContents(composer);
  selection.removeAllRanges();
  selection.addRange(range);
  return composer.ownerDocument.execCommand("insertText", false, text);
}

async function applyTextToComposer(composer, text) {
  try {
    dispatchPasteEvent(composer, text, "replace");
    if (await verifyComposerContent(composer, text, 180, true)) return true;
  } catch {
    // Fall through to execCommand fallback below.
  }
  try {
    replaceDraftText(composer, text);
    return await verifyComposerContent(composer, text, 140, true);
  } catch {
    return false;
  }
}

export const EDIT_ACTIONS = [
  ["grammar", "Fix grammar"], ["shorter", "Shorter"], ["longer", "Longer"], ["rephrase", "Rephrase"],
];
export const TONE_ACTIONS = [
  ["casual", "Casual"], ["witty", "Witty"], ["professional", "Professional"], ["bolder", "Bolder"],
];
export const ENHANCEMENT_ACTIONS = [...EDIT_ACTIONS, ...TONE_ACTIONS];

const ACTION_LABELS = Object.fromEntries(ENHANCEMENT_ACTIONS);

const icons = {
  grammar: "M3 4h9M7.5 4v12m3-7 3 3 5-5",
  shorter: "M4 5h12M4 10h8M4 15h4",
  longer: "M4 5h4m-4 5h8m-8 5h12",
  rephrase: "M4 7h12l-3-3m3 9H4l3 3",
  casual: "M16 5H4v8h3v3l4-3h5zM7 9h6",
  witty: "M11 2 4 11h5l-1 7 8-10h-5z",
  professional: "M3 7h14v9H3zm4 0V4h6v3M3 11h14",
  bolder: "M6 4h5a3 3 0 0 1 0 6H6zm0 6h6a3 3 0 0 1 0 6H6z",
};

const iconMarkup = (action) =>
  `<svg class="chip-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${icons[action]}"/></svg>`;

function findToolbar(composer, selector) {
  // X places its toolbar beside the editor, not around the editable element.
  for (let scope = composer.parentElement; scope; scope = scope.parentElement) {
    if (scope.matches('[role="dialog"], [data-testid="primaryColumn"], main, body')) break;
    if (scope.querySelectorAll(selector).length !== 1) break;
    const toolbar = scope.querySelector('[data-testid="toolBar"]');
    if (toolbar && !toolbar.contains(composer)) {
      let branch = toolbar;
      while (branch.parentElement !== scope) branch = branch.parentElement;
      return branch;
    }
  }
  return null;
}

function parseOpaqueRgb(color) {
  if (!color || color === "transparent") return null;
  const match = color.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i);
  if (!match) return null;
  const alphaRaw = match[4];
  if (alphaRaw !== undefined) {
    const alpha = alphaRaw.endsWith("%") ? parseFloat(alphaRaw) / 100 : parseFloat(alphaRaw);
    if (!Number.isFinite(alpha) || alpha < 0.1) return null;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function detectSurfaceTheme(host) {
  for (let surface = host.parentElement; surface; surface = surface.parentElement) {
    const rgb = parseOpaqueRgb(getComputedStyle(surface).backgroundColor);
    if (!rgb) continue;
    const brightness = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
    if (brightness > 150) return "light";
    if (brightness > 18) return "dim";
    return "black";
  }
  return "light";
}

// Existing X text is always the edit target. With an empty composer, assume
// the user's own words are a draft unless they explicitly ask for generation.
function requestsReply(input) {
  // Ignore polite framing but keep the original words in the request.
  const words = input
    .replace(/^(?:(?:please|can you|could you|can we|for (?:this|the) (?:post|tweet)|in (?:this|the) reply)[, :]+)+/i, "")
    .trim();
  return [
    /^(?:ask\b(?!\s+(?:yourself|me)\b)|tell (?:him|her|them|the author)\b)/i,
    /^(?:write|compose|draft|generate|suggest|give me|come up with)\s+.{0,65}\b(?:reply|question|comment|response|answer|ans|comeback|point|joke|take)\b/i,
    /^(?:write|reply|respond|say)\s+(?:that|something|this|about|it|like|how|why|in|as|i|we)\b/i,
    /^(?:reply|respond|answer) (?:to|with|in|that|saying|like|as|about|this)\b/i,
    /^(?:(?:a|an) )?(?:funny|witty|short|casual|professional) (?:reply|response|answer)\b/i,
    /^(?:what (?:should|can) i (?:say|reply)|how (?:should|can|do) i (?:respond|reply))\b/i,
    /^(?:offer (?:a |an )?(?:respectful )?(?:counterpoint|alternative)|from (?:the|a) perspective of|keep it (?:sharp|grounded|witty)|end with (?:a|an) .+question)\b/i,
  ].some(pattern => pattern.test(words));
}

const namedEdits = [
  ["grammar", /^(?:fix (?:the |my )?)?(?:grammar|grammer|spelling|typos)$/i],
  ["shorter", /^(?:shorter|shorten)$/i],
  ["longer", /^(?:longer|expand)$/i],
  ["rephrase", /^(?:rephrase|rewrite)$/i],
  ["witty", /^(?:witty|funnier)$/i],
  ["casual", /^casual$/i],
  ["professional", /^professional$/i],
  ["bolder", /^(?:bold|bolder)$/i],
];

export function namedEdit(input) {
  const command = input.trim().replace(/^please\s+/i, "").replace(/^make (?:it|this|my draft) (?:more )?/i, "")
    .replace(/[.!?]+$/, "").replace(/ (?:it|this|my draft)$/i, "");
  return namedEdits.find(([, pattern]) => pattern.test(command))?.[0];
}

const editOnly = /^(?:please\s+)?(?:(?:make (?:it|this) )?punchier|polish(?: it| this| my draft)?|(?:add|remove|no) emojis?)[.!?]*$/i;

// Split only unambiguous edit requests. A question, a colon, or a dash
// by itself is ordinary draft punctuation.
export function inlineDraftParts(input) {
  const parts = input.match(/^(.+?)(?:\s*[:\n]\s*|\s+[-—]\s+)(.+)$/su);
  if (parts) {
    const prefix = parts[1].trim(), body = parts[2].trim();
    if (/^(?:my )?(?:draft|reply|answer)$/i.test(prefix)) return { draft: body, action: "polish" };
    const action = namedEdit(prefix);
    if (action || /^(?:please )?(?:polish|enhance|clean up)(?: this| my draft)?$/i.test(prefix)) {
      return { draft: body, action: action || "polish" };
    }
    const trailing = namedEdit(body);
    if (trailing && /^(?:please )?(?:make (?:it|this)|fix |rephrase|shorten|expand)/i.test(body)) {
      return { draft: prefix, action: trailing };
    }
  }
  const grammar = input.match(/^(?:please\s+)?fix (?:my |the )?(?:grammar|grammer|spelling|typos)\s+(?:in (?:this|my draft)\s+)?(.+)$/is);
  return grammar ? { draft: grammar[1].trim(), action: "grammar" } : { draft: input, action: "polish" };
}

export function resolveSteerMode(draftText, post, input = "", override = "") {
  if (String(draftText || "").trim()) return "enhance";
  if (override === "polish") return "polish";
  if (override === "generate") return post ? "generate" : "none";
  const words = input.trim();
  if (/^(?:my )?(?:draft|reply|answer)\s*:/i.test(words)) return "polish";
  if (namedEdit(words) || editOnly.test(words)) return "needsDraft";
  if (words && !requestsReply(words)) return "polish";
  return post ? "generate" : "none";
}

// Edits only need reference text. Generation and custom refinements use the
// full sidepanel payload, including media and thread comments, via replyContextPayload.
export function editContext(context, action) {
  const post = context?.text?.slice(0, 4000) || null;
  if (action === "grammar" || !context) return { post };
  return {
    post,
    references: {
      author: context.authorHandle?.slice(0, 100),
      quote: context.quoteContext?.slice(0, 800),
      parent: context.parentContext?.slice(-1000),
      card: (context.cardTitle || context.cardContext)?.slice(0, 400),
      media: (context.imageAlt || context.videoTranscript)?.slice(0, 600),
    },
  };
}

export function canApplyEnhancement(composer, snapshot, revision, currentRevision) {
  return Boolean(composer?.isConnected && revision === currentRevision && getDraftText(composer) === snapshot);
}

function buildContextBadges(context, includeRich) {
  if (!context) return [];
  const badges = [];
  if (context.text) badges.push("Post");
  if (includeRich) {
    if (context.isGif) badges.push("GIF");
    else if (context.hasVideo) badges.push("Video");
    else if (context.hasImage || context.images?.length) badges.push("Image");
    if (context.threadComments?.length) badges.push("Thread");
  }
  return badges;
}

const IS_MAC = typeof navigator !== "undefined" &&
  /mac|iphone|ipad|ipod/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "");

const APPLY_SHORTCUT = IS_MAC ? "⌘↵" : "Ctrl↵";

const PANEL_STYLES = `
  :host {
    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
    padding-block: 4px 8px;
    font: 12px/1.35 var(--one-reply-font, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    color: var(--fg);
    --ease: cubic-bezier(0.23, 1, 0.32, 1);

    /* Daylight Craft (X Light) defaults */
    --fg: #112739;
    --muted: #465d70;
    --muted-strong: #233c52;
    --faint: #647b8f;
    --surface: #f7fafd;
    --inner-bg: #ffffff;
    --soft-bg: #f1f6fb;
    --tile-bg: #ffffff;
    --tile-bg-hover: #eef5fc;
    --border: #dce5ec;
    --border-strong: #c5d5e3;
    --accent: #1657a5;
    --accent-strong: #12467c;
    --accent-bg: #eaf4ff;
    --accent-border: #bddaf5;
    --cta-bg: #112739;
    --cta-hover: #1b3a54;
    --cta-fg: #ffffff;
    --good: #0f7651;
    --good-bg: #eaf8f2;
    --danger-fg: #b42336;
    --warn: #9a5b13;
    --sk-1: #e8f0f7;
    --sk-2: #cfe6fc;
    --shell-shadow: 0 1px 2px rgba(17, 39, 57, 0.04);
  }

  :host([data-theme="dim"]) {
    --fg: #eef5fc;
    --muted: rgba(226, 238, 250, 0.64);
    --muted-strong: rgba(236, 244, 252, 0.88);
    --faint: rgba(203, 222, 240, 0.52);
    --surface: rgba(25, 39, 52, 0.92);
    --inner-bg: #13202c;
    --soft-bg: rgba(186, 224, 255, 0.055);
    --tile-bg: rgba(31, 48, 66, 0.84);
    --tile-bg-hover: rgba(41, 63, 86, 0.96);
    --border: rgba(186, 224, 255, 0.13);
    --border-strong: rgba(186, 224, 255, 0.25);
    --accent: #7cc4fa;
    --accent-strong: #38a3f1;
    --accent-bg: rgba(56, 163, 241, 0.14);
    --accent-border: rgba(56, 163, 241, 0.34);
    --cta-bg: #eef5fc;
    --cta-hover: #dbe9f7;
    --cta-fg: #0b131d;
    --good: #34d399;
    --good-bg: rgba(52, 211, 153, 0.13);
    --danger-fg: #f87171;
    --warn: #fbbf24;
    --sk-1: rgba(186, 224, 255, 0.07);
    --sk-2: rgba(56, 163, 241, 0.22);
    --shell-shadow: 0 2px 10px -4px rgba(0, 0, 0, 0.38);
  }

  :host([data-theme="black"]) {
    --fg: #eff3f4;
    --muted: rgba(231, 233, 234, 0.62);
    --muted-strong: rgba(239, 243, 244, 0.88);
    --faint: rgba(190, 206, 222, 0.50);
    --surface: #0d131a;
    --inner-bg: #070b10;
    --soft-bg: rgba(186, 224, 255, 0.05);
    --tile-bg: rgba(22, 33, 46, 0.86);
    --tile-bg-hover: rgba(31, 47, 65, 0.96);
    --border: rgba(186, 224, 255, 0.12);
    --border-strong: rgba(186, 224, 255, 0.24);
    --accent: #7cc4fa;
    --accent-strong: #38a3f1;
    --accent-bg: rgba(56, 163, 241, 0.14);
    --accent-border: rgba(56, 163, 241, 0.34);
    --cta-bg: #eff3f4;
    --cta-hover: #d7dbdc;
    --cta-fg: #0f1419;
    --good: #34d399;
    --good-bg: rgba(52, 211, 153, 0.13);
    --danger-fg: #f87171;
    --warn: #fbbf24;
    --sk-1: rgba(186, 224, 255, 0.065);
    --sk-2: rgba(56, 163, 241, 0.22);
    --shell-shadow: 0 2px 12px -4px rgba(0, 0, 0, 0.55);
  }

  :host([hidden]), [hidden], .message:empty { display: none !important; }
  * { box-sizing: border-box; }

  .shell {
    display: flex;
    flex-direction: column;
    gap: 0;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    box-shadow: var(--shell-shadow);
    transition: border-color .18s var(--ease), box-shadow .18s var(--ease), background-color .18s var(--ease);
  }
  .shell[data-empty="true"] {
    padding: 5px;
    border-radius: 11px;
  }
  .shell:focus-within {
    border-color: var(--border-strong);
  }

  .tools { display: flex; flex-direction: column; min-inline-size: 0; }
  .draft-head { display: flex; min-inline-size: 0; inline-size: 100%; }
  .shell[data-has-pills="false"] .draft-head { display: none; }
  .shell[data-has-pills="false"] .actions { display: none !important; }
  .shell[data-has-pills="false"] .steer-block { margin: 0; padding: 0; border: 0; }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-inline-size: 0;
    flex: 1;
    inline-size: 100%;
  }
  .action-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-inline-size: 0;
  }
  .group-tag {
    flex: none;
    inline-size: 28px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--faint);
    user-select: none;
  }
  .action-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    min-inline-size: 0;
    flex: 1;
  }
  .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }

  button {
    appearance: none;
    display: inline-flex;
    gap: 4.5px;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: 8px;
    min-block-size: 26px;
    padding: 0 9px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    user-select: none;
    transition: background-color .15s var(--ease), border-color .15s var(--ease), color .15s var(--ease), transform .14s var(--ease), opacity .15s var(--ease);
  }
  button:not(:disabled):active { transform: scale(0.97); }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  button:disabled { opacity: .44; cursor: not-allowed; }
  .primary:disabled, .secondary:disabled { opacity: .5; cursor: default; }

  /* Compact Craft Pills (2 rows, all 8 visible) */
  .chip {
    position: relative;
    inline-size: auto;
    border-color: var(--border);
    border-radius: 999px;
    background: var(--tile-bg);
    color: var(--muted-strong);
    font-size: 11.5px;
    min-block-size: 26px;
    padding: 0 9px;
  }
  .chip:hover:not(:disabled) {
    background: var(--tile-bg-hover);
    border-color: var(--border-strong);
    color: var(--fg);
  }
  .chip[aria-pressed="true"] {
    background: var(--accent-bg);
    border-color: var(--accent-border);
    color: var(--accent);
    font-weight: 600;
  }
  .chip.is-loading {
    opacity: 1 !important;
    background: var(--accent-bg);
    border-color: var(--accent);
    color: var(--accent);
    font-weight: 600;
  }
  .chip-icon { inline-size: 12px; block-size: 12px; flex: none; opacity: .72; }
  .chip:hover:not(:disabled) .chip-icon, .chip[aria-pressed="true"] .chip-icon { opacity: 1; }
  .chip.is-loading .chip-icon { display: none; }
  .chip.is-loading::before {
    content: "";
    inline-size: 10px;
    block-size: 10px;
    flex: none;
    border-radius: 999px;
    border: 1.5px solid currentColor;
    border-top-color: transparent;
    animation: or-spin .65s linear infinite;
  }
  @keyframes or-spin { to { transform: rotate(360deg); } }

  /* Unified Command Bar */
  .steer-block {
    display: flex;
    flex-direction: column;
    margin-top: 7px;
    padding-top: 7px;
    border-top: 1px solid var(--border);
  }
  .steer-field {
    display: flex;
    align-items: center;
    gap: 6px;
    min-inline-size: 0;
    inline-size: 100%;
    min-block-size: 36px;
    padding: 3px 4px 3px 8px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--inner-bg);
    transition: border-color .16s var(--ease), box-shadow .16s var(--ease), background-color .16s var(--ease);
  }
  .steer-field:hover { border-color: var(--border-strong); }
  .steer-field:focus-within {
    border-color: var(--accent-border);
    box-shadow: 0 0 0 3px var(--accent-bg);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 20px;
    block-size: 20px;
    flex: none;
    color: var(--accent);
    opacity: .92;
  }
  .brand svg { inline-size: 13px; block-size: 13px; fill: currentColor; }
  .steer-input {
    min-inline-size: 0;
    flex: 1;
    inline-size: 100%;
    min-block-size: 28px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--fg);
    font: inherit;
    font-size: 12.5px;
    outline: none;
  }
  .steer-input::placeholder { color: var(--faint); }
  .steer-field:has(.steer-input:disabled) { opacity: .72; }

  .steer-mode {
    flex: none;
    padding: 0 7px;
    min-block-size: 24px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--muted-strong);
    background: var(--soft-bg);
    border: 1px solid var(--border);
  }
  .steer-mode:hover:not(:disabled) {
    border-color: var(--border-strong);
    color: var(--fg);
  }

  .draft-btn {
    flex: none;
    min-block-size: 26px;
    padding: 0 10px;
    border-radius: 7px;
    background: var(--cta-bg);
    color: var(--cta-fg);
    font-size: 11.5px;
    font-weight: 600;
  }
  .draft-btn:hover:not(:disabled) { background: var(--cta-hover); }
  .draft-btn svg { inline-size: 12px; block-size: 12px; flex: none; }

  .steer-submit {
    flex: none;
    inline-size: 26px;
    block-size: 26px;
    min-block-size: 26px;
    padding: 0;
    border-radius: 7px;
    background: var(--cta-bg);
    color: var(--cta-fg);
  }
  .steer-submit svg { inline-size: 13px; block-size: 13px; }
  .steer-submit:hover:not(:disabled) { background: var(--cta-hover); }
  .steer-submit:disabled {
    opacity: .65;
    background: var(--soft-bg);
    color: var(--faint);
    cursor: default;
  }

  .hide-tools-btn {
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    min-block-size: 24px;
    padding: 0;
    border-radius: 6px;
    color: var(--faint);
    background: transparent;
  }
  .hide-tools-btn svg { inline-size: 13px; block-size: 13px; flex: none; }
  .hide-tools-btn:hover:not(:disabled) {
    background: var(--soft-bg);
    color: var(--fg);
  }

  /* Preview / Status / Loading Tray */
  .divider-area {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .status-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-block-size: 20px;
    flex-wrap: wrap;
  }
  .dot {
    inline-size: 6px;
    block-size: 6px;
    border-radius: 999px;
    background: var(--accent);
    flex: none;
  }
  .dot[data-tone="good"] { background: var(--good); }
  .dot[data-tone="error"] { background: var(--danger-fg); }
  .dot[data-busy="true"] { animation: or-pulse 1s ease-in-out infinite; }
  @keyframes or-pulse {
    0%, 100% { opacity: .35; transform: scale(.85); }
    50% { opacity: 1; transform: scale(1.15); }
  }
  .message {
    margin: 0;
    font-size: 11.5px;
    font-weight: 500;
    color: var(--muted-strong);
  }
  .meta-right {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-inline-start: auto;
    flex-wrap: wrap;
  }
  .context-badges {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .ctx-tag {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--soft-bg);
    color: var(--muted);
    font-size: 10px;
    font-weight: 600;
    line-height: 1.4;
  }
  .char-count {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-variant-numeric: tabular-nums;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--faint);
  }
  .char-count[data-level="warn"] { color: var(--warn); }
  .char-count[data-level="over"] { color: var(--danger-fg); }

  /* Sidepanel-style Polarity Slot Skeleton */
  .shimmer-wrap {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 10px 11px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--inner-bg);
  }
  .slot-row { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .polarity-slot {
    display: inline-block;
    block-size: 11px;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--sk-1) 20%, var(--sk-2) 50%, var(--sk-1) 80%);
    background-size: 220% 100%;
    animation: or-shimmer 1.25s infinite linear;
  }
  @keyframes or-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  .preview {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--accent-border);
    background: var(--inner-bg);
    color: var(--fg);
    font-size: 13.5px;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    max-block-size: 170px;
    overflow: auto;
    user-select: text;
    -webkit-user-select: text;
  }

  .result-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .primary {
    background: var(--cta-bg);
    color: var(--cta-fg);
    font-weight: 600;
    font-size: 12px;
    min-block-size: 28px;
    padding: 0 11px;
    border-radius: 8px;
  }
  .primary:hover:not(:disabled) { background: var(--cta-hover); }
  .keycap {
    display: inline-flex;
    align-items: center;
    padding: 1px 4px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--cta-fg) 18%, transparent);
    color: var(--cta-fg);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.5px;
    line-height: 1.2;
    opacity: .85;
  }
  .secondary {
    border-color: var(--border);
    background: var(--tile-bg);
    color: var(--muted-strong);
    font-size: 11.5px;
    font-weight: 500;
    min-block-size: 28px;
    padding: 0 9px;
    border-radius: 8px;
  }
  .secondary:hover:not(:disabled) {
    color: var(--fg);
    border-color: var(--border-strong);
    background: var(--tile-bg-hover);
  }
  .secondary svg { inline-size: 12px; block-size: 12px; flex: none; }
  .stop-btn, .undo-btn {
    min-block-size: 22px;
    padding: 0 8px;
    font-size: 11px;
    border-radius: 6px;
  }
  .account { align-self: flex-start; margin-top: 2px; }

  @media (max-width: 440px) {
    .group-tag { display: none; }
  }
  @media (pointer: coarse) {
    .actions, .row, .action-row { gap: 7px; }
    button { min-block-size: 34px; padding: 0 10px; }
    .steer-field { min-block-size: 40px; }
    .steer-input { min-block-size: 34px; }
    .steer-submit { inline-size: 32px; block-size: 32px; min-block-size: 32px; padding: 0; }
    .hide-tools-btn { inline-size: 30px; block-size: 30px; min-block-size: 30px; padding: 0; }
    .draft-btn { min-block-size: 32px; }
  }
`;

export function startComposerEnhance({ send, openPanel, getPostContext, onHideTools }) {
  const instances = new Map();
  const selector = [
    NATIVE_COMPOSER,
    'textarea[placeholder*="reply" i]',
    'textarea[aria-label*="reply" i]',
    'textarea[placeholder*="post" i]',
  ].join(", ");
  let timer;

  // X does not always wrap the reply box in a dialog, and the URL can stay on
  // the timeline. A nearby "Replying to" label is the most reliable cue.
  function hasReplyCue(composer) {
    let scope = composer.parentElement;
    for (let depth = 0; scope && depth < 8; depth++, scope = scope.parentElement) {
      if (scope.closest('[role="dialog"]')) return false;
      if (/replying to/i.test((scope.innerText || "").slice(0, 200))) return true;
      if (scope.matches("article, main, body")) return false;
    }
    return false;
  }

  function mount(composer) {
    if (instances.has(composer) || !composer.isConnected) return;
    const dialog = composer.closest('[role="dialog"]');
    const isReply = dialog
      ? Boolean(dialog.querySelector('article, [data-testid="reply"]') || /replying to/i.test(dialog.textContent || ""))
      : /\/status\/\d+/.test(location.pathname) || hasReplyCue(composer);
    if (!isReply) return;
    const toolbar = findToolbar(composer, selector);
    const anchorParent = toolbar ? toolbar.parentElement : composer.parentElement?.parentElement;
    const existingHosts = anchorParent
      ? Array.from(anchorParent.querySelectorAll('[data-onereply-enhance="true"]')).filter(
          (el) => el.parentElement === anchorParent,
        )
      : [];
    if (
      existingHosts.some((el) =>
        Array.from(instances.values()).some((inst) => inst.host === el),
      )
    ) {
      return;
    }
    for (const stale of existingHosts) stale.remove();

    const host = document.createElement("div");
    host.dataset.onereplyEnhance = "true";
    host.hidden = false;
    host.style.cssText = "width:100%;min-width:0;align-self:stretch;box-sizing:border-box";
    if (toolbar) toolbar.before(host);
    else composer.parentElement.after(host);

    const editorStyle = getComputedStyle(composer);
    host.style.setProperty("--one-reply-font", editorStyle.fontFamily);
    const syncTheme = () => {
      const theme = detectSurfaceTheme(host);
      if (host.dataset.theme !== theme) host.dataset.theme = theme;
    };
    syncTheme();

    // X's composer container focuses its own editor on pointer and key events.
    // The events of this panel must not reach it, or typing goes to X instead
    // of the instruction field. Bubble phase: the panel's own buttons run first.
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "keydown", "keypress", "keyup", "beforeinput", "input"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }

    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>${PANEL_STYLES}</style>
    <div class="shell" data-empty="true" data-has-pills="false">
      <div class="tools">
        <div class="draft-head">
          <div class="actions" hidden>
            <div class="action-line">
              <span class="group-tag" aria-hidden="true">Edit</span>
              <div class="action-row" data-group="edit" role="group" aria-label="Edit this draft"></div>
            </div>
            <div class="action-line">
              <span class="group-tag" aria-hidden="true">Tone</span>
              <div class="action-row" data-group="tone" role="group" aria-label="Change the tone"></div>
            </div>
          </div>
        </div>
        <div class="steer-block">
          <div class="steer-form" role="group" aria-label="Instruction for OneReply">
            <div class="steer-field">
              <span class="brand" title="OneReply">
                <svg viewBox="0 0 122 126" aria-hidden="true"><path d="M33.5 0C15 0 0 13 0 29v27h34V29H19C19 20 25 10 33.5 0ZM81.5 0C63 0 48 13 48 29v27h34V29H67c0-9 6-19 14.5-29ZM42 71l80-7v35l-27 27V85H42Z"/></svg>
              </span>
              <input class="steer-input" type="text" maxlength="500" autocomplete="off" spellcheck="false"
                enterkeyhint="send"
                placeholder="Add a take, paste a draft, or click Draft…"
                aria-label="Polish your words or ask for a reply" />
              <button type="button" class="steer-mode" hidden></button>
              <button type="button" class="draft-btn" title="Draft a reply for this post" aria-label="Draft reply" hidden>Draft</button>
              <button class="steer-submit" type="button" title="Apply instruction (Enter)" aria-label="Apply instruction" disabled>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h12m-4-4 4 4-4 4"/></svg>
              </button>
              <button class="hide-tools-btn" type="button" title="Hide OneReply tools on this page until refresh" aria-label="Hide OneReply tools on this page until refresh">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="divider-area" hidden>
        <div class="status-line">
          <span class="dot" hidden></span>
          <p class="message" role="status"></p>
          <button class="secondary undo-btn" type="button" hidden>Undo</button>
          <span class="meta-right">
            <span class="context-badges" hidden></span>
            <span class="char-count" hidden></span>
            <button class="secondary stop-btn" type="button" title="Cancel request (Esc)" hidden>Stop</button>
          </span>
        </div>
        <div class="shimmer-wrap" hidden>
          <div class="slot-row">
            <span class="polarity-slot" style="inline-size:52px"></span>
            <span class="polarity-slot" style="inline-size:84px"></span>
            <span class="polarity-slot" style="inline-size:44px"></span>
            <span class="polarity-slot" style="inline-size:66px"></span>
          </div>
          <div class="slot-row">
            <span class="polarity-slot" style="inline-size:74px"></span>
            <span class="polarity-slot" style="inline-size:48px"></span>
            <span class="polarity-slot" style="inline-size:62px"></span>
          </div>
        </div>
        <div class="preview" hidden></div>
        <div class="result-foot" hidden>
          <div class="row" hidden>
            <button class="primary" type="button">Apply <span class="keycap">${APPLY_SHORTCUT}</span></button>
            <button class="secondary retry" type="button" title="Try a different version">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v4.5h4.5M16 10a6 6 0 0 1-10.3 4.2M16 16v-4.5h-4.5M4 10a6 6 0 0 1 10.3-4.2"/></svg>
              Retry
            </button>
            <button class="secondary dismiss" type="button" title="Dismiss preview (Esc)">Dismiss</button>
          </div>
        </div>
        <button class="secondary account" type="button" hidden>Open OneReply</button>
      </div>
    </div>`;

    const shell = root.querySelector(".shell");
    const actions = root.querySelector(".actions");
    const dividerArea = root.querySelector(".divider-area");
    const dot = root.querySelector(".dot");
    const message = root.querySelector(".message");
    const undoBtn = root.querySelector(".undo-btn");
    const stopBtn = root.querySelector(".stop-btn");
    const contextBadges = root.querySelector(".context-badges");
    const charCount = root.querySelector(".char-count");
    const shimmer = root.querySelector(".shimmer-wrap");
    const preview = root.querySelector(".preview");
    const resultFoot = root.querySelector(".result-foot");
    const feedback = document.createElement("div");
    resultFoot.append(feedback);
    const showFeedback = mountReplyFeedback(feedback, send);
    const row = root.querySelector(".row");
    const apply = root.querySelector(".primary");
    const retryBtn = root.querySelector(".retry");
    const dismiss = root.querySelector(".dismiss");
    const account = root.querySelector(".account");
    const modeButton = root.querySelector(".steer-mode");
    const draftBtn = root.querySelector(".draft-btn");
    const steerInput = root.querySelector(".steer-input");
    const steerSubmit = root.querySelector(".steer-submit");
    const hideToolsBtn = root.querySelector(".hide-tools-btn");

    let modeOverride = "";
    let revision = 0, busy = false, applying = false, snapshot = "", requestRevision = 0, result = "";
    let selectedAction = null;
    let inlineSource = "", inlineInput = "";
    let activeRequestId = null;
    let requestSeq = 0;
    let lastOperation = null;
    let seenDrafts = [];
    let undoState = null;
    let undoTimer = null;
    let statusTone = "neutral";
    let activeBadges = [];

    function clearUndo() {
      if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
      undoState = null;
      undoBtn.hidden = true;
    }

    function clearPreviewState(clearMsg = true) {
      showFeedback(undefined);
      activeBadges = [];
      result = "";
      selectedAction = null;
      lastOperation = null;
      seenDrafts = [];
      shimmer.hidden = true;
      resultFoot.hidden = true;
      preview.hidden = true;
      row.hidden = true;
      contextBadges.hidden = true;
      charCount.hidden = true;
      if (clearMsg) {
        message.textContent = "";
        statusTone = "neutral";
      }
    }

    function cancelActiveRequest(showMessage = false) {
      if (!busy) return;
      const reqId = activeRequestId;
      activeRequestId = null;
      requestSeq++;
      busy = false;
      shimmer.hidden = true;
      stopBtn.hidden = true;
      selectedAction = null;
      if (reqId) send({ type: "CANCEL_INLINE_REQUEST", requestId: reqId }, () => {});
      if (showMessage) {
        message.textContent = "Cancelled.";
        statusTone = "neutral";
      }
      update();
    }

    function renderBadgesAndCount() {
      if (result && !preview.hidden) {
        contextBadges.innerHTML = "";
        for (const label of activeBadges) {
          const tag = document.createElement("span");
          tag.className = "ctx-tag";
          tag.textContent = label;
          contextBadges.append(tag);
        }
        contextBadges.hidden = activeBadges.length === 0;
        const len = result.length;
        charCount.textContent = `${len}/280`;
        charCount.dataset.level = len > 280 ? "over" : len > 250 ? "warn" : "ok";
        charCount.hidden = false;
      } else {
        contextBadges.hidden = true;
        charCount.hidden = true;
      }
    }

    function update() {
      syncTheme();
      const draftNow = getDraftText(composer).trim();
      const empty = !draftNow;
      const hasPreview = Boolean(result && !preview.hidden);
      const hasPills = !empty || hasPreview;
      const hasResult = hasPreview || !row.hidden;
      const hasMessage = Boolean(message.textContent.trim());
      const showDivider = busy || hasResult || hasMessage || !account.hidden || Boolean(undoState);
      const typed = steerInput.value.trim();

      dividerArea.hidden = !showDivider;
      dot.hidden = !hasMessage && !busy;
      dot.dataset.busy = String(busy);
      dot.dataset.tone = statusTone;
      stopBtn.hidden = !busy;
      undoBtn.hidden = busy || !undoState;

      host.hidden = false;
      shell.dataset.empty = String(empty && !hasPreview && !showDivider);
      shell.dataset.hasPills = String(hasPills);
      actions.hidden = !hasPills;

      actions.querySelectorAll("button").forEach((button) => {
        const isCurrent = button.dataset.action === selectedAction;
        button.disabled = busy || applying || !hasPills;
        button.setAttribute("aria-pressed", String(isCurrent));
        button.classList.toggle("is-loading", Boolean(busy && isCurrent));
      });

      steerInput.disabled = busy || applying;
      if (!empty || !typed) modeOverride = "";
      const showModeToggle = empty && !hasPreview && Boolean(typed);
      modeButton.hidden = !showModeToggle;
      modeButton.disabled = busy || applying;
      if (showModeToggle) {
        const writing = resolveSteerMode("", true, steerInput.value, modeOverride) === "generate";
        modeButton.textContent = writing ? "Write ↔" : "Edit ↔";
        modeButton.title = writing
          ? "Writing a new reply. Switch to editing your words."
          : "Editing your words. Switch to writing a new reply.";
        modeButton.setAttribute("aria-label", modeButton.title);
      }

      const showQuickDraft = empty && !hasPreview && !typed;
      draftBtn.hidden = !showQuickDraft;
      draftBtn.disabled = busy || applying;

      steerSubmit.hidden = showQuickDraft;
      steerSubmit.disabled = busy || applying || !typed;

      if (hasPreview) {
        steerInput.placeholder = "Refine this preview… (e.g. shorter, add question)";
        steerInput.setAttribute("aria-label", "Refine this preview");
      } else if (empty) {
        steerInput.placeholder = "Add a take, paste a draft, or click Draft…";
        steerInput.setAttribute("aria-label", "Polish your words or ask for a reply");
      } else {
        steerInput.placeholder = "Tweak this reply… (e.g. punchier, no emojis)";
        steerInput.setAttribute("aria-label", "Change this draft");
      }

      retryBtn.disabled = busy || applying || !lastOperation;

      if (!applying && result && !canApplyEnhancement(composer, snapshot, requestRevision, revision)) {
        apply.disabled = true;
        message.textContent = "Your draft changed. Choose an action to try again.";
        statusTone = "neutral";
      }

      renderBadgesAndCount();
    }

    function runRequest({ request, statusText, successLabel, context, richContext, opMeta, onSuccess }) {
      clearUndo();
      if (busy) cancelActiveRequest(false);

      const seq = ++requestSeq;
      const startedAt = performance.now();
      const requestId = request.requestId || crypto.randomUUID();
      request.requestId = requestId;
      activeRequestId = requestId;
      lastOperation = opMeta;

      showFeedback(undefined);
      activeBadges = buildContextBadges(context, richContext);
      snapshot = getDraftText(composer);
      requestRevision = revision;
      result = "";
      resultFoot.hidden = true;
      preview.hidden = true;
      row.hidden = true;
      shimmer.hidden = false;
      account.hidden = true;
      busy = true;
      statusTone = "neutral";
      message.textContent = statusText;
      update();

      send(request, (response, error) => {
        if (seq !== requestSeq) return;
        activeRequestId = null;
        busy = false;
        shimmer.hidden = true;
        if (!composer.isConnected || !host.isConnected) return;
        if (response?.cancelled) {
          selectedAction = null;
          update();
          return;
        }
        const errText = typeof error === "string" && error.trim()
          ? error
          : error?.message || (typeof response?.error === "string" ? response.error : response?.error?.message) || "";
        if (response?.noChange && !error && !response.error) {
          message.textContent = response.message;
          statusTone = "good";
          selectedAction = null;
          // A draft typed here still needs a way into the empty X composer.
          if (inlineSource) {
            result = inlineSource;
            preview.textContent = result;
            resultFoot.hidden = preview.hidden = row.hidden = false;
            apply.disabled = false;
          }
          update();
          return;
        }
        if (error || response?.error || !response?.text) {
          message.textContent = errText || "Could not enhance this draft. Try again.";
          statusTone = "error";
          selectedAction = null;
          account.hidden = !(
            [401, 403, 429].includes(response?.status) ||
            /sign in|allowance|limit|session/i.test(errText)
          );
          update();
          return;
        }
        const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
        showFeedback(response.outputId);
        result = sanitizeReplyText(response.text).trim();
        preview.textContent = result;
        resultFoot.hidden = preview.hidden = row.hidden = false;
        apply.disabled = false;
        statusTone = "good";
        message.textContent = `${successLabel} · ${elapsedSec}s`;
        onSuccess?.();
        update();
      });
    }

    async function handleApply() {
      if (busy || applying || !result || !canApplyEnhancement(composer, snapshot, requestRevision, revision)) {
        update();
        return;
      }
      const previousText = getDraftText(composer);
      const nextText = result;
      applying = true;
      apply.disabled = dismiss.disabled = retryBtn.disabled = true;
      update();
      const inserted = await applyTextToComposer(composer, nextText);
      applying = false;
      dismiss.disabled = false;
      apply.disabled = false;
      retryBtn.disabled = false;

      if (inserted && inlineSource && steerInput.value.trim() === inlineInput) {
        steerInput.value = "";
      }
      if (inserted) {
        clearPreviewState(false);
        statusTone = "good";
        message.textContent = "Applied to your reply.";
        undoState = { before: previousText, after: nextText };
        undoTimer = setTimeout(() => {
          clearUndo();
          if (message.textContent === "Applied to your reply.") message.textContent = "";
          update();
        }, 8000);
      } else {
        statusTone = "error";
        message.textContent = "Could not apply the result. Your preview is still available to copy.";
      }
      update();
    }

    async function handleUndo() {
      if (!undoState || busy || applying) return;
      const restoreText = undoState.before;
      applying = true;
      undoBtn.disabled = true;
      update();
      const restored = await applyTextToComposer(composer, restoreText);
      applying = false;
      undoBtn.disabled = false;
      clearUndo();
      message.textContent = restored ? "Restored your previous text." : "Could not restore previous text.";
      statusTone = restored ? "neutral" : "error";
      update();
    }

    function hasFreshPreview() {
      return Boolean(result && !preview.hidden && canApplyEnhancement(composer, snapshot, requestRevision, revision));
    }

    function runQuickPill(action, previousDrafts = []) {
      // When the composer has text, switching Quick Pills always edits the user's
      // composer draft directly instead of compounding a previous pill's rewrite.
      // When the composer is empty (e.g. after 1-click Draft), pills refine the preview.
      const composerDraft = getDraftText(composer).trim();
      const targetDraft = composerDraft || (hasFreshPreview() ? result.trim() : "");
      if (!targetDraft) return;
      inlineSource = "";
      const context = getPostContext?.(composer);
      const editCtx = editContext(context, action);
      selectedAction = action;
      const label = ACTION_LABELS[action] || "Enhanced";
      runRequest({
        request: {
          type: "ENHANCE_DRAFT",
          draft: targetDraft,
          action,
          ...editCtx,
          ...(previousDrafts.length ? { previousDrafts } : {}),
        },
        statusText: `Applying ${label.toLowerCase()}…`,
        successLabel: label,
        context,
        richContext: false,
        opMeta: { kind: "pill", action, originDraft: targetDraft },
      });
    }

    function runGenerate(take = "", previousDrafts = [], onSuccess = null) {
      const context = getPostContext?.(composer);
      if (!context?.text && !context?.hasImage && !context?.hasVideo && !context?.cardContext) {
        message.textContent = "Open a post to draft a reply.";
        statusTone = "error";
        account.hidden = false;
        update();
        return;
      }
      inlineSource = "";
      selectedAction = null;
      const statusText = context.hasVideo || context.isGif
        ? "Watching video (few sec extra)…"
        : previousDrafts.length
          ? "Trying a fresh take…"
          : "Drafting your reply…";
      runRequest({
        request: {
          type: "GENERATE_REPLY",
          inline: true,
          ...replyContextPayload(context),
          take,
          ...(previousDrafts.length ? { previousDrafts } : {}),
        },
        statusText,
        successLabel: "Drafted",
        context,
        richContext: true,
        opMeta: { kind: "generate", take },
        onSuccess,
      });
    }

    function runQuickDraft(previousDrafts = []) {
      runGenerate("", previousDrafts);
    }

    function submitSteer(overrideInstruction = null, previousDrafts = []) {
      if (busy || applying) return;
      const instruction = (overrideInstruction ?? steerInput.value).trim();
      if (!instruction) { steerInput.focus(); return; }

      const context = getPostContext?.(composer);
      const post = context?.text?.slice(0, 4000) || null;
      const activePreview = hasFreshPreview() ? result : "";
      const composerDraft = getDraftText(composer);
      const effectiveDraft = activePreview || composerDraft;
      const mode = resolveSteerMode(effectiveDraft, post, instruction, modeOverride);

      if (mode === "none" || mode === "needsDraft") {
        message.textContent = mode === "needsDraft"
          ? "Write a draft in the reply box first."
          : "Open a post to draft a reply.";
        statusTone = "error";
        account.hidden = mode === "needsDraft";
        update();
        return;
      }

      inlineInput = instruction;
      selectedAction = null;

      if (mode === "generate") {
        runGenerate(instruction, previousDrafts, () => {
          if (steerInput.value.trim() === instruction) steerInput.value = "";
        });
        return;
      }

      if (mode === "polish") {
        const parts = inlineDraftParts(instruction);
        inlineSource = parts.draft;
        const action = parts.action || "polish";
        runRequest({
          request: {
            type: "ENHANCE_DRAFT",
            ...editContext(context, action),
            action,
            draft: parts.draft,
            ...(previousDrafts.length ? { previousDrafts } : {}),
          },
          statusText: "Polishing your words…",
          successLabel: action === "polish" ? "Polished" : (ACTION_LABELS[action] || "Edited"),
          context,
          richContext: false,
          opMeta: { kind: "polish", instruction, draft: parts.draft, action },
        });
        return;
      }

      // mode === "enhance" (composer or preview already has text)
      inlineSource = "";
      const named = namedEdit(instruction);
      if (named) {
        selectedAction = named;
        const label = ACTION_LABELS[named] || "Edited";
        runRequest({
          request: {
            type: "ENHANCE_DRAFT",
            ...editContext(context, named),
            action: named,
            draft: effectiveDraft,
            ...(previousDrafts.length ? { previousDrafts } : {}),
          },
          statusText: `Applying ${label.toLowerCase()}…`,
          successLabel: label,
          context,
          richContext: false,
          opMeta: { kind: "pill", action: named, originDraft: effectiveDraft },
          onSuccess: () => {
            if (steerInput.value.trim() === instruction) steerInput.value = "";
          },
        });
        return;
      }

      // Freeform custom steer routes through Sidepanel's full /api/refine pipeline!
      const statusText = context?.hasVideo || context?.isGif
        ? "Refining with video (few sec extra)…"
        : "Refining with your instruction…";
      const refinePayload = context ? replyContextPayload(context) : { post: "" };
      runRequest({
        request: {
          type: "REFINE_REPLY",
          inline: true,
          action: "custom",
          draft: effectiveDraft,
          take: instruction,
          ...refinePayload,
          previousDrafts: [...new Set([effectiveDraft, ...previousDrafts])].slice(-5),
        },
        statusText,
        successLabel: "Refined",
        context,
        richContext: true,
        opMeta: { kind: "refine", instruction, originDraft: effectiveDraft },
        onSuccess: () => {
          if (steerInput.value.trim() === instruction) steerInput.value = "";
        },
      });
    }

    function handleRetry() {
      if (busy || applying || !lastOperation) return;
      if (result && !seenDrafts.includes(result)) {
        seenDrafts = [...seenDrafts, result].slice(-5);
      }
      const prev = [...seenDrafts];
      const op = lastOperation;
      if (op.kind === "generate") {
        runGenerate(op.take || "", prev);
        return;
      }
      if (op.kind === "pill") {
        const context = getPostContext?.(composer);
        selectedAction = op.action;
        const label = ACTION_LABELS[op.action] || "Edited";
        runRequest({
          request: {
            type: "ENHANCE_DRAFT",
            draft: op.originDraft,
            action: op.action,
            ...editContext(context, op.action),
            previousDrafts: prev,
          },
          statusText: `Retrying ${label.toLowerCase()}…`,
          successLabel: label,
          context,
          richContext: false,
          opMeta: op,
        });
        return;
      }
      if (op.kind === "polish") {
        const context = getPostContext?.(composer);
        inlineSource = op.draft;
        runRequest({
          request: {
            type: "ENHANCE_DRAFT",
            ...editContext(context, op.action),
            action: op.action,
            draft: op.draft,
            previousDrafts: prev,
          },
          statusText: "Trying another polish…",
          successLabel: "Polished",
          context,
          richContext: false,
          opMeta: op,
        });
        return;
      }
      if (op.kind === "refine") {
        const context = getPostContext?.(composer);
        const refinePayload = context ? replyContextPayload(context) : { post: "" };
        runRequest({
          request: {
            type: "REFINE_REPLY",
            inline: true,
            action: "custom",
            draft: op.originDraft,
            take: op.instruction,
            ...refinePayload,
            previousDrafts: [...new Set([op.originDraft, ...prev])].slice(-5),
          },
          statusText: "Trying another variation…",
          successLabel: "Refined",
          context,
          richContext: true,
          opMeta: op,
        });
      }
    }

    const events = new AbortController();
    composer.addEventListener("focusin", () => { update(); }, { signal: events.signal });
    composer.addEventListener("input", () => {
      revision++;
      if (undoState && getDraftText(composer) !== undoState.after) clearUndo();
      update();
    }, { signal: events.signal });

    dismiss.addEventListener("click", () => {
      if (busy) cancelActiveRequest(false);
      clearPreviewState(true);
      update();
    });
    stopBtn.addEventListener("click", () => cancelActiveRequest(true));
    undoBtn.addEventListener("click", () => handleUndo());
    account.addEventListener("click", () => openPanel?.());
    apply.addEventListener("click", () => handleApply());
    retryBtn.addEventListener("click", () => handleRetry());
    draftBtn.addEventListener("click", () => {
      seenDrafts = [];
      runQuickDraft();
    });

    for (const [group, list] of [
      [root.querySelector('[data-group="edit"]'), EDIT_ACTIONS],
      [root.querySelector('[data-group="tone"]'), TONE_ACTIONS],
    ]) {
      for (const [action, label] of list) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chip";
        button.dataset.action = action;
        button.title = label;
        button.innerHTML = iconMarkup(action);
        button.append(label);
        group.append(button);
        button.addEventListener("click", () => {
          if (busy) return;
          seenDrafts = [];
          runQuickPill(action);
        });
      }
    }

    modeButton.addEventListener("click", () => {
      modeOverride = resolveSteerMode("", true, steerInput.value, modeOverride) === "generate" ? "polish" : "generate";
      resetInlinePreview();
      steerInput.focus();
    });
    steerInput.addEventListener("input", resetInlinePreview);
    function resetInlinePreview() {
      if (inlineSource && result) {
        inlineSource = "";
        clearPreviewState(true);
      }
      update();
    }

    steerInput.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && result && !preview.hidden) {
        event.preventDefault();
        handleApply();
        return;
      }
      if (event.key === "Escape") {
        if (busy) {
          event.preventDefault();
          cancelActiveRequest(true);
        } else if (result && !preview.hidden) {
          event.preventDefault();
          clearPreviewState(true);
          update();
        }
        return;
      }
      if (event.key !== "Enter" || event.shiftKey) return;
      event.preventDefault();
      seenDrafts = [];
      submitSteer();
    });

    shell.addEventListener("keydown", (event) => {
      if (event.target === steerInput) return;
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && result && !preview.hidden) {
        event.preventDefault();
        handleApply();
      } else if (event.key === "Escape") {
        if (busy) {
          event.preventDefault();
          cancelActiveRequest(true);
        } else if (result && !preview.hidden) {
          event.preventDefault();
          clearPreviewState(true);
          update();
        }
      }
    });

    steerSubmit.addEventListener("click", () => {
      seenDrafts = [];
      submitSteer();
    });

    hideToolsBtn.addEventListener("click", () => {
      tempHidden = true;
      syncVisibility();
      onHideTools?.();
    });

    instances.set(composer, { host, events, cleanup: () => { clearUndo(); cancelActiveRequest(false); } });
    registerReplyEditor(composer, host);
    // Small counter so a missing panel can be told apart from a failed mount.
    window.__onereplyEnhanceMounted = (window.__onereplyEnhanceMounted || 0) + 1;
    update();
  }

  let settingEnabled = true;
  let tempHidden = false;
  let enabled = true;

  function unmountAll() {
    clearTimeout(timer);
    timer = null;
    for (const { host, events, cleanup } of instances.values()) {
      cleanup?.();
      events.abort();
      host.remove();
    }
    instances.clear();
  }

  function scan() {
    clearTimeout(timer);
    timer = null;
    if (!enabled) {
      unmountAll();
      return;
    }
    for (const [composer, { host, events, cleanup }] of instances) {
      if (!composer.isConnected || !host.isConnected) {
        cleanup?.();
        events.abort();
        host.remove();
        instances.delete(composer);
      }
    }
    const seen = new Set();
    document.querySelectorAll(selector).forEach((element) => {
      // A wrapper can match before its editable child; use the real field and
      // mount each field only once.
      const field = getEditableComposer(element);
      if (!field || seen.has(field)) return;
      seen.add(field);
      try {
        mount(field);
      } catch (error) {
        // One unusual composer must not stop the others from mounting.
        console.warn("[OneReply] Could not mount the enhancement panel.", error);
      }
    });
  }

  function syncVisibility() {
    const next = settingEnabled && !tempHidden;
    if (next === enabled) return;
    enabled = next;
    if (!enabled) {
      unmountAll();
    } else {
      scan();
    }
  }

  function setEnabled(value) {
    settingEnabled = value !== false;
    syncVisibility();
  }

  function refreshInlineSetting() {
    try {
      const pending = chrome?.runtime?.sendMessage?.({ type: "GET_CONTENT_SETTINGS" });
      if (pending && typeof pending.then === "function") {
        pending
          .then((data) => {
            if (data && typeof data.showInline === "boolean") {
              setEnabled(data.showInline);
              if (enabled) scan();
            } else if (enabled) {
              scan();
            }
          })
          .catch(() => {
            if (enabled) scan();
          });
        return true;
      }
    } catch {
      /* Ignore when running in unit tests without chrome.runtime messaging. */
    }
    return false;
  }

  const onRuntimeMessage = (message) => {
    if (message?.type === "CONTENT_SETTINGS_CHANGED") refreshInlineSetting();
    if (message?.type === "SET_TEMP_HIDE_INLINE") {
      tempHidden = Boolean(message.hidden);
      syncVisibility();
    }
  };
  try {
    chrome?.runtime?.onMessage?.addListener?.(onRuntimeMessage);
  } catch {
    /* Optional in unit tests. */
  }

  const onTempHideEvent = (event) => {
    tempHidden = Boolean(event?.detail?.hidden ?? true);
    syncVisibility();
  };
  window.addEventListener("onereply:temp-hide-inline", onTempHideEvent);

  const observer = new MutationObserver((mutations) => {
    if (!enabled) return;
    if (mutations.every((m) => m.target instanceof Element && m.target.closest("[data-onereply-enhance]"))) return;
    if (!timer) timer = setTimeout(scan, 120);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("popstate", scan);
  window.navigation?.addEventListener("currententrychange", scan);
  if (!refreshInlineSetting()) scan();

  return () => {
    observer.disconnect();
    try {
      chrome?.runtime?.onMessage?.removeListener?.(onRuntimeMessage);
    } catch {
      /* Ignore in unit tests. */
    }
    window.removeEventListener("onereply:temp-hide-inline", onTempHideEvent);
    window.removeEventListener("popstate", scan);
    window.navigation?.removeEventListener("currententrychange", scan);
    unmountAll();
  };
}
