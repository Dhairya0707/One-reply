import {
  findActiveComposer,
  determineInsertionAction,
  dispatchPasteEvent,
  verifyComposerContent,
  checkAndMarkOpId,
  logInsertionStage,
  LogStage,
} from "./core/composer-insertion.js";
import { startInlineButtons } from "./core/inline-buttons.js";
import { startComposerEnhance } from "./core/composer-enhance.js";
import { extractAuthorAvatar } from "./core/avatar-extractor.js";

(() => {
  if (window.__ONE_REPLY_CONTENT_INITIALIZED__) {
    return;
  }
  window.__ONE_REPLY_CONTENT_INITIALIZED__ = true;

  const contextAvailable = () => {
    try { return Boolean(chrome.runtime?.id); } catch { return false; }
  };

  // Guard callbacks during extension reloads: Chrome invalidates the old
  // content-script context before the page itself is refreshed.
  const safeSendMessage = (message, callback) => {
    try {
      if (!contextAvailable()) {
        callback?.(null, "Refresh this page to reconnect OneReply");
        return false;
      }
      chrome.runtime.sendMessage(message, (response) => {
        let runtimeError;
        try { runtimeError = chrome.runtime?.lastError?.message; }
        catch { runtimeError = "Refresh this page to reconnect OneReply"; }
        callback?.(runtimeError ? null : response, runtimeError || null);
      });
      return true;
    } catch (error) {
      callback?.(null, /context invalidated/i.test(error?.message || "")
        ? "Refresh this X page to reconnect OneReply"
        : error?.message || "Refresh this X page to reconnect OneReply");
      return false;
    }
  };

  // Web-to-Extension Authentication Synchronization Bridge
  const isXPage = /^(x|twitter)\.com$/i.test(window.location.hostname);
  if (!isXPage) {
    window.addEventListener("message", (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (event.data?.type === "CHECK_ONEREPLY_EXTENSION") {
        if (contextAvailable()) window.postMessage({ type: "ONEREPLY_EXTENSION_READY" }, window.location.origin);
      }
      if (event.data?.type === "ONEREPLY_AUTH_SYNC" && event.data?.token) {
        safeSendMessage(
          {
            type: "SYNC_CLERK_TOKEN",
            token: event.data.token,
            apiBase: event.data.apiBase,
            userEmail: event.data.userEmail || "",
            userName: event.data.userName || "",
            userImageUrl: event.data.userImageUrl || "",
          },
          (res, error) => {
            try { window.postMessage({ type: "ONEREPLY_AUTH_SYNC_ACK", success: Boolean(res?.success), error: error || res?.error }, window.location.origin); } catch {}
          }
        );
      }
      if (event.data?.type === "ONEREPLY_PREFERENCES_UPDATED") {
        safeSendMessage({ type: "REFRESH_PREFERENCES" }, (res) => {
          window.postMessage({ type: "ONEREPLY_PREFERENCES_SYNC_ACK", success: Boolean(res?.success) }, window.location.origin);
        });
      }
      if (event.data?.type === "ONEREPLY_VOICE_UPDATED") {
        safeSendMessage({ type: "VOICE_UPDATED" });
      }
      if (event.data?.type === "ONEREPLY_CLEAR_LOCAL_DATA") {
        safeSendMessage({ type: "CLEAR_ONEREPLY_LOCAL_DATA" }, (res) => {
          window.postMessage({ type: "ONEREPLY_CLEAR_LOCAL_DATA_ACK", success: Boolean(res?.success) }, window.location.origin);
        });
      }
    });

    // Listen for extension requests to trigger a sync from web tab
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === "ONEREPLY_VOICE_SAVED") {
        window.postMessage({ type: "ONEREPLY_VOICE_SAVED" }, window.location.origin);
        sendResponse({ success: true });
      }
      if (msg?.type === "ONEREPLY_PREFERENCES_SAVED") {
        window.postMessage({ type: "ONEREPLY_PREFERENCES_SAVED", preferences: msg.preferences }, window.location.origin);
        sendResponse({ success: true });
      }
      if (msg?.type === "TRIGGER_ONEREPLY_SYNC") {
        window.postMessage({ type: "TRIGGER_ONEREPLY_SYNC" }, "*");
        sendResponse({ triggered: true });
      }
    });

    // Notify web app that the OneReply extension is installed and listening
    window.postMessage({ type: "ONEREPLY_EXTENSION_READY" }, "*");
    return;
  }

  const RESERVED_PATHS = new Set([
    "home",
    "explore",
    "notifications",
    "messages",
    "search",
    "settings",
    "compose",
    "i",
    "bookmarks",
    "lists",
    "communities",
    "jobs",
    "grok",
    "premium",
    "tos",
    "privacy",
    "login",
    "signup",
    "logout",
    "intent",
    "share",
    "hashtag",
    "who_to_follow",
    "following",
    "followers",
    "analytics",
    "ads",
    "pro",
    "verified",
    "verified-choose",
    "download",
    "about",
    "account",
  ]);

  let activeScanState = {
    isScanning: false,
    kind: null,
    limit: 0,
    initialScrollY: 0,
  };

  const getLoggedInHandle = () => {
    // 1. Profile link in primary navigation
    const profileLink = document.querySelector(
      'a[data-testid="AppTabBar_Profile_Link"]',
    );
    if (profileLink) {
      const href = profileLink.getAttribute("href") || "";
      const match = href.match(/^\/([A-Za-z0-9_]{1,15})/);
      if (match && !RESERVED_PATHS.has(match[1].toLowerCase())) {
        return match[1];
      }
    }

    // 2. Side navigation account switcher
    const accountSwitcher = document.querySelector(
      '[data-testid="SideNav_AccountSwitcher_Button"]',
    );
    if (accountSwitcher) {
      const text = accountSwitcher.innerText || "";
      const match = text.match(/@([A-Za-z0-9_]{1,15})/);
      if (match && !RESERVED_PATHS.has(match[1].toLowerCase())) {
        return match[1];
      }
    }

    return null;
  };

  const getProfileInfo = () => {
    const isTwitter = /^(x|twitter)\.com$/i.test(location.hostname);
    if (!isTwitter) {
      return {
        isTwitter: false,
        isProfile: false,
        username: null,
        activeTab: "none",
        loggedInHandle: null,
      };
    }

    const segments = location.pathname.split("/").filter(Boolean);
    const loggedInHandle = getLoggedInHandle();

    if (segments.length === 0) {
      return {
        isTwitter: true,
        isProfile: false,
        username: null,
        activeTab: "home",
        loggedInHandle,
      };
    }

    const first = segments[0].toLowerCase();
    if (RESERVED_PATHS.has(first)) {
      return {
        isTwitter: true,
        isProfile: false,
        username: null,
        activeTab: first,
        loggedInHandle,
      };
    }

    // It is a user profile page
    const username = segments[0];
    let activeTab = "posts";

    if (segments.length > 1) {
      const sub = segments[1].toLowerCase();
      if (sub === "with_replies") {
        activeTab = "replies";
      } else if (sub === "status") {
        activeTab = "status";
      } else {
        activeTab = sub; // 'media', 'likes', 'highlights', etc.
      }
    } else {
      // Check DOM tab if available
      const selectedTab = document.querySelector(
        '[role="tab"][aria-selected="true"]',
      );
      const tabText = (selectedTab?.innerText || "").toLowerCase();
      if (tabText.includes("repl")) {
        activeTab = "replies";
      } else if (tabText.includes("post")) {
        activeTab = "posts";
      }
    }

    return {
      isTwitter: true,
      isProfile: activeTab !== "status",
      username,
      activeTab,
      url: location.href,
      loggedInHandle,
    };
  };

  const extractTextFromNode = (container) => {
    if (!container) return "";
    const pieces = [];

    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tagName = node.tagName.toLowerCase();
        if (tagName === "br") {
          pieces.push("\n");
          return;
        }
        if (tagName === "img") {
          const alt = node.getAttribute("alt");
          if (alt) pieces.push(alt);
          return;
        }
      }
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue;
        if (val) pieces.push(val);
        return;
      }
      const isBlock =
        node.nodeType === Node.ELEMENT_NODE &&
        (node.tagName.toLowerCase() === "div" || node.tagName.toLowerCase() === "p");
      if (isBlock && pieces.length > 0 && !pieces[pieces.length - 1].endsWith("\n")) {
        pieces.push("\n");
      }
      for (const child of node.childNodes) {
        walk(child);
      }
      if (isBlock && pieces.length > 0 && !pieces[pieces.length - 1].endsWith("\n")) {
        pieces.push("\n");
      }
    };

    walk(container);
    return pieces
      .join("")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n\s*\n+/g, "\n\n")
      .trim();
  };

  let contextSnapshot = null;
  let selectedInlinePost = null;
  let inlineDraftRequested = false;
  let selectedPath = location.pathname;
  const getPost = (selectedArticle = null) => {
    if (selectedPath !== location.pathname) { selectedInlinePost = null; inlineDraftRequested = false; selectedPath = location.pathname; }
    if (!selectedArticle && selectedInlinePost) {
      if (!selectedInlinePost.article.isConnected) return selectedInlinePost.post;
      const link = selectedInlinePost.article.querySelector('a[href*="/status/"] time')?.closest("a");
      if (link && link.getAttribute("href")?.includes(`/status/${selectedInlinePost.post.id}`)) selectedArticle = selectedInlinePost.article;
      else return selectedInlinePost.post;
    }
    const statusMatch = location.pathname.match(/\/status\/(\d+)/);

    // Only extract post context when viewing a specific post page.
    // On the home feed, profile pages, notifications, etc., there is no
    // single focal post to detect, so return null to avoid broadcasting
    // a random tweet from the timeline as the "current post".
    if (!statusMatch && !selectedArticle) return null;

    let article = selectedArticle;
    if (statusMatch && !article) {
      article = [...document.querySelectorAll("article")].find((a) =>
        a.querySelector(`a[href*="/status/${statusMatch[1]}"]`),
      );
      if (!article) {
        // Fallback: on status page, the focal tweet is the primary article in the main column
        const primaryCol = document.querySelector('[data-testid="primaryColumn"]');
        if (primaryCol) {
          article =
            primaryCol.querySelector('article[data-testid="tweet"]') ||
            primaryCol.querySelector("article");
        }
      }
    }
    if (!article) {
      article = [...document.querySelectorAll("article")].find((a) => {
        const r = a.getBoundingClientRect();
        return r.top < innerHeight && r.bottom > 80;
      });
    }
    if (!article) return null;

    // 1. Post ID and Canonical Link
    const link = article.querySelector('a[href*="/status/"] time')?.closest("a") || article.querySelector('a[href*="/status/"]');
    const href = link ? link.getAttribute("href") : "";
    const idMatch =
      (href && href.match(/\/status\/(\d+)/)) ||
      location.pathname.match(/\/status\/(\d+)/);
    const id = idMatch ? idMatch[1] : null;
    const canonicalUrl = link
      ? new URL(href, location.origin).href
      : location.href;

    // 2. Author display name, @handle & profile picture
    const userElem = article.querySelector('[data-testid="User-Name"]');
    let authorName = "";
    let authorHandle = "";
    if (userElem) {
      const userText = userElem.innerText || "";
      const handleMatch = userText.match(/@([A-Za-z0-9_]{1,15})/);
      if (handleMatch) {
        authorHandle = handleMatch[1];
        const beforeHandle = userText.split("@")[0].split("\n")[0].trim();
        authorName = beforeHandle || authorHandle;
      } else {
        authorName = userText.split("\n")[0].trim();
      }
    } else {
      const profileLink = [...article.querySelectorAll('a[href^="/"]')].find((a) => {
        const seg = a.pathname.slice(1);
        return /^[A-Za-z0-9_]{1,15}$/.test(seg) && !RESERVED_PATHS.has(seg.toLowerCase());
      });
      if (profileLink) {
        authorHandle = profileLink.pathname.slice(1);
        const linkText = (profileLink.innerText || "").split("\n")[0].trim();
        authorName = linkText.replace(/^@/, "") || authorHandle;
      }
      if (!authorHandle) {
        const handleMatch = (article.innerText || "").match(/@([A-Za-z0-9_]{1,15})/);
        if (handleMatch) authorHandle = handleMatch[1];
      }
    }

    const authorAvatarUrl = extractAuthorAvatar(article, authorHandle, getLoggedInHandle());

    // 3. Main post text & quoted tweet separation
    let allTextNodes = [
      ...article.querySelectorAll('[data-testid="tweetText"]'),
    ];
    if (!allTextNodes.length) {
      const candidates = [...article.querySelectorAll('[lang], [dir="auto"]')].filter((el) =>
        !el.closest('[role="group"], a[href*="/status/"], a[href*="/analytics"]') &&
        (el.innerText || "").trim().length > 0,
      );
      allTextNodes = candidates.filter(
        (el) => !candidates.some((other) => other !== el && other.contains(el)),
      );
    }

    // Find any quote-tweet wrapper inside the article
    const quoteContainer = article.querySelector(
      '[data-testid="quoteTweet"], [data-testid="quotedTweet"]'
    );

    let mainNodes = [];
    let quoteNodes = [];

    if (quoteContainer) {
      mainNodes = allTextNodes.filter((node) => !quoteContainer.contains(node));
      quoteNodes = allTextNodes.filter((node) => quoteContainer.contains(node));
    } else {
      mainNodes = allTextNodes.length > 0 ? [allTextNodes[0]] : [];
      quoteNodes = allTextNodes.slice(1);
    }

    let text = "";
    if (mainNodes.length > 0) {
      text = mainNodes
        .map((n) => {
          const domText = extractTextFromNode(n);
          const inner = (n.innerText || "").trim();
          return domText.length >= inner.length ? domText : inner;
        })
        .filter(Boolean)
        .join("\n\n");
    }

    let quoteContext = null;
    if (quoteNodes.length > 0) {
      const quoteBody = quoteNodes
        .map((n) => extractTextFromNode(n))
        .filter(Boolean)
        .join("\n\n");
      const quoteUserElem = article.querySelector(
        '[role="link"] [data-testid="User-Name"], [data-testid="quoteTweet"] [data-testid="User-Name"]'
      );
      const quoteUser = quoteUserElem
        ? (quoteUserElem.innerText.match(/@([A-Za-z0-9_]{1,15})/) || [])[1]
        : "";
      quoteContext = quoteBody
        ? quoteUser
          ? `@${quoteUser}: ${quoteBody}`
          : quoteBody
        : null;
    }

    // 4. Link & URL extraction (from tweet body and card)
    const cardElem = article.querySelector(
      '[data-testid="card.wrapper"], [data-testid="tweetCard"], [data-testid="card.layoutLarge.detail"], [data-testid="card.layoutSmall.detail"]',
    );
    let cardContext = null;
    let cardTitle = null;
    let cardDescription = null;
    let linkDomain = null;
    let linkUrl = null;

    if (cardElem) {
      const rawCard = (cardElem.innerText || "").trim();
      if (rawCard) {
        cardContext = rawCard.replace(/\r?\n+/g, " · ");
      }
      const cardLink = cardElem.querySelector("a[href]");
      if (cardLink) {
        linkUrl = cardLink.getAttribute("href") || "";
      }
      // Extract domain from card layout detail (e.g. omfgdogs.com, github.com)
      const domainSpan = cardElem.querySelector(
        '[data-testid="card.layoutLarge.detail"] span, [data-testid="card.layoutSmall.detail"] span, [dir="ltr"]',
      );
      if (domainSpan) {
        const textCandidate = (domainSpan.innerText || "").trim().toLowerCase();
        if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(textCandidate)) {
          linkDomain = textCandidate;
        }
      }
      // Extract card title
      const titleEl = cardElem.querySelector(
        '[data-testid="card.layoutLarge.detail"] div[dir="auto"], [data-testid="card.layoutSmall.detail"] div[dir="auto"]',
      );
      if (titleEl) {
        cardTitle = (titleEl.innerText || "").trim();
      }
    }

    // Also check links inside the tweet text itself
    const tweetLinks = [
      ...article.querySelectorAll('[data-testid="tweetText"] a[href]'),
    ];
    for (const a of tweetLinks) {
      const href = a.getAttribute("href") || "";
      const aText = (a.innerText || "").trim();
      // Skip mentions (@user) and hashtags (#tag)
      if (aText.startsWith("@") || aText.startsWith("#")) continue;

      if (!linkUrl && href) {
        linkUrl = href;
      }
      // If the link text is a domain or URL, capture it
      if (!linkDomain && aText) {
        const cleanAText = aText
          .replace(/^https?:\/\//i, "")
          .replace(/[\s\r\n]+/g, "")
          .replace(/[….]+$/, "");
        const domainMatch = cleanAText.match(/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (domainMatch) {
          const candidate = domainMatch[1].toLowerCase().replace(/^www\./, "");
          if (!candidate.includes("twitter.com") && !candidate.includes("x.com") && !candidate.includes("t.co")) {
            linkDomain = candidate;
          }
        }
      }
    }

    // Regex fallback if text explicitly mentions a domain like omfgdogs.com or github.com
    if (!linkDomain && text) {
      const normalizedText = text.replace(/https?:\/\/\s+/gi, "https://");
      const domainMatch = normalizedText.match(
        /\b([a-zA-Z0-9.-]+\.(?:com|org|net|io|ai|co|xyz|dev|app|so|me|tv|sh|gg|is|tech|info|edu|gov|ca|uk|in|de|fr|jp|au|space|site|online|live|club|design|art))\b/i,
      );
      if (domainMatch) {
        const candidate = domainMatch[1].toLowerCase().replace(/^www\./, "").replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]+$/, "");
        if (!candidate.includes("twitter.com") && !candidate.includes("x.com") && !candidate.includes("t.co")) {
          linkDomain = candidate;
          if (!linkUrl || linkUrl.includes("t.co")) {
            linkUrl = `https://${linkDomain}`;
          }
        }
      }
    }

    if (linkDomain && (!linkUrl || linkUrl.includes("t.co"))) {
      linkUrl = `https://${linkDomain}`;
    }

    const hasLink = Boolean(linkUrl || linkDomain || cardContext);

    // 5. Media flags, GIF detection & video thumbnails
    const hasImage = Boolean(
      article.querySelector('[data-testid="tweetPhoto"]') ||
      article.querySelector('img[src*="pbs.twimg.com/media/"]'),
    );
    const videoElem = article.querySelector("video");
    const hasVideo = Boolean(
      videoElem ||
      article.querySelector(
        '[data-testid="videoPlayer"], [data-testid="videoComponent"]',
      ),
    );
    const isGif = Boolean(
      article.querySelector('[aria-label*="GIF"], [aria-label*="gif"]') ||
      (videoElem &&
        videoElem.hasAttribute("loop") &&
        !article.querySelector('[data-testid="playButton"]')),
    );

    // Extract video poster or thumbnail
    let videoPoster = null;
    if (videoElem && videoElem.poster) {
      videoPoster = videoElem.poster;
    } else {
      const compImg = article.querySelector(
        '[data-testid="videoPlayer"] img, [data-testid="videoComponent"] img',
      );
      if (compImg) {
        videoPoster = compImg.currentSrc || compImg.src || null;
      }
    }

    const imageAlts = [
      ...article.querySelectorAll('[data-testid="tweetPhoto"] img[alt]'),
    ]
      .map((img) => img.getAttribute("alt"))
      .filter(
        (alt) =>
          alt &&
          !alt.startsWith("Image") &&
          !alt.startsWith("Profile photo") &&
          !alt.includes("avatar"),
      );
    const imageAlt = imageAlts.join("; ") || null;

    const images = [...article.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]')]
      .map((img) => img.currentSrc || img.src)
      .filter(
        (src) =>
          src &&
          src.includes("pbs.twimg.com/media/"),
      );

    if (videoPoster && !images.includes(videoPoster)) {
      images.unshift(videoPoster);
    }

    // 5b. Conversation Parentage (The thread context above this post)
    let parentContext = null;
    try {
      const sid = statusMatch ? statusMatch[1] : null;
      if (sid && id === sid && !article.closest('[role="dialog"]')) {
        const pageArticles = [...document.querySelectorAll('article[data-testid="tweet"], article')].filter(
          (a) => !a.closest('[role="dialog"]')
        );
        const focalIndex = pageArticles.indexOf(article);
        if (focalIndex > 0) {
          const parentArt = pageArticles[focalIndex - 1];
          const pUserElem = parentArt.querySelector('[data-testid="User-Name"]');
          const pTextElem = parentArt.querySelector('[data-testid="tweetText"]');
          if (pTextElem) {
            let pHandle = "";
            if (pUserElem) {
              const m = (pUserElem.innerText || "").match(/@([A-Za-z0-9_]{1,15})/);
              if (m) pHandle = m[1];
            }
            const pText = extractTextFromNode(pTextElem).slice(0, 400);
            if (pText) {
              parentContext = pHandle ? `@${pHandle}: "${pText}"` : `"${pText}"`;
            }
          }
        }
      }
    } catch {}

    // Fallback if text is empty but card or media is attached
    if (!text) {
      if (cardContext) {
        text = `[Shared Link: ${cardContext}]`;
      } else if (hasImage || hasVideo) {
        text = `[Media Post: ${imageAlt || (isGif ? "GIF" : hasVideo ? "Video" : "Image")}]`;
      }
    }

    if (!text && !cardContext && !hasImage && !hasVideo && !hasLink) return null;

    // 6. Thread comments extraction (Context Awareness)
    const threadComments = [];
    const contextArticles = [];
    try {
      if (isContextAwarenessEnabled && statusMatch && id === statusMatch[1]) {
        const allArticles = [...document.querySelectorAll('article[data-testid="tweet"], article')];
        const mainIndex = allArticles.indexOf(article);
        if (mainIndex !== -1) {
          // Collect up to 10 loaded replies, skipping promoted posts.
          const subsequentArticles = allArticles.slice(mainIndex + 1, mainIndex + 51);
          for (const replyArticle of subsequentArticles) {
            if (threadComments.length >= 10) break;
            if (isAdOrPromotedArticle(replyArticle)) continue;

            const replyUserEl = replyArticle.querySelector('[data-testid="User-Name"]');
            let replyHandle = "";
            let replyName = "";
            if (replyUserEl) {
              const m = (replyUserEl.innerText || "").match(/@([A-Za-z0-9_]{1,15})/);
              if (m) replyHandle = m[1];
              const parts = (replyUserEl.innerText || "").split("@");
              if (parts[0]) replyName = parts[0].trim();
            }
            const replyTextEl = replyArticle.querySelector('[data-testid="tweetText"]');
            let replyText = replyTextEl ? extractTextFromNode(replyTextEl) : "";

            const replyGif = replyArticle.querySelector('[aria-label*="GIF"], [aria-label*="gif"]');
            const replyImg = replyArticle.querySelector('img[alt]');
            let mediaNote = "";
            if (replyGif) {
              const alt = replyImg ? replyImg.getAttribute("alt") : "";
              mediaNote = alt ? `[GIF: ${alt}]` : "[GIF reaction]";
            } else if (replyArticle.querySelector("video")) {
              mediaNote = "[Video attached]";
            } else if (replyArticle.querySelector('[data-testid="tweetPhoto"]')) {
              mediaNote = "[Image attached]";
            }

            if (mediaNote && !replyText) {
              replyText = mediaNote;
            } else if (mediaNote) {
              replyText = `${replyText} ${mediaNote}`.trim();
            }

            if (replyText || replyHandle) {
              threadComments.push({
                handle: replyHandle ? `@${replyHandle}` : "User",
                name: replyName || replyHandle || "User",
                text: replyText ? replyText.slice(0, 300) : "",
              });
              contextArticles.push(replyArticle);
            }
          }
        }
      }
    } catch {}

    contextSnapshot = { id: id || canonicalUrl, article, comments: threadComments, articles: contextArticles };
    return {
      id: id || canonicalUrl,
      text,
      authorName: authorName || "Author",
      authorHandle: authorHandle || "",
      authorAvatarUrl: authorAvatarUrl || null,
      url: canonicalUrl,
      cardContext: cardContext || null,
      cardTitle: cardTitle || null,
      cardDescription: cardDescription || null,
      linkUrl: linkUrl || null,
      linkDomain: linkDomain || null,
      hasLink,
      quoteContext: quoteContext || null,
      parentContext: parentContext || null,
      hasImage,
      hasVideo,
      isGif,
      videoPoster: videoPoster || null,
      imageAlt: imageAlt || null,
      images: images.slice(0, 4),
      threadComments,
    };
  };

  // -------------------------------------------------------------
  // On-Page Visual Highlight for Context Awareness Thread Tweets
  // -------------------------------------------------------------
  let isContextAwarenessEnabled = false;

  const syncContextAwarenessSetting = () => {
    try {
      chrome.storage?.local?.get(["oneReplyDials", "dials"], (res) => {
        const val =
          res?.oneReplyDials?.contextAware ?? res?.dials?.contextAware;
        if (typeof val === "boolean") {
          isContextAwarenessEnabled = val;
          if (!isContextAwarenessEnabled) {
            clearThreadContextHighlights();
          }
        }
      });
    } catch {}
  };

  syncContextAwarenessSetting();

  try {
    chrome.storage?.onChanged?.addListener((changes, areaName) => {
      if (areaName === "local" && (changes.oneReplyDials || changes.dials)) {
        syncContextAwarenessSetting();
      }
    });
  } catch {}

  const isAdOrPromotedArticle = (art) => {
    if (!art) return true;
    if (art.querySelector('[data-testid="placementTracking"]')) return true;
    if ([...art.querySelectorAll("span, a")].some((el) => /^(ad|promoted|sponsored)$/i.test((el.textContent || "").trim()))) return true;
    const txt = (art.innerText || "").slice(0, 300);
    return /\b(Promoted|Ad by|Sponsored)\b/i.test(txt);
  };

  const clearThreadContextHighlights = () => {
    document.querySelectorAll("[data-onereply-context]").forEach((article) => {
      article.removeAttribute("data-onereply-context");
      article.removeAttribute("data-onereply-context-index");
    });
  };

  const markThreadContextTweet = (replyArticle, index) => {
    if (!document.getElementById("onereply-context-style")) {
      const style = document.createElement("style");
      style.id = "onereply-context-style";
      style.textContent = '[data-onereply-context="true"] { position: relative; outline: 2px solid #7764ff !important; outline-offset: -2px; border-radius: 12px; } [data-onereply-context="true"]::after { content: "OneReply · using as context"; position: absolute; right: 8px; bottom: 4px; z-index: 2; padding: 2px 7px; border-radius: 8px; background: #5545d4; color: #fff; font: 600 10px system-ui, sans-serif; pointer-events: none; }';
      document.head.appendChild(style);
    }
    if (!replyArticle) return;
    if (replyArticle.dataset.onereplyContext === "true") return;

    // Mark with a data attribute only — never inject DOM nodes or inline styles
    // into X's React-managed article elements, which causes layout mesh on re-render.
    replyArticle.dataset.onereplyContext = "true";
    replyArticle.dataset.onereplyContextIndex = String(index);
  };

  // -------------------------------------------------------------
  // On-Page Visual Highlight Box for Captured Tweets
  // -------------------------------------------------------------
  const highlightCapturedTweet = (article, captureIndex) => {
    if (!article || article.dataset.onereplyCaptured === "true") return;

    // Mark with a data attribute only — never inject DOM nodes or inline styles
    // into X's React-managed article elements, which causes layout mesh on re-render.
    article.dataset.onereplyCaptured = "true";
    article.dataset.onereplyCapturedIndex = String(captureIndex);
  };

  const clearCapturedHighlights = () => {
    document.querySelectorAll("[data-onereply-captured]").forEach((article) => {
      article.removeAttribute("data-onereply-captured");
      article.removeAttribute("data-onereply-captured-index");
    });
  };

  // -------------------------------------------------------------
  // In-page Floating Scan Pill UI
  // -------------------------------------------------------------
  const showScanPill = (text, onStopClick) => {
    let pill = document.getElementById("onereply-scan-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "onereply-scan-pill";
      pill.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 2147483647;
        background: #121316;
        color: #ffffff;
        padding: 9px 14px 9px 16px;
        border-radius: 9999px;
        font: 600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.12);
        display: flex;
        align-items: center;
        gap: 10px;
        user-select: none;
        transition: transform 0.2s ease, opacity 0.2s ease;
      `;

      const dot = document.createElement("span");
      dot.id = "onereply-scan-dot";
      dot.style.cssText = `
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10B981;
        box-shadow: 0 0 8px #10B981;
        flex-shrink: 0;
      `;

      const label = document.createElement("span");
      label.id = "onereply-scan-label";

      const stopBtn = document.createElement("button");
      stopBtn.id = "onereply-scan-stop";
      stopBtn.textContent = "Stop";
      stopBtn.style.cssText = `
        background: rgba(255,255,255,0.16);
        border: 1px solid rgba(255,255,255,0.22);
        color: #ffffff;
        border-radius: 9999px;
        padding: 3px 10px;
        font: 600 11px -apple-system, BlinkMacSystemFont, sans-serif;
        cursor: pointer;
        transition: background 0.15s ease;
      `;
      stopBtn.onmouseenter = () => {
        stopBtn.style.background = "rgba(255,255,255,0.28)";
      };
      stopBtn.onmouseleave = () => {
        stopBtn.style.background = "rgba(255,255,255,0.16)";
      };
      stopBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onStopClick) onStopClick();
      };

      pill.append(dot, label, stopBtn);
      document.body.append(pill);
    }

    const label = document.getElementById("onereply-scan-label");
    if (label) label.textContent = text;
  };

  const updateScanPill = (text) => {
    const label = document.getElementById("onereply-scan-label");
    if (label) label.textContent = text;
  };

  const hideScanPill = (msg) => {
    const pill = document.getElementById("onereply-scan-pill");
    if (!pill) return;
    const stopBtn = document.getElementById("onereply-scan-stop");
    if (stopBtn) stopBtn.style.display = "none";
    const dot = document.getElementById("onereply-scan-dot");
    if (dot) dot.style.background = "#6B7280";
    if (msg) updateScanPill(msg);

    setTimeout(() => {
      pill.style.opacity = "0";
      pill.style.transform = "translateY(10px)";
      setTimeout(() => pill.remove(), 250);
    }, 1500);
  };

  // -------------------------------------------------------------
  // Smart Low-Signal Filter & Extraction Logic
  // -------------------------------------------------------------
  const isSubstantiveReply = (rawText) => {
    if (!rawText) return false;
    const hasQuestion = rawText.includes("?");

    // Strip URLs
    let stripped = rawText.replace(/https?:\/\/\S+/gi, "");

    // Strip emojis
    stripped = stripped.replace(
      /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F9B0}-\u{1F9B3}]/gu,
      " ",
    );

    // Extract real words
    const words = stripped
      .replace(/[^\p{L}\p{N}'-]+/gu, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    // If question mark present and at least 2 words (e.g. "Why this?"), consider substantive
    if (hasQuestion && words.length >= 2) return true;

    // Otherwise, requires at least 3 real words
    return words.length >= 3;
  };

  const checkParentMedia = (article) => {
    try {
      const cell =
        article.closest('[data-testid="cellInnerDiv"]') ||
        article.parentElement;
      let parentArticle =
        cell?.previousElementSibling?.querySelector("article");
      if (!parentArticle) {
        const allArticles = [...document.querySelectorAll("article")];
        const idx = allArticles.indexOf(article);
        if (idx > 0) {
          parentArticle = allArticles[idx - 1];
        }
      }

      if (parentArticle) {
        return Boolean(
          parentArticle.querySelector('[data-testid="tweetPhoto"]') ||
          parentArticle.querySelector('[data-testid="videoPlayer"]') ||
          parentArticle.querySelector('[data-testid="videoComponent"]') ||
          parentArticle.querySelector('div[data-testid="preview-image"]') ||
          parentArticle.querySelector('img[src*="pbs.twimg.com/media/"]'),
        );
      }
    } catch {}
    return false;
  };

  const extractItemsFromDOM = (kind, targetHandle, samples, limit) => {
    const handle = (targetHandle || "").toLowerCase().replace(/^@/, "");
    const articles = [...document.querySelectorAll("article")];
    const newExtracted = [];

    for (const article of articles) {
      if (samples.size + newExtracted.length >= limit) break;

      // 1. Check for pure repost (ignore)
      const socialContext = article.querySelector(
        '[data-testid="socialContext"]',
      );
      if (socialContext && /reposted/i.test(socialContext.textContent || "")) {
        continue;
      }

      // 2. Check author and status links
      const statusLinks = [...article.querySelectorAll('a[href*="/status/"]')];
      let ownStatusId = null;
      let ownStatusUrl = null;

      for (const link of statusLinks) {
        const href = link.getAttribute("href") || "";
        const match = href.match(new RegExp(`/${handle}/status/(\\d+)`, "i"));
        if (match) {
          ownStatusId = match[1];
          ownStatusUrl = new URL(href, location.origin).href;
          break;
        }
      }

      // 3. For replies: check author username block
      const userNameNode = article.querySelector('[data-testid="User-Name"]');
      const userNameText = (userNameNode?.textContent || "").toLowerCase();
      const isAuthoredByTarget =
        userNameText.includes(`@${handle}`) || Boolean(ownStatusId);

      if (!isAuthoredByTarget || !ownStatusId) {
        continue; // Belongs to parent context tweet or other user
      }

      // 4. Extract tweet text
      const textNodes = [
        ...article.querySelectorAll('[data-testid="tweetText"]'),
      ];
      const text = textNodes
        .map((n) => extractTextFromNode(n))
        .filter(Boolean)
        .join("\n\n");

      // 5. Smart Quality Filtering
      if (kind === "posts") {
        if (text.length < 15) continue;
      } else {
        // Track B (Replies): Filter low-signal noise / 1-word reactions
        if (!isSubstantiveReply(text)) continue;
      }

      if (
        !samples.has(ownStatusId) &&
        !newExtracted.some((x) => x.id === ownStatusId)
      ) {
        const reactingToMedia =
          kind === "replies" ? checkParentMedia(article) : false;
        const item = {
          id: ownStatusId,
          text,
          url: ownStatusUrl || `https://x.com/${handle}/status/${ownStatusId}`,
          reactingToMedia,
        };
        newExtracted.push(item);
        // Highlight this article visually in real time
        highlightCapturedTweet(article, samples.size + newExtracted.length);
      }
    }

    return newExtracted;
  };

  // Perform bounded, cancellable scan with highlight & scroll restoration
  const startScan = (kind, limit, sendResponse) => {
    const info = getProfileInfo();
    const handle = info.username;

    if (!info.isProfile || !handle) {
      sendResponse({ error: "Please open an X profile page first." });
      return;
    }

    const targetHandle = handle.replace(/^@/, "").toLowerCase();
    const signedInHandle = (info.loggedInHandle || "").replace(/^@/, "").toLowerCase();
    if (!signedInHandle || signedInHandle !== targetHandle) {
      sendResponse({ error: "Voice Studio can scan only your own X profile." });
      return;
    }

    if (kind === "posts" && info.activeTab !== "posts") {
      sendResponse({ error: "Open your X Profile → Posts tab to scan." });
      return;
    }

    if (kind === "replies" && info.activeTab !== "replies") {
      sendResponse({
        error: "Switch to your X Profile → Replies tab to scan.",
      });
      return;
    }

    const initialScrollY = window.scrollY || document.documentElement.scrollTop;
    activeScanState = {
      isScanning: true,
      kind,
      limit,
      initialScrollY,
    };

    const label = kind === "posts" ? "Posts" : "Replies";
    const samples = new Map();

    const stopScanAction = () => {
      activeScanState.isScanning = false;
    };

    showScanPill(`Scanning ${label} (0/${limit})...`, stopScanAction);

    let rounds = 0;
    let unchangedCount = 0;
    let lastHeight = 0;

    const step = () => {
      // Collect and highlight visible items
      const newItems = extractItemsFromDOM(kind, handle, samples, limit);
      for (const item of newItems) {
        if (samples.size >= limit) break;
        if (!samples.has(item.id)) {
          samples.set(item.id, item);
        }
      }

      updateScanPill(`Scanning ${label} (${samples.size}/${limit})...`);

      // Check exit conditions
      if (!activeScanState.isScanning) {
        finishScan("Scan stopped");
        return;
      }

      if (samples.size >= limit) {
        finishScan(`✓ Saved ${samples.size} ${label.toLowerCase()}`);
        return;
      }

      const currentHeight = document.documentElement.scrollHeight;
      if (currentHeight === lastHeight) {
        unchangedCount++;
      } else {
        unchangedCount = 0;
      }
      lastHeight = currentHeight;

      if (rounds >= 100 || unchangedCount >= 4) {
        finishScan(`Finished · ${samples.size} ${label.toLowerCase()} saved`);
        return;
      }

      rounds++;
      window.scrollBy({
        top: Math.max(window.innerHeight * 0.75, 450),
        behavior: "smooth",
      });

      setTimeout(step, 500);
    };

    const finishScan = (completionMsg) => {
      activeScanState.isScanning = false;
      // Remove all visual highlights and restore scroll position
      clearCapturedHighlights();
      window.scrollTo({ top: initialScrollY, behavior: "smooth" });
      hideScanPill(completionMsg);

      sendResponse({
        success: true,
        posts: [...samples.values()],
        kind,
        username: handle,
        count: samples.size,
      });
    };

    step();
  };

  let lastInsertedDraft = null;

  // Message listener
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "SHOW_GENERATION_CONTEXT") {
      clearThreadContextHighlights();
      const snapshot = contextSnapshot;
      if (message.enabled && snapshot && String(snapshot.id) === String(message.postId) && JSON.stringify(snapshot.comments) === JSON.stringify(message.comments)) {
        markThreadContextTweet(snapshot.article, 0);
        snapshot.articles.forEach((article, index) => markThreadContextTweet(article, index + 1));
      }
      sendResponse({ success: true });
      return false;
    }
    if (message?.type === "CLEAR_GENERATION_CONTEXT") {
      clearThreadContextHighlights();
      sendResponse({ success: true });
      return false;
    }
    if (message?.type === "GET_POST" || message?.type === "GET_CURRENT_POST") {
      const post = getPost();
      const startDraft = Boolean(message.consumeInlineDraft && inlineDraftRequested && post);
      if (startDraft) inlineDraftRequested = false;
      sendResponse({ post, startDraft });
      return false;
    }

    if (message?.type === "INSERT_REPLY_TEXT" || message?.type === "INSERT_REPLY") {
      const opId = message.opId || `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const textToInsert = message.text || "";
      const targetPostId = message.postId || null;

      logInsertionStage(LogStage.RECEIVED, opId);

      // Check idempotency guard (protects against duplicate messaging/retransmission)
      const { isDuplicate } = checkAndMarkOpId(opId);
      if (isDuplicate) {
        logInsertionStage(LogStage.COMPLETED, opId, { skipped: true, reason: "duplicate_opId" });
        sendResponse({ success: true, opId, inserted: false, reason: "duplicate_opId" });
        return false;
      }

      (async () => {
        logInsertionStage(LogStage.OPERATION_STARTED, opId);

        // 1. Locate active X reply composer (modal popup has priority over background inline)
        let { element: composer, type: composerType } = findActiveComposer(document);

        // Do not insert into an unrelated open composer.
        if (composer && targetPostId) {
          const dialog = composer.closest('[role="dialog"]');
          const matchesDialog = dialog?.querySelector(`a[href*="/status/${targetPostId}"] time`);
          const matchesPage = !dialog && location.pathname.match(/\/status\/(\d+)/)?.[1] === targetPostId;
          if (!matchesDialog && !matchesPage) {
            sendResponse({ success: false, error: "Close the open reply composer, then try again." });
            return;
          }
        }

        // 2. If no composer is mounted, locate the focal tweet and click its native reply button
        if (!composer) {
          let targetArticle = null;
          if (targetPostId) {
            targetArticle = [...document.querySelectorAll("article")].find((a) =>
              a.querySelector(`a[href*="/status/${targetPostId}"] time`),
            );
          }
          if (!targetArticle && targetPostId) {
            sendResponse({ success: false, error: "The selected post is no longer visible. Open it again to insert your reply." });
            return;
          }
          if (!targetArticle) {
            const statusMatch = location.pathname.match(/\/status\/(\d+)/);
            if (statusMatch) {
              const primaryCol = document.querySelector('[data-testid="primaryColumn"]');
              if (primaryCol) {
                targetArticle =
                  primaryCol.querySelector('article[data-testid="tweet"]') ||
                  primaryCol.querySelector("article");
              }
            }
          }
          if (!targetArticle) {
            targetArticle = [...document.querySelectorAll("article")].find((a) => {
              const r = a.getBoundingClientRect();
              return r.top < innerHeight && r.bottom > 80;
            });
          }

          if (targetArticle) {
            const replyBtn = targetArticle.querySelector('[data-testid="reply"], button[aria-label*="Reply" i], [role="button"][aria-label*="Reply" i]');
            if (replyBtn) {
              replyBtn.click();
              // Poll up to 1000ms for X's modal or inline composer to mount
              for (let i = 0; i < 20; i++) {
                await new Promise((r) => setTimeout(r, 50));
                const found = findActiveComposer(document);
                if (found.element) {
                  composer = found.element;
                  composerType = found.type;
                  break;
                }
              }
            }
          }
        }

        // 3. If composer found, safely focus and insert using Draft.js native pipeline
        if (composer) {
          logInsertionStage(LogStage.TARGET_IDENTIFIED, opId, { type: composerType });

          try {
            const currentContent = (composer.tagName === "TEXTAREA" || composer.tagName === "INPUT"
              ? composer.value
              : composer.textContent || composer.innerText) || "";
            const decision = determineInsertionAction(currentContent, textToInsert, lastInsertedDraft);

            if (decision.action === "skip") {
              logInsertionStage(LogStage.COMPLETED, opId, { skipped: true, reason: decision.reason });
              sendResponse({ success: true, opId, inserted: false, reason: decision.reason });
              return;
            }

            const pasteMode = decision.action === "replace_previous" ? "replace" : "cursor";

            // Dispatch single native-like paste event with DataTransfer payload.
            // Draft.js intercepts this via its internal editOnPaste / handlePastedText handler.
            // Because this is a synthetic event (isTrusted: false), Chrome never triggers
            // native DOM insertion, preventing double text insertion.
            // Draft.js updates its EditorState cleanly:
            // - Preserves <div data-contents="true"> and <span data-offset-key>
            // - Automatically hides the .public-DraftEditorPlaceholder-root
            // - Enables the native "Reply" button ([data-testid="tweetButtonInline"])
            // - Preserves single-character Backspace / Delete behavior
            logInsertionStage(LogStage.UPDATE_DISPATCHED, opId, { mode: pasteMode, action: decision.action });
            dispatchPasteEvent(composer, textToInsert, pasteMode);

            // Wait for React to process batched render and reconcile into DOM
            const isVerified = await verifyComposerContent(composer, textToInsert, 220);
            logInsertionStage(LogStage.VERIFIED, opId, { verified: isVerified });

            if (isVerified) {
              lastInsertedDraft = textToInsert;
              composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
              logInsertionStage(LogStage.COMPLETED, opId, { success: true });
              sendResponse({ success: true, opId, inserted: true, verified: true });
              return;
            }

            // Fallback ONLY if paste event was completely ignored (isVerified === false after waiting)
            // Use execCommand('insertText') without destroying DOM nodes
            logInsertionStage(LogStage.UPDATE_DISPATCHED, opId, { mode: "execCommand_fallback" });
            if (pasteMode === "replace") {
              document.execCommand("selectAll", false, null);
            }
            document.execCommand("insertText", false, textToInsert);

            const fallbackVerified = await verifyComposerContent(composer, textToInsert, 150);
            logInsertionStage(LogStage.VERIFIED, opId, { fallbackVerified });

            lastInsertedDraft = textToInsert;
            composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
            logInsertionStage(LogStage.COMPLETED, opId, { success: true, fallback: true });
            sendResponse({ success: true, opId, inserted: true, verified: fallbackVerified });
            return;
          } catch (err) {
            logInsertionStage(LogStage.FAILED, opId, { error: err.message });
            // Fall through to clipboard fallback
          }
        }

        // 4. Fallback if composer still cannot be found: copy to clipboard
        logInsertionStage(LogStage.FAILED, opId, { reason: "no_composer_found" });
        try {
          await navigator.clipboard.writeText(textToInsert);
          sendResponse({ success: true, opId, fallbackCopied: true });
        } catch (clipErr) {
          sendResponse({ success: false, opId, reason: "no_composer" });
        }
      })();
      return true; // Keep channel open for async response
    }

    if (message?.type === "CHECK_PROFILE_TAB") {
      sendResponse(getProfileInfo());
      return false;
    }

    if (message?.type === "STOP_SCAN") {
      if (activeScanState.isScanning) {
        activeScanState.isScanning = false;
        clearCapturedHighlights();
        sendResponse({ stopped: true });
      } else {
        sendResponse({ stopped: false });
      }
      return false;
    }

    if (message?.type === "SET_CONTEXT_AWARENESS") {
      isContextAwarenessEnabled = Boolean(message.enabled);
      if (!isContextAwarenessEnabled) {
        clearThreadContextHighlights();
      } else {
        lastPostKey = "";
        publishPostContext();
      }
      sendResponse({ success: true, enabled: isContextAwarenessEnabled });
      return false;
    }

    if (message?.type === "START_SCAN") {
      const kind = message.kind === "replies" ? "replies" : "posts";
      const limit = Number(message.limit) || (kind === "replies" ? 50 : 40);
      startScan(kind, limit, sendResponse);
      return true; // Keep channel open for async response
    }
  });

  if (isXPage) startComposerEnhance({ send: safeSendMessage, openPanel: () => safeSendMessage({ type: "OPEN_INLINE_REPLY" }), getPostContext: (composer) => {
    if (composer.closest('[role="dialog"]')) return null;
    const id = location.pathname.match(/^\/[^/]+\/status\/(\d+)/)?.[1];
    if (!id) return null;
    const article = [...document.querySelectorAll('article[data-testid="tweet"], article')].find(a =>
      [...a.querySelectorAll('a[href*="/status/"]')].some(link => link.closest('article') === a && link.pathname.match(/\/status\/(\d+)/)?.[1] === id)
    );
    return article ? (getPost(article)?.text?.slice(0, 4000) || null) : null;
  } });

  startInlineButtons({
    onClick(article, done) {
      const post = getPost(article);
      if (!post?.id || !post.text) return done("Post context unavailable");
      selectedInlinePost = { article, post };
      selectedPath = location.pathname;
      safeSendMessage({ type: "OPEN_INLINE_REPLY" }, (response, error) => {
        if (error || !response?.success) return done(error || response?.error || "Could not open OneReply");
        inlineDraftRequested = true;
        safeSendMessage({ type: "INLINE_DRAFT_READY" });
        done();
      });
    },
  });

  // Automatically broadcast current post context on page changes
  let lastPostKey = "";
  const publishPostContext = () => {
    const post = getPost();
    const key = post ? JSON.stringify([post.id || post.url, post.text, post.threadComments]) : "";
    if (key === lastPostKey) return;
    clearThreadContextHighlights();
    lastPostKey = key;
    safeSendMessage({ type: "POST_CONTEXT", post });
  };

  window.addEventListener("popstate", () => {
    clearThreadContextHighlights();
    lastPostKey = "";
    setTimeout(publishPostContext, 300);
  });

  publishPostContext();
  new MutationObserver(() => {
    clearTimeout(window.__onereplyTimer);
    window.__onereplyTimer = setTimeout(publishPostContext, 250);
  }).observe(document.body, { childList: true, subtree: true });
})();
