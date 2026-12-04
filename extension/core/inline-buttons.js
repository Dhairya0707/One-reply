export function startInlineButtons({ onClick }) {
  let enabled = true, timer;
  const pending = new Set();
  const selector = 'article[data-testid="tweet"]';
  function add(article) {
    if (!enabled || !article.isConnected) return;
    const existing = article.querySelector('[data-onereply-inline]');
    const statusId = location.pathname.match(/\/status\/(\d+)(?:\/|$)/)?.[1];
    if (statusId) {
      const timestamp = [...article.querySelectorAll('a[href*="/status/"] time')].find(time =>
        time.closest(selector) === article && !time.closest('[data-testid="quoteTweet"], [data-testid="quotedTweet"]')
      );
      const path = timestamp?.closest('a')?.pathname;
      if (path?.match(/\/status\/(\d+)(?:\/|$)/)?.[1] !== statusId) {
        existing?.remove();
        return;
      }
    }
    if (existing) return;
    // X may identify its share action by an accessible label instead of a test id.
    const share = article.querySelector('[data-testid="share"], [data-testid="shareButton"], button[aria-label^="Share" i], [role="button"][aria-label^="Share" i]');
    const bar = share?.closest('[role="group"]');
    if (!bar || share.closest(selector) !== article) return;
    let item = share;
    while (item.parentElement && item.parentElement !== bar) item = item.parentElement;
    if (item.parentElement !== bar) return;
    const host = document.createElement('span');
    host.dataset.onereplyInline = 'true';
    host.style.cssText = 'display:inline-flex;align-items:center;position:relative;flex-shrink:0';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `<style>
      button{all:initial;box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;color:#7764ff;cursor:pointer;position:relative}
      button:hover,button:focus-visible{background:rgba(119,100,255,.14)} button:focus-visible{outline:2px solid #7764ff;outline-offset:1px}
      button:disabled{opacity:.6;cursor:wait} svg{width:18px;height:18px;fill:currentColor}
      .tip{visibility:hidden;position:absolute;top:38px;right:0;white-space:nowrap;background:#536471;color:white;padding:4px 7px;border-radius:4px;font:12px system-ui,sans-serif;z-index:10;pointer-events:none}
      button:hover .tip,button:focus-visible .tip{visibility:visible}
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
    item.after(host);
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
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  window.navigation?.addEventListener('currententrychange', () => {
    if (enabled) { queue(document.body); flush(); }
  });
  function setEnabled(value) {
    enabled = value !== false;
    if (!enabled) { clearTimeout(timer); timer = null; pending.clear(); document.querySelectorAll('[data-onereply-inline]').forEach((node) => node.remove()); }
    else { queue(document.body); flush(); }
  }
  chrome.storage.local.get('oneReplyShowInline', (data) => setEnabled(data?.oneReplyShowInline));
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.oneReplyShowInline) setEnabled(changes.oneReplyShowInline.newValue); });
}
