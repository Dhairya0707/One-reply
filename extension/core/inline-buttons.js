import { getPostStatusLink, getStatusId } from "./post-context.js";

export function startInlineButtons({ onClick }) {
  let settingEnabled = true, tempHidden = false, enabled = true, timer;
  const pending = new Set();
  const selector = 'article[data-testid="tweet"], article';
  const quotedPostSelector = '[data-testid="quoteTweet"], [data-testid="quotedTweet"]';
  const shareSelector = '[data-testid="share"], [data-testid="shareButton"], button[aria-label^="Share" i], [role="button"][aria-label^="Share" i]';
  const replySelector = '[data-testid="reply"], button[aria-label^="Reply" i], [role="button"][aria-label^="Reply" i]';

  function findPostAction(article, actionSelector) {
    return [...article.querySelectorAll(actionSelector)].find(action =>
      action.closest(selector) === article && !action.closest(quotedPostSelector)
    );
  }

  function findInsertionAnchor(article) {
    const share = findPostAction(article, shareSelector);
    const shareBar = share?.parentElement?.closest('[role="group"]');
    if (shareBar && article.contains(shareBar)) {
      let item = share;
      while (item.parentElement !== shareBar) item = item.parentElement;
      return item;
    }

    // Some layouts omit the Share label or wrap the post actions differently.
    const reply = findPostAction(article, replySelector);
    if (!reply) return null;
    const replyBar = reply.parentElement?.closest('[role="group"]');
    if (replyBar && article.contains(replyBar)) return replyBar.lastElementChild;
    const replyButton = reply.closest('button, [role="button"]');
    return replyButton && article.contains(replyButton) ? replyButton : reply;
  }

  function add(article) {
    if (!enabled || !article.isConnected) return;
    const existing = article.querySelector('[data-onereply-inline]');
    const statusId = getStatusId(location.pathname);
    if (statusId) {
      const link = getPostStatusLink(article, statusId);
      const matchesPost = getStatusId(link?.pathname) === statusId;
      const primary = article.closest('[data-testid="primaryColumn"]');
      const unlinkedFocalPost = !link && primary?.querySelector(selector) === article;
      if (!matchesPost && !unlinkedFocalPost) {
        existing?.remove();
        return;
      }
    }
    if (existing) return;
    const anchor = findInsertionAnchor(article);
    if (!anchor) return;
    const host = document.createElement('span');
    host.dataset.onereplyInline = 'true';
    host.style.cssText = 'display:inline-flex;align-items:center;position:relative;flex-shrink:0';
    let isLightSurface = true;
    for (let surface = anchor.parentElement; surface; surface = surface.parentElement) {
      const rgb = getComputedStyle(surface).backgroundColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
      if (!rgb) continue;
      isLightSurface = Number(rgb[1]) * 0.299 + Number(rgb[2]) * 0.587 + Number(rgb[3]) * 0.114 > 140;
      break;
    }
    const baseColor = isLightSurface ? '#536471' : '#71767b';
    const hoverColor = isLightSurface ? '#112739' : '#7cc4fa';
    const hoverBg = isLightSurface ? 'rgba(17, 39, 57, 0.08)' : 'rgba(124, 196, 250, 0.14)';
    const focusRing = isLightSurface ? '#1657a5' : '#7cc4fa';
    const tipBg = isLightSurface ? '#112739' : '#22303c';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `<style>
      button{all:initial;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;color:${baseColor};cursor:pointer;position:relative;transition:background-color .16s ease,color .16s ease,transform .14s ease}
      button:hover,button:focus-visible{background:${hoverBg};color:${hoverColor}}
      button:active:not(:disabled){transform:scale(.93)}
      button:focus-visible{outline:2px solid ${focusRing};outline-offset:1px}
      button:disabled{opacity:.55;cursor:wait;animation:orPulse 1s ease-in-out infinite}
      svg{width:17px;height:17px;fill:currentColor;transition:transform .16s ease}
      button:hover svg{transform:scale(1.06)}
      .tip{visibility:hidden;opacity:0;position:absolute;top:38px;right:0;white-space:nowrap;background:${tipBg};color:#fff;padding:4px 8px;border-radius:6px;font:500 11.5px/1.3 system-ui,-apple-system,sans-serif;z-index:10;pointer-events:none;transition:opacity .14s ease}
      button:hover .tip,button:focus-visible .tip{visibility:visible;opacity:1}
      @keyframes orPulse{0%,100%{opacity:.45}50%{opacity:.85}}
    </style><button type="button" aria-label="Reply with OneReply"><svg viewBox="0 0 122 126" aria-hidden="true"><path d="M33.5 0C15 0 0 13 0 29v27h34V29H19C19 20 25 10 33.5 0ZM81.5 0C63 0 48 13 48 29v27h34V29H67c0-9 6-19 14.5-29ZM42 71l80-7v35l-27 27V85H42Z"/></svg><span class="tip" role="tooltip">Reply with OneReply</span></button>`;
    const button = shadow.querySelector('button'), tip = shadow.querySelector('.tip');
    button.addEventListener('click', (event) => {
      event.preventDefault(); event.stopPropagation();
      button.disabled = true; tip.textContent = 'Opening OneReply…';
      const done = (error) => {
        button.disabled = false; tip.textContent = error || 'Reply with OneReply';
        button.setAttribute('aria-label', error || 'Reply with OneReply');
        if (error) setTimeout(() => { tip.textContent = 'Reply with OneReply'; button.setAttribute('aria-label', 'Reply with OneReply'); }, 4000);
      };
      try {
        onClick(article, done);
      } catch (err) {
        done(err?.message || 'Reload page to reconnect OneReply');
      }
    });
    anchor.after(host);
  }
  function queue(node) {
    if (!(node instanceof Element)) return;
    const article = node.closest(selector);
    if (article) pending.add(article);
    if (node.matches(selector)) pending.add(node);
    node.querySelectorAll(selector).forEach((item) => pending.add(item));
  }
  function flush() { timer = null; pending.forEach(add); pending.clear(); }
  const observer = new MutationObserver((mutations) => {
    if (!enabled) return;
    for (const mutation of mutations) {
      if (mutation.target instanceof Element && mutation.target.closest('[data-onereply-inline]')) continue;
      if (mutation.type === 'attributes') queue(mutation.target);
      for (const node of mutation.addedNodes) queue(node);
      if (mutation.removedNodes.length) queue(mutation.target);
    }
    if (pending.size && !timer) timer = setTimeout(flush, 100);
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'aria-label', 'data-testid', 'role'],
  });
  window.navigation?.addEventListener('currententrychange', () => {
    if (enabled) { queue(document.body); flush(); }
  });
  function syncVisibility() {
    const next = settingEnabled && !tempHidden;
    enabled = next;
    if (!enabled) {
      clearTimeout(timer);
      timer = null;
      pending.clear();
      document.querySelectorAll('[data-onereply-inline]').forEach((node) => node.remove());
    } else {
      queue(document.body);
      flush();
    }
  }
  function setEnabled(value) {
    settingEnabled = value !== false;
    syncVisibility();
  }
  function refreshInline() {
    chrome.runtime.sendMessage({ type: "GET_CONTENT_SETTINGS" })
      .then(data => { if (data) setEnabled(data.showInline); })
      .catch(() => {});
  }
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "CONTENT_SETTINGS_CHANGED") refreshInline();
    if (message?.type === "SET_TEMP_HIDE_INLINE") {
      tempHidden = Boolean(message.hidden);
      syncVisibility();
    }
  });
  window.addEventListener("onereply:temp-hide-inline", (event) => {
    tempHidden = Boolean(event?.detail?.hidden ?? true);
    syncVisibility();
  });
  refreshInline();
}
