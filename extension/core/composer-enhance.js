import { replyContextPayload } from "./post-context.js";

import { mountReplyFeedback } from "./reply-feedback.js";
import { getEditableComposer, NATIVE_COMPOSER, registerReplyEditor, verifyComposerContent } from "./composer-insertion.js";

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

export const EDIT_ACTIONS = [
  ["grammar", "Fix grammar"], ["shorter", "Shorter"], ["longer", "Longer"], ["rephrase", "Rephrase"],
];
export const TONE_ACTIONS = [
  ["casual", "Casual"], ["witty", "Witty"], ["professional", "Professional"], ["bolder", "Bolder"],
];
export const ENHANCEMENT_ACTIONS = [...EDIT_ACTIONS, ...TONE_ACTIONS];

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
  `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${icons[action]}"/></svg>`;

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
  return grammar ? {draft: grammar[1].trim(), action: "grammar"} : {draft: input, action: "polish"};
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

// Edits only need reference text. Generation uses the full sidepanel payload,
// including media and thread comments, through replyContextPayload.
export function editContext(context, action) {
  const post = context?.text?.slice(0, 4000) || null;
  if (action === "grammar" || !context) return { post };
  return { post, references: {
    author: context.authorHandle?.slice(0, 100),
    quote: context.quoteContext?.slice(0, 800),
    parent: context.parentContext?.slice(-1000),
    card: (context.cardTitle || context.cardContext)?.slice(0, 400),
    media: (context.imageAlt || context.videoTranscript)?.slice(0, 600),
  } };
}

export function canApplyEnhancement(composer, snapshot, revision, currentRevision) {
  return Boolean(composer?.isConnected && revision === currentRevision && getDraftText(composer) === snapshot);
}

export function startComposerEnhance({ send, openPanel, getPostContext }) {
  const instances = new Map();
  const selector = [
    NATIVE_COMPOSER,
    'textarea[placeholder*="reply" i]',
    'textarea[aria-label*="reply" i]',
    'textarea[placeholder*="post" i]',
  ].join(', ');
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
    // X can paint the editable layer transparent. Base the toolbar palette
    // on the surrounding page surface instead of copying that text color.
    let foreground = "CanvasText";
    for (let surface = host.parentElement; surface; surface = surface.parentElement) {
      const rgb = getComputedStyle(surface).backgroundColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
      if (!rgb) continue;
      const brightness = Number(rgb[1]) * 0.299 + Number(rgb[2]) * 0.587 + Number(rgb[3]) * 0.114;
      foreground = brightness > 150 ? "#17212b" : "#eff3f4";
      break;
    }
    host.style.setProperty("--one-reply-text", foreground);
    host.style.setProperty("--one-reply-font", editorStyle.fontFamily);
    // X's composer container focuses its own editor on pointer and key events.
    // The events of this panel must not reach it, or typing goes to X instead
    // of the instruction field. Bubble phase: the panel's own buttons run first.
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "keydown", "keypress", "keyup", "beforeinput", "input"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>
      :host { display:block; min-inline-size:0; max-inline-size:100%; padding-block:4px 8px;
        font: 12px/1.35 var(--one-reply-font, system-ui, -apple-system, sans-serif); color:var(--one-reply-text, inherit);
        --accent:#7764ff; --accent-strong:#6049e8;
        --border:color-mix(in srgb, currentColor 10%, transparent);
        --border-strong:color-mix(in srgb, currentColor 16%, transparent);
        --surface:color-mix(in srgb, currentColor 2.2%, transparent);
        --chip-bg:color-mix(in srgb, currentColor 3.5%, transparent);
        --muted:color-mix(in srgb, currentColor 58%, transparent); }
      :host([hidden]), [hidden], .message:empty { display:none !important; }
      * { box-sizing:border-box; }
      .shell { display:flex; flex-direction:column; gap:0; padding:8px;
        border:1px solid var(--border); border-radius:14px; background:var(--surface);
        box-shadow:0 2px 10px -3px color-mix(in srgb, currentColor 8%, transparent); }
      .shell[data-empty="true"] { padding:6px 8px; }
      .tools { display:flex; flex-direction:column; min-inline-size:0; }
      .draft-head { display:flex; min-inline-size:0; inline-size:100%; }
      .shell[data-empty="true"] .draft-head { display:none; }
      .shell[data-empty="true"] .actions { display:none !important; }
      .shell[data-empty="true"] .steer-block { margin:0; padding:0; border:0; }
      .brand { display:inline-flex; align-items:center; justify-content:center;
        inline-size:22px; block-size:22px; flex:none; color:var(--accent); opacity:.92; }
      .brand svg { inline-size:14px; block-size:14px; fill:currentColor; }
      .actions { display:flex; flex-direction:column; gap:6px; min-inline-size:0; flex:1; inline-size:100%; }
      .action-row { display:flex; flex-wrap:wrap; gap:6px; min-inline-size:0; }
      .row { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
      button { appearance:none; display:inline-flex; gap:5px; align-items:center; justify-content:center;
        border:1px solid transparent; border-radius:8px; min-block-size:28px; padding:0 8px;
        background:transparent; color:inherit; font:inherit; font-weight:500; letter-spacing:-0.01em;
        white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;
        transition:background .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease, opacity .15s ease; }
      .chip { inline-size:auto; border-color:var(--border); border-radius:999px; background:var(--chip-bg);
        font-size:12px; min-block-size:28px; padding:0 10px; }
      .chip:hover:not(:disabled) {
        background:color-mix(in srgb, currentColor 7%, transparent);
        border-color:var(--border-strong); }
      .chip[aria-pressed="true"] {
        background:color-mix(in srgb, var(--accent) 13%, transparent);
        border-color:color-mix(in srgb, var(--accent) 45%, transparent);
        color:var(--accent); font-weight:600;
        box-shadow:0 1px 3px color-mix(in srgb, var(--accent) 14%, transparent); }
      button:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
      button:disabled { opacity:.38; cursor:not-allowed; }
      .primary:disabled, .secondary:disabled { opacity:.55; cursor:default; }
      .chip svg { inline-size:12.5px; block-size:12.5px; flex:none; opacity:.75; }
      .chip:hover:not(:disabled) svg, .chip[aria-pressed="true"] svg { opacity:1; }

      .divider-area { display:flex; flex-direction:column; gap:8px; margin-top:8px; padding-top:9px;
        border-top:1px solid var(--border); padding-inline:3px; }
      .status-line { display:flex; align-items:center; gap:6px; min-block-size:18px; }
      .dot { inline-size:6px; block-size:6px; border-radius:999px; background:var(--accent); flex:none; }
      .dot[data-busy="true"] { animation:pulse 1s ease-in-out infinite; }
      @keyframes pulse { 0%, 100% { opacity:.35; transform:scale(.85); } 50% { opacity:1; transform:scale(1.15); } }
      .message { margin:0; font-size:11.5px; font-weight:500; color:var(--muted); }
      .context-indicator { display:inline-flex; align-items:center; gap:5px; margin-inline-start:auto; font-size:11px; color:var(--muted); white-space:nowrap; }
      .context-indicator::before { content:""; inline-size:6px; block-size:6px; border-radius:50%; background:#15976c; }
      .preview { margin:0; padding:9px 11px; border-radius:10px;
        border:1px solid color-mix(in srgb, var(--accent) 20%, transparent);
        background:color-mix(in srgb, var(--accent) 4.5%, transparent);
        font-size:13px; line-height:1.48; white-space:pre-wrap;
        overflow-wrap:anywhere; max-block-size:160px; overflow:auto; }
      .shimmer-wrap { display:flex; flex-direction:column; gap:7px; padding:10px 11px;
        border-radius:10px; border:1px solid color-mix(in srgb, var(--accent) 16%, transparent);
        background:color-mix(in srgb, var(--accent) 3.5%, transparent); }
      .shimmer-line { block-size:10px; border-radius:999px;
        background:linear-gradient(90deg,
          color-mix(in srgb, currentColor 7%, transparent) 25%,
          color-mix(in srgb, var(--accent) 18%, transparent) 50%,
          color-mix(in srgb, currentColor 7%, transparent) 75%);
        background-size:200% 100%; animation:shimmer 1.25s infinite linear; }
      .shimmer-line.short { inline-size:62%; }
      @keyframes shimmer { 0% { background-position:200% 0; } 100% { background-position:-200% 0; } }
      .result-foot { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
      .primary { background:linear-gradient(180deg, #745ef7, #5e47e5); color:#fff; font-weight:600;
        min-block-size:28px; padding:0 13px; border-radius:8px;
        box-shadow:0 1px 2px rgba(96,73,232,.28), inset 0 1px 0 rgba(255,255,255,.18); }
      .primary:hover:not(:disabled) { background:linear-gradient(180deg, #6850f2, #523ad9); }
      .secondary { border-color:var(--border); min-block-size:28px; padding:0 10px; border-radius:8px;
        color:var(--muted); font-weight:500; }
      .secondary:hover:not(:disabled) { color:inherit; background:color-mix(in srgb, currentColor 5%, transparent); }
      .account { align-self:flex-start; margin-top:2px; }
      .steer-block { display:flex; flex-direction:column; margin-top:8px; padding-top:8px;
        border-top:1px solid var(--border); }
      .steer-form { display:grid; grid-template-columns:minmax(0, 1fr) auto; align-items:center; gap:7px; }
      .steer-field { display:flex; align-items:center; gap:6px; min-inline-size:0; inline-size:100%;
        min-block-size:34px; padding:0 4px 0 8px; border-radius:9px;
        border:1px solid var(--border-strong); background:color-mix(in srgb, currentColor 2%, transparent);
        transition:border-color .15s ease, background .15s ease, box-shadow .15s ease; }
      .steer-field:hover { border-color:color-mix(in srgb, var(--accent) 32%, transparent); }
      .steer-field:focus-within { border-color:color-mix(in srgb, var(--accent) 55%, transparent);
        background:color-mix(in srgb, var(--accent) 4%, transparent);
        box-shadow:0 0 0 2px color-mix(in srgb, var(--accent) 18%, transparent); }
      .steer-input { min-inline-size:0; flex:1; inline-size:100%; min-block-size:32px; padding:0;
        border:0; border-radius:0; background:transparent; color:inherit; font:inherit; font-size:12px; outline:none; }
      .steer-mode { flex:none; padding:3px 5px; min-block-size:24px; font-size:11px;
        color:inherit; background:var(--chip-bg); border:1px solid var(--border); }
      .steer-input::placeholder { color:var(--muted); }
      .steer-field:has(.steer-input:disabled) { opacity:.72; }
      .steer-submit { flex:none; inline-size:34px; block-size:34px; min-block-size:34px; padding:0; border-radius:9px;
        background:linear-gradient(180deg, #745ef7, #5e47e5); color:#fff;
        box-shadow:0 1px 2px rgba(96,73,232,.28); }
      .steer-submit svg { inline-size:14px; block-size:14px; }
      .steer-submit:hover:not(:disabled) { background:linear-gradient(180deg, #6850f2, #523ad9); }
      .steer-submit:disabled { opacity:1; background:var(--chip-bg); color:var(--muted); box-shadow:none; cursor:default; }
      @media (pointer:coarse) {
        .actions, .row, .action-row { gap:8px; }
        button { min-block-size:38px; padding:0 10px; }
        .steer-field, .steer-submit { min-block-size:38px; }
        .steer-input { min-block-size:36px; }
        .steer-submit { inline-size:38px; block-size:38px; padding:0; }
      }
    </style>
    <div class="shell" data-empty="true">
      <div class="tools">
        <div class="draft-head">
          <div class="actions" hidden>
            <div class="action-row" data-group="edit" role="group" aria-label="Edit this draft"></div>
            <div class="action-row" data-group="tone" role="group" aria-label="Change the tone"></div>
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
              placeholder="Your draft or a request…"
              aria-label="Polish your words or ask for a reply" />
            <button type="button" class="steer-mode" hidden></button>
          </div>
          <button class="steer-submit" type="button" title="Apply instruction (Enter)" aria-label="Apply instruction" disabled>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 10h13m-4-4 4 4-4 4"/></svg>
          </button>
        </div>
        </div>
      </div>
      <div class="divider-area" hidden>
        <div class="status-line">
          <span class="dot" hidden></span>
          <p class="message" role="status"></p>
          <span class="context-indicator" hidden title="The post text was included with this enhancement request.">Post context included</span>
        </div>
        <div class="shimmer-wrap" hidden>
          <span class="shimmer-line"></span>
          <span class="shimmer-line short"></span>
        </div>
        <div class="preview" hidden></div>
        <div class="result-foot" hidden>
          <div class="row" hidden>
            <button class="primary" type="button">Apply</button>
            <button class="secondary dismiss" type="button">Dismiss</button>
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
    const shimmer = root.querySelector(".shimmer-wrap");
    const preview = root.querySelector(".preview");
    const resultFoot = root.querySelector(".result-foot");
    const feedback = document.createElement("div");
    resultFoot.append(feedback);
    const showFeedback = mountReplyFeedback(feedback, send);
    const row = root.querySelector(".row");
    const apply = root.querySelector(".primary");
    const dismiss = root.querySelector(".dismiss");
    const contextIndicator = root.querySelector('.context-indicator');
    const account = root.querySelector(".account");
    const modeButton = root.querySelector(".steer-mode");
    let modeOverride = "";
    const steerInput = root.querySelector(".steer-input");
    const steerSubmit = root.querySelector(".steer-submit");
    let revision = 0, busy = false, applying = false, snapshot = "", requestRevision = 0, result = "";
    let selectedAction = null;
    let inlineSource = "", inlineInput = "";
    let focused = composer === document.activeElement || composer.contains(document.activeElement);

    function update() {
      const empty = !getDraftText(composer).trim();
      const hasResult = !preview.hidden || !row.hidden;
      const hasMessage = Boolean(message.textContent.trim());
      const showDivider = busy || hasResult || hasMessage || !account.hidden;
      dividerArea.hidden = !showDivider;
      dot.hidden = !hasMessage && !busy;
      dot.dataset.busy = String(busy);
      // The panel stays visible for as long as a reply composer is open. It is
      // only mounted in reply contexts, so focus is not a reliable signal:
      // X replaces the editable node on re-render and focus moves off it.
      host.hidden = false;
      shell.dataset.empty = String(empty);
      actions.hidden = empty;
      actions.querySelectorAll("button").forEach(button => {
        button.disabled = busy || applying || empty;
        button.setAttribute("aria-pressed", String(button.dataset.action === selectedAction));
      });
      // The input accepts drafts as well as instructions with an empty composer;
      // it is only blocked while a request is running.
      steerInput.disabled = busy || applying;
      // Show the inferred operation as the user types. A one-tap override
      // covers ambiguous wording and instructions in any language.
      if (!empty || !steerInput.value.trim()) modeOverride = "";
      modeButton.hidden = !empty || !steerInput.value.trim();
      modeButton.disabled = busy || applying;
      const writing = resolveSteerMode("", true, steerInput.value, modeOverride) === "generate";
      modeButton.textContent = writing ? "Write ↔" : "Edit ↔";
      modeButton.title = writing ? "Writing a new reply. Switch to editing your words." : "Editing your words. Switch to writing a new reply.";
      modeButton.setAttribute("aria-label", modeButton.title);
      steerSubmit.disabled = busy || applying || !steerInput.value.trim();
      steerInput.placeholder = empty ? "Your draft or a request…" : "punchier, no emojis…";
      steerInput.setAttribute("aria-label", empty ? "Polish your words or ask for a reply" : "Change this draft");
      if (!applying && result && !canApplyEnhancement(composer, snapshot, requestRevision, revision)) {
        apply.disabled = true;
        message.textContent = "Your draft changed. Choose an action to try again.";
      }
    }
    function handleResult(response, error, { post, successMessage, onSuccess } = {}) {
      busy = false;
      shimmer.hidden = true;
      if (!composer.isConnected || !host.isConnected) return;
      const errText = typeof error === "string" && error.trim()
        ? error
        : error?.message || (typeof response?.error === "string" ? response.error : response?.error?.message) || "";
      if (response?.noChange && !error && !response.error) {
        message.textContent = response.message;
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
        message.textContent = errText || 'Could not enhance this draft. Try again.';
        account.hidden = !([401, 403, 429].includes(response?.status) || /sign in/i.test(errText));
        update();
        return;
      }
      contextIndicator.hidden = !post;
      showFeedback(response.outputId);
      result = response.text; resultFoot.hidden = preview.hidden = row.hidden = false; apply.disabled = false; message.textContent = successMessage || 'Review your enhanced reply.';
      onSuccess?.();
      update();
      preview.textContent = result;
    }
    const events = new AbortController();
    composer.addEventListener('focusin', () => { focused = true; update(); }, { signal: events.signal });
    composer.addEventListener('focusout', (e) => {
      if (e.relatedTarget && (host.contains(e.relatedTarget) || root.contains(e.relatedTarget))) return;
      setTimeout(() => {
        const active = document.activeElement;
        if (active === host || composer.contains(active)) return;
        focused = false;
        update();
      }, 120);
    }, { signal: events.signal });
    composer.addEventListener('input', () => { revision++; update(); }, { signal: events.signal });
    dismiss.addEventListener('click', () => { showFeedback(undefined); contextIndicator.hidden = true; result = ''; selectedAction = null; shimmer.hidden = resultFoot.hidden = preview.hidden = row.hidden = true; message.textContent = ''; update(); });
    account.addEventListener('click', () => openPanel());
    apply.addEventListener('click', async () => {
      if (busy || applying || !result || !canApplyEnhancement(composer, snapshot, requestRevision, revision)) { update(); return; }
      applying = true;
      apply.disabled = dismiss.disabled = true;
      update();
      let inserted = false;
      try {
        replaceDraftText(composer, result);
        inserted = await verifyComposerContent(composer, result, 180, true);
      } catch {
        // Keep the preview available if the browser cannot edit this composer.
      } finally {
        applying = false;
        dismiss.disabled = false;
        apply.disabled = false;
      }
      if (inserted && inlineSource && steerInput.value.trim() === inlineInput) steerInput.value = "";
      if (inserted) { showFeedback(undefined); contextIndicator.hidden = true; result = ''; selectedAction = null; shimmer.hidden = resultFoot.hidden = preview.hidden = row.hidden = true; message.textContent = 'Applied to your reply.'; }
      else { message.textContent = 'Could not apply the result. Your preview is still available to copy.'; }
      update();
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
      button.addEventListener('click', () => {
        if (busy || !getDraftText(composer).trim()) return;
        showFeedback(undefined);
        inlineSource = "";
        const context = editContext(getPostContext?.(composer), action);
        contextIndicator.hidden = true;
        selectedAction = action; snapshot = getDraftText(composer); requestRevision = revision; result = ''; resultFoot.hidden = preview.hidden = row.hidden = true; shimmer.hidden = false; account.hidden = true; busy = true; message.textContent = 'Enhancing…'; update();
        send({ type: 'ENHANCE_DRAFT', draft: snapshot, action, ...context, requestId: crypto.randomUUID() }, (response, error) =>
          handleResult(response, error, { post: context.post }));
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
        result = inlineSource = "";
        preview.hidden = row.hidden = resultFoot.hidden = contextIndicator.hidden = true;
        showFeedback(undefined);
        message.textContent = "";
      }
      update();
    }
    steerInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.shiftKey) return;
      event.preventDefault();
      submitSteer();
    });
    steerSubmit.addEventListener('click', () => submitSteer());
    function submitSteer() {
      if (busy || applying) return;
      const instruction = steerInput.value.trim();
      if (!instruction) { steerInput.focus(); return; }
      const context = getPostContext?.(composer);
      const post = context?.text?.slice(0, 4000) || null;
      const draftText = getDraftText(composer);
      const mode = resolveSteerMode(draftText, post, instruction, modeOverride);
      if (mode === "none" || mode === "needsDraft") {
        message.textContent = mode === "needsDraft" ? "Write a draft in the reply box first." : "Open a post to draft a reply.";
        account.hidden = mode === "needsDraft";
        update();
        return;
      }
      showFeedback(undefined);
      contextIndicator.hidden = true;
      const parts = mode === "polish" ? inlineDraftParts(instruction) : null;
      inlineInput = instruction;
      inlineSource = parts?.draft || "";
      selectedAction = null;
      snapshot = draftText;
      requestRevision = revision; result = ''; resultFoot.hidden = preview.hidden = row.hidden = true; shimmer.hidden = false; account.hidden = true; busy = true;
      message.textContent = mode === "generate" ? "Drafting your reply…" : "Editing your words…";
      update();
      const requestId = crypto.randomUUID();
      const action = parts?.action || namedEdit(instruction) || "custom";
      const request = mode === "generate"
        ? { type: "GENERATE_REPLY", inline: true, ...replyContextPayload(context), take: instruction, requestId }
        : { type: "ENHANCE_DRAFT", ...editContext(context, action), requestId, action,
            draft: inlineSource || snapshot, ...(action === "custom" ? { instruction } : {}) };
      send(request, (response, error) => handleResult(response, error, {
        post, successMessage: "Review your reply.",
        onSuccess: () => { if (!inlineSource && steerInput.value.trim() === instruction) steerInput.value = ""; },
      }));
    }
    instances.set(composer, { host, events });
    registerReplyEditor(composer, host);
    // Small counter so a missing panel can be told apart from a failed mount.
    window.__onereplyEnhanceMounted = (window.__onereplyEnhanceMounted || 0) + 1;
    update();
  }
  function scan() {
    clearTimeout(timer);
    timer = null;
    for (const [composer, { host, events }] of instances) {
      if (!composer.isConnected || !host.isConnected) {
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
  const observer = new MutationObserver(mutations => {
    if (mutations.every(m => m.target instanceof Element && m.target.closest('[data-onereply-enhance]'))) return;
    if (!timer) timer = setTimeout(scan, 120);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', scan);
  window.navigation?.addEventListener('currententrychange', scan);
  scan();
  return () => {
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener('popstate', scan);
    window.navigation?.removeEventListener('currententrychange', scan);
    for (const { host, events } of instances.values()) {
      events.abort();
      host.remove();
    }
    instances.clear();
  };
}
