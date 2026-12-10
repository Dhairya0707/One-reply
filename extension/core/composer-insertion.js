import { getPostStatusLink, getReplyTargetId, getStatusId } from "./post-context.js";

/**
 * OneReply — High-Precision X Reply Composer Insertion Engine
 *
 * Implements an idempotent, native-integrated insertion mechanism for X (Twitter)
 * Draft.js / React contenteditable composers.
 *
 * Prevents double-insertion, visual DOM corruption, and broken deletion by:
 * 1. Selecting the correct composer element (modal dialog > inline column).
 * 2. Operating via single native ClipboardEvent (DataTransfer paste pipeline) so React
 *    synchronizes its internal EditorState without DOM desync or orphaned nodes.
 * 3. Enforcing strict idempotency via opId tracking and action resolution
 *    (empty box vs. replacing previous OneReply draft vs. preserving user text).
 * 4. Verifying insertion asynchronously with React render flushing before any fallback.
 */

// Bounded in-memory idempotency cache (opId -> timestamp)
const processedOperations = new Map();

export const LogStage = {
  CLICKED: "Insert button clicked",
  RECEIVED: "Insertion request received",
  TARGET_IDENTIFIED: "Target composer identified",
  OPERATION_STARTED: "Insertion operation started",
  UPDATE_DISPATCHED: "Native editor update dispatched",
  VERIFIED: "Final composer content verified",
  COMPLETED: "Insertion completed successfully",
  FAILED: "Insertion failed",
};

/**
 * Structured logger that correlates operations across side panel and content script.
 * Never logs sensitive user draft text.
 */
export function logInsertionStage(stage, opId, details = null) {
  const prefix = `[OneReply][${opId || "no-op-id"}] ${stage}`;
  if (details && typeof details === "object" && Object.keys(details).length > 0) {
    console.log(prefix, details);
  } else {
    console.log(prefix);
  }
}

/**
 * Checks and marks operation ID to guarantee idempotency across retransmissions.
 */
export function checkAndMarkOpId(opId) {
  if (!opId) return { isDuplicate: false };

  // Evict entries older than 60 seconds
  const now = Date.now();
  for (const [id, time] of processedOperations.entries()) {
    if (now - time > 60000) {
      processedOperations.delete(id);
    }
  }

  if (processedOperations.has(opId)) {
    return { isDuplicate: true };
  }

  processedOperations.set(opId, now);
  return { isDuplicate: false };
}

/**
 * Helper to check element visibility without throwing in mock/JSDOM environments.
 */
export function isElementVisible(el) {
  if (!el || !el.isConnected) return false;
  if (typeof window !== "undefined" && window.getComputedStyle) {
    try {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
    } catch {}
  }
  return true;
}

/**
 * Locates the active X/Twitter reply composer.
 * Prioritizes modal dialog over background/timeline composer.
 */
export const NATIVE_COMPOSER = '[data-testid^="tweetTextarea"]';
export const EDITABLE_COMPOSER = 'textarea, input, [contenteditable="true"]';

export function getEditableComposer(element) {
  return element.matches(EDITABLE_COMPOSER) ? element : element.querySelector(EDITABLE_COMPOSER);
}
const FALLBACK_COMPOSER =
  '[role="textbox"][contenteditable="true"], textarea[placeholder*="reply" i], textarea[aria-label*="reply" i], textarea[placeholder*="post" i]';
const DIALOG = '[role="dialog"]';

// The inline enhancement panel already resolves the real X editor. Reuse that
// mapping for insertion, especially when the empty editable has no layout box.
const mountedReplyEditors = new WeakMap();

export function registerReplyEditor(editor, host) {
  mountedReplyEditors.set(editor, host);
}

function hasMountedReplyPanel(editor) {
  return Boolean(mountedReplyEditors.get(editor)?.isConnected);
}

function findComposerIn(root, accept) {
  const candidates = [
    ...root.querySelectorAll(NATIVE_COMPOSER),
    ...root.querySelectorAll(FALLBACK_COMPOSER),
  ].map(getEditableComposer).filter((element) =>
    element && !element.closest('[data-onereply-enhance], [hidden], [inert]') &&
    isElementVisible(element) && accept(element),
  );

  return candidates.find(hasMountedReplyPanel) || candidates.find((element) => {
    if (element.closest('[aria-hidden="true"]')) return false;
    // Draft.js may give empty editable children no box inside a visible wrapper.
    const nativeRoot = element.closest(NATIVE_COMPOSER);
    const layoutNode = nativeRoot || element;
    return !layoutNode.getClientRects || layoutNode.getClientRects().length > 0;
  }) || null;
}

export function findActiveComposer(rootDoc = document, accept = () => true) {
  if (!rootDoc) return { element: null, type: "none" };

  for (const dialog of rootDoc.querySelectorAll(DIALOG)) {
    const composer = findComposerIn(dialog, accept);
    if (composer) return { element: composer, type: "modal" };
  }

  const inline = (element) => !element.closest(DIALOG) && accept(element);
  const primaryCol = rootDoc.querySelector('[data-testid="primaryColumn"]');
  if (primaryCol) {
    const composer = findComposerIn(primaryCol, inline);
    if (composer) return { element: composer, type: "inline" };
  }

  const composer = findComposerIn(rootDoc, inline);
  return composer ? { element: composer, type: "document" } : { element: null, type: "none" };
}
export function matchesReplyComposer(element, targetPostId, { pathname, search }, replaceExisting) {
  if (!targetPostId) return true;
  const dialog = element.closest(DIALOG);
  if (dialog) {
    if (pathname === "/compose/post") return getReplyTargetId(pathname, search) === targetPostId;
    const article = dialog.querySelector("article");
    return getStatusId(article && getPostStatusLink(article, targetPostId)?.pathname) === targetPostId;
  }
  if (getStatusId(pathname) !== targetPostId) return false;
  if (!replaceExisting) return true;

  return hasMountedReplyPanel(element) ||
    Boolean(element.closest(NATIVE_COMPOSER) || element.closest('[data-testid="primaryColumn"]'));
}

/**
 * Decides whether to insert, replace, or skip, based on current composer content.
 *
 * @param {string} currentComposerText - Text currently inside the composer
 * @param {string} textToInsert - New generated reply text to insert
 * @param {string|null} lastInsertedText - Previously inserted draft text by OneReply (if any)
 * @param {object} options - Insertion behavior requested by the caller
 * @returns {object} The insertion action and reason
 */
export function determineInsertionAction(currentComposerText, textToInsert, lastInsertedText = null, { replaceExisting = false } = {}) {
  const current = (currentComposerText || "").trim();
  const target = (textToInsert || "").trim();
  const last = (lastInsertedText || "").trim();

  if (!target) return { action: "skip", reason: "empty_draft" };

  if (replaceExisting && current && current !== target) {
    return { action: "replace_existing", reason: "replacing_composer_text" };
  }

  // Cursor insertion keeps a draft that is already present in the composer.
  if (current.includes(target)) {
    return {
      action: "skip",
      reason: "already_present",
    };
  }

  // Rule 2: If composer is empty, insert cleanly once
  if (current.length === 0) {
    return {
      action: "insert_empty",
      reason: "composer_empty",
    };
  }

  // Rule 3: If composer text matches the previously inserted OneReply draft,
  // the user is refining or regenerating their draft — replace it cleanly.
  if (last.length > 0 && current === last) {
    return {
      action: "replace_previous",
      reason: "replacing_previous_onereply_draft",
    };
  }

  // Rule 4: If composer already contains user text that is NOT the previous draft,
  // do not overwrite unrelated user content without intentional user action.
  // Insert at current cursor / selection, preserving existing user content.
  return {
    action: "insert_at_cursor",
    reason: "preserving_existing_user_content",
  };
}

export function selectComposerContents(composer) {
  const selection = composer.ownerDocument.defaultView?.getSelection();
  if (!selection) return false;
  const range = composer.ownerDocument.createRange();
  range.selectNodeContents(composer);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

export function readComposerText(composer) {
  return composer.tagName === "TEXTAREA" || composer.tagName === "INPUT"
    ? composer.value ?? ""
    : composer.innerText ?? composer.textContent ?? "";
}

/**
 * Dispatches a native-like ClipboardEvent ('paste') with a DataTransfer payload.
 * Draft.js handles this natively via its internal editOnPaste / handlePastedText handler.
 *
 * @param {HTMLElement} composer - The contenteditable composer
 * @param {string} textToInsert - Text to paste
 * @param {"replace"|"cursor"} mode - "replace" selects all first; "cursor" pastes at caret
 */
export function dispatchPasteEvent(composer, textToInsert, mode = "cursor") {
  composer.focus();

  if (composer.tagName === "TEXTAREA" || composer.tagName === "INPUT") {
    const proto = composer.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    const current = composer.value || "";
    let nextValue = textToInsert;
    if (mode !== "replace" && current.length > 0) {
      const start = typeof composer.selectionStart === "number" ? composer.selectionStart : current.length;
      const end = typeof composer.selectionEnd === "number" ? composer.selectionEnd : current.length;
      nextValue = current.slice(0, start) + textToInsert + current.slice(end);
    }
    if (setter) setter.call(composer, nextValue);
    else composer.value = nextValue;
    composer.dispatchEvent(new Event("input", { bubbles: true }));
    composer.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  if (mode === "replace" && !selectComposerContents(composer)) return false;

  let dataTransfer;
  try {
    dataTransfer = new DataTransfer();
  } catch {
    // Fallback object for environments where DataTransfer constructor is limited
    dataTransfer = {
      data: { "text/plain": textToInsert },
      setData(type, val) { this.data[type] = val; },
      getData(type) { return this.data[type] || ""; },
    };
  }

  if (dataTransfer.setData) {
    dataTransfer.setData("text/plain", textToInsert);
  }

  const pasteEvent = new ClipboardEvent("paste", {
    bubbles: true,
    cancelable: true,
    composed: true,
    clipboardData: dataTransfer,
  });

  return composer.dispatchEvent(pasteEvent);
}

/**
 * Asynchronously verifies that React / Draft.js processed the update and
 * reconciled the new text into the DOM. Yields to the event loop so React's
 * batched render can finish.
 *
 * @param {HTMLElement} composer - The composer element
 * @param {string} textToInsert - The text expected in composer
 * @param {number} maxWaitMs - Max milliseconds to wait for React render (default 180ms)
 * @returns {Promise<boolean>} True if verified in DOM
 */
export async function verifyComposerContent(composer, textToInsert, maxWaitMs = 180, exact = false) {
  if (!composer || !textToInsert) return false;
  const target = textToInsert.trim();
  const targetSnippet = target.slice(0, 30);
  const matches = () => {
    if (composer.isConnected === false) return false;
    const text = readComposerText(composer).trim();
    return exact ? text === target : text.includes(targetSnippet);
  };
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    if (matches()) return true;
    // Yield to let React re-render
    await new Promise((resolve) => {
      if (typeof requestAnimationFrame !== "undefined") {
        requestAnimationFrame(() => setTimeout(resolve, 20));
      } else {
        setTimeout(resolve, 20);
      }
    });
  }

  return matches();
}
