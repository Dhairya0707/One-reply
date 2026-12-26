import { readVoiceSample } from "./core/voice-scan.js";
import { profileOwner } from "./core/profile-owner.js";
import {
  findActiveComposer,
  matchesReplyComposer,
  determineInsertionAction,
  dispatchPasteEvent,
  readComposerText,
  verifyComposerContent,
  checkAndMarkOpId,
  logInsertionStage,
  LogStage,
} from "./core/composer-insertion.js";
import { startInlineButtons } from "./core/inline-buttons.js";
import { replaceDraftText, startComposerEnhance } from "./core/composer-enhance.js";
import { extractAuthorAvatar } from "./core/avatar-extractor.js";
import { collectParentContext, extractVideoTranscript, findFocalPost, findFocalVideoElement, getReplyTargetId, getPostStatusLink, getPostTextNodes, getQuoteContainer, getStatusId, recoverFocalCaption } from "./core/post-context.js";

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
        window.postMessage({ type: "TRIGGER_ONEREPLY_SYNC" }, window.location.origin);
        sendResponse({ triggered: true });
      }
    });

    // Notify web app that the OneReply extension is installed and listening
    window.postMessage({ type: "ONEREPLY_EXTENSION_READY" }, window.location.origin);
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

  const getLoggedInHandle = () => profileOwner(document, location, RESERVED_PATHS);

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
  const getPost = (selectedArticle = null, { useInlineSelection = true } = {}) => {
    if (selectedPath !== location.pathname) { selectedInlinePost = null; inlineDraftRequested = false; selectedPath = location.pathname; }
    const statusId = getReplyTargetId(location.pathname, location.search);
    const primaryColumn = document.querySelector('[data-testid="primaryColumn"]');
    const pageArticles = statusId
      ? [...(primaryColumn || document).querySelectorAll("article")].filter(
          (article) => !article.parentElement?.closest("article") && !article.closest('[role="dialog"]'),
        )
      : [];
    const focalArticle = statusId && (
      findFocalPost(pageArticles, statusId) ||
      (location.pathname === "/compose/post" ? document.querySelector('[role="dialog"] article') : null)
    );

    if (!selectedArticle && useInlineSelection && selectedInlinePost) {
      const { article, post } = selectedInlinePost;
      const articleId = article === focalArticle
        ? statusId
        : getStatusId(getPostStatusLink(article)?.pathname);
      if (!article.isConnected || articleId !== post.id) return post;
      selectedArticle = article;
    }

    const article = selectedArticle || focalArticle;
    if (!article) return null;

    // On a detail page the URL identifies the focal post even if its date is unlinked.
    const link = getPostStatusLink(article, statusId);
    const id = article === focalArticle ? statusId : getStatusId(link?.pathname);
    const canonicalUrl = article === focalArticle || !link ? location.href : link.href;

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
    const quoteContainer = getQuoteContainer(article);
    const { main: mainNodes, quoted: quoteNodes } = getPostTextNodes(article, quoteContainer, authorName);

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

    if (article === focalArticle) {
      text = recoverFocalCaption(text, {
        authorName,
        authorHandle,
        postId: id,
        metadataUrl: document.querySelector('meta[property="og:url"]')?.content ||
          document.querySelector('link[rel="canonical"]')?.href,
        title: document.title,
      });
    }

    let quoteContext = null;
    if (quoteNodes.length > 0) {
      const quoteBody = quoteNodes
        .map((n) => extractTextFromNode(n))
        .filter(Boolean)
        .join("\n\n");
      const quoteUserElem = quoteContainer?.querySelector('[data-testid="User-Name"]');
      const quoteUser = (quoteUserElem?.innerText || "").match(/@([A-Za-z0-9_]{1,15})/)?.[1];
      quoteContext = quoteBody
        ? quoteUser
          ? `@${quoteUser}: ${quoteBody}`
          : quoteBody
        : null;
    }

    // 4. Link & URL extraction (from focal post body and non-quoted card)
    const cardElem = [...article.querySelectorAll(
      '[data-testid="card.wrapper"], [data-testid="tweetCard"], [data-testid="card.layoutLarge.detail"], [data-testid="card.layoutSmall.detail"]',
    )].find((el) => el.closest("article") === article && !quoteContainer?.contains(el));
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
      const cardLink = cardElem.closest("a[href]") || cardElem.querySelector("a[href]");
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

    // Also check links strictly inside the focal post's text nodes (ignore UI buttons/Grok badges)
    const tweetLinks = mainNodes
      .flatMap((node) => [...node.querySelectorAll("a[href]")])
      .filter((a) => {
        if (a.closest("article") !== article || quoteContainer?.contains(a)) return false;
        try {
          const url = new URL(a.href);
          return /^https?:$/.test(url.protocol) && !/(^|\.)(x|twitter)\.com$/i.test(url.hostname);
        } catch {
          return false;
        }
      });

    for (const a of tweetLinks) {
      const href = a.getAttribute("href") || "";
      const aText = (a.innerText || "").trim();
      // Skip mentions (@user) and hashtags (#tag)
      if (aText.startsWith("@") || aText.startsWith("#")) continue;

      if (!linkUrl && /^https?:\/\//i.test(href)) {
        const expanded = a.getAttribute("title") || "";
        linkUrl = /^https?:\/\/[^\s]+$/i.test(expanded) ? expanded : href;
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
          if (!linkUrl) {
            linkUrl = `https://${linkDomain}`;
          }
        }
      }
    }

    if (linkDomain && !linkUrl) {
      linkUrl = `https://${linkDomain}`;
    }

    const hasLink = Boolean(linkUrl || linkDomain || cardContext);

    // 5. Media flags, GIF detection & video thumbnails
    const hasImage = Boolean(
      article.querySelector('[data-testid="tweetPhoto"]') ||
      article.querySelector('img[src*="pbs.twimg.com/media/"]'),
    );
    const videoElem = findFocalVideoElement(article);
    const hasVideo = Boolean(
      videoElem ||
      article.querySelector(
        '[data-testid="videoPlayer"], [data-testid="videoComponent"]',
      ),
    );
    const isGif = Boolean(
      article.querySelector('[data-testid="videoPlayer"] [aria-label*="GIF" i], [data-testid="videoComponent"] [aria-label*="GIF" i]') ||
      (videoElem &&
        videoElem.hasAttribute("loop") &&
        !article.querySelector('[data-testid="playButton"]')),
    );

    const videoTranscript = videoElem ? extractVideoTranscript(videoElem, article) : null;
    const videoDurationSec =
      videoElem && Number.isFinite(videoElem.duration) && videoElem.duration > 0
        ? Number(videoElem.duration.toFixed(1))
        : null;
    const rawVideoSrc = videoElem ? (videoElem.currentSrc || videoElem.src || "") : "";
    const directVideoUrl = /^https:\/\/[^/]*twimg\.com\/.*\.mp4/i.test(rawVideoSrc)
      ? rawVideoSrc
      : null;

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

    const parentContext = collectParentContext(pageArticles, article, extractTextFromNode, isAdOrPromotedArticle);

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
      if (isContextAwarenessEnabled && article === focalArticle) {
        const mainIndex = pageArticles.indexOf(article);
        if (mainIndex !== -1) {
          // Collect up to 10 loaded replies, skipping promoted posts.
          const subsequentArticles = pageArticles.slice(mainIndex + 1, mainIndex + 51);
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
            let replyText = getPostTextNodes(replyArticle).main
              .map(extractTextFromNode)
              .filter(Boolean)
              .join("\n\n");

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

    const statusTime =
      getPostStatusLink(article, id)?.querySelector("time")?.getAttribute("datetime") ||
      article.querySelector("time")?.getAttribute("datetime") ||
      null;

    contextSnapshot = { id: id || canonicalUrl, article, comments: threadComments, articles: contextArticles };
    return {
      id: id || canonicalUrl,
      postTimestamp: statusTime,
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
      parentContext: parentContext.text,
      parentImageUrl: parentContext.imageUrl,
      parentCount: parentContext.count,
      hasImage,
      hasVideo,
      isGif,
      videoPoster: videoPoster || null,
      videoUrl: directVideoUrl,
      videoTranscript,
      videoDurationSec,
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
    safeSendMessage({ type: "GET_CONTENT_SETTINGS" }, (settings) => {
      if (typeof settings?.contextAware !== "boolean") return;
      if (settings.contextAware !== isContextAwarenessEnabled) {
        isContextAwarenessEnabled = settings.contextAware;
        publishPostContext();
      }
    });
  };

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "CONTENT_SETTINGS_CHANGED") syncContextAwarenessSetting();
  });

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

  const ensureHighlightStyles = () => {
    if (document.getElementById("onereply-context-style")) return;
    const style = document.createElement("style");
    style.id = "onereply-context-style";
    style.textContent = `
      @keyframes onereplyContextReveal {
        0% {
          opacity: 0;
          transform: scale(0.992);
          background-position: -120% 0;
        }
        28% {
          opacity: 1;
          transform: scale(1);
        }
        100% {
          opacity: 1;
          transform: scale(1);
          background-position: 190% 0;
        }
      }
      @keyframes onereplyCaptureReveal {
        from {
          opacity: 0;
          transform: scale(0.992);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      [data-onereply-context="true"],
      [data-onereply-captured="true"] {
        position: relative;
        isolation: isolate;
      }
      /* Bleed cleanly outward into X's 12px/16px cell padding so every tweet gets
         ~10px inner padding around text/avatars and ~6px breathing margin inside X's column */
      [data-onereply-context="true"]::before {
        content: "";
        position: absolute;
        inset: -7px -10px;
        border-radius: 12px;
        pointer-events: none;
        z-index: -1;
        background-color: rgba(22, 87, 165, 0.058);
        border: 1px solid rgba(22, 87, 165, 0.22);
        background-image: linear-gradient(
          108deg,
          transparent 30%,
          rgba(56, 163, 241, 0.20) 50%,
          transparent 70%
        );
        background-size: 220% 100%;
        background-repeat: no-repeat;
        background-position: 190% 0;
        animation: onereplyContextReveal 1.05s cubic-bezier(0.22, 1, 0.36, 1) both;
        transition: background-color 0.24s ease, border-color 0.24s ease;
      }
      [data-onereply-context="true"][data-onereply-context-index="0"]::before {
        inset: -8px -10px;
        background-color: rgba(22, 87, 165, 0.082);
        border-color: rgba(22, 87, 165, 0.34);
        box-shadow: 0 2px 10px -6px rgba(22, 87, 165, 0.28);
      }
      /* Staggered top-to-bottom thread reading cascade */
      [data-onereply-context-index="1"]::before { animation-delay: 65ms; }
      [data-onereply-context-index="2"]::before { animation-delay: 130ms; }
      [data-onereply-context-index="3"]::before { animation-delay: 195ms; }
      [data-onereply-context-index="4"]::before { animation-delay: 260ms; }
      [data-onereply-context-index="5"]::before { animation-delay: 325ms; }
      [data-onereply-context-index="6"]::before { animation-delay: 390ms; }
      [data-onereply-context-index="7"]::before { animation-delay: 455ms; }
      [data-onereply-context-index="8"]::before { animation-delay: 520ms; }
      [data-onereply-context-index="9"]::before { animation-delay: 585ms; }
      [data-onereply-context-index="10"]::before { animation-delay: 650ms; }

      /* Dark / Dim X surface tuning */
      :root[data-theme="dark"] [data-onereply-context="true"]::before {
        background-color: rgba(124, 196, 250, 0.075);
        border-color: rgba(124, 196, 250, 0.24);
        background-image: linear-gradient(
          108deg,
          transparent 30%,
          rgba(124, 196, 250, 0.22) 50%,
          transparent 70%
        );
      }
      :root[data-theme="dark"] [data-onereply-context="true"][data-onereply-context-index="0"]::before {
        background-color: rgba(124, 196, 250, 0.11);
        border-color: rgba(124, 196, 250, 0.38);
        box-shadow: 0 2px 12px -6px rgba(56, 163, 241, 0.32);
      }

      [data-onereply-captured="true"]::before {
        content: "";
        position: absolute;
        inset: -7px -10px;
        border-radius: 12px;
        pointer-events: none;
        z-index: -1;
        background-color: rgba(15, 118, 81, 0.075);
        border: 1px solid rgba(15, 118, 81, 0.32);
        animation: onereplyCaptureReveal 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      :root[data-theme="dark"] [data-onereply-captured="true"]::before {
        background-color: rgba(52, 211, 153, 0.10);
        border-color: rgba(52, 211, 153, 0.36);
      }
      @media (prefers-reduced-motion: reduce) {
        [data-onereply-context="true"]::before,
        [data-onereply-captured="true"]::before {
          animation: none;
          background-image: none;
        }
      }
    `;
    document.head.appendChild(style);
  };

  const resolveContextHighlightTarget = (article, index) => {
    if (!article) return null;
    // In X's x-web DOM, the focal <article> also wraps the "Relevant" sort bar
    // and the inline "Post your reply" composer. Target only the post content block
    // so the highlight frames the tweet itself instead of wrapping the reply box.
    if (
      index === 0 &&
      article.querySelector('[data-composer="v1"], form textarea, [data-testid="tweetTextarea_0"]')
    ) {
      const container = article.firstElementChild;
      const body = container?.firstElementChild;
      if (body && container.children.length >= 2) {
        return body;
      }
    }
    return article;
  };

  const markThreadContextTweet = (replyArticle, index) => {
    ensureHighlightStyles();
    const target = resolveContextHighlightTarget(replyArticle, index);
    if (!target) return;
    if (target.dataset.onereplyContext === "true") return;

    // Mark with a data attribute only — never inject DOM nodes or inline styles
    // into X's React-managed elements, which causes layout mesh on re-render.
    target.dataset.onereplyContext = "true";
    target.dataset.onereplyContextIndex = String(index);
  };

  // -------------------------------------------------------------
  // On-Page Visual Highlight Box for Captured Tweets
  // -------------------------------------------------------------
  const highlightCapturedTweet = (article, captureIndex) => {
    ensureHighlightStyles();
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
        background: #112739;
        color: #ffffff;
        padding: 9px 12px 9px 14px;
        border-radius: 10px;
        font: 600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-shadow: 0 8px 24px rgba(17, 39, 57, 0.24), 0 0 0 1px rgba(255,255,255,0.12);
        display: flex;
        align-items: center;
        gap: 10px;
        user-select: none;
        transition: transform 0.2s ease, opacity 0.2s ease;
      `;

      const dot = document.createElement("span");
      dot.id = "onereply-scan-dot";
      dot.style.cssText = `
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34d399;
        flex-shrink: 0;
      `;

      const label = document.createElement("span");
      label.id = "onereply-scan-label";

      const stopBtn = document.createElement("button");
      stopBtn.id = "onereply-scan-stop";
      stopBtn.textContent = "Stop";
      stopBtn.style.cssText = `
        background: rgba(255,255,255,0.14);
        border: 1px solid rgba(255,255,255,0.2);
        color: #ffffff;
        border-radius: 6px;
        padding: 3px 9px;
        font: 600 11.5px -apple-system, BlinkMacSystemFont, sans-serif;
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

      const sample = readVoiceSample(article, handle, extractTextFromNode);
      if (!sample) continue;
      if (kind === "posts" ? sample.text.length < 15 : !isSubstantiveReply(sample.text)) continue;
      const duplicate = item => item.id === sample.id ||
        ((!item.url || !sample.url) && item.text === sample.text);
      if ([...samples.values()].some(duplicate) || newExtracted.some(duplicate)) continue;
      sample.reactingToMedia = kind === "replies" && checkParentMedia(article);
      newExtracted.push(sample);
      highlightCapturedTweet(article, samples.size + newExtracted.length);
    }

    return newExtracted;
  };

  // Perform bounded, cancellable scan with highlight & scroll restoration
  const startScan = (kind, limit, sendResponse) => {
    if (activeScanState.isScanning) {
      sendResponse({ error: "Stop the current scan before starting another." });
      return;
    }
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

    const scan = activeScanState;
    const stopScanAction = () => {
      scan.isScanning = false;
    };

    showScanPill(`Scanning ${label} (0/${limit})...`, stopScanAction);

    let rounds = 0;
    let unchangedCount = 0;
    let lastPosition = -1;
    const scanPath = location.pathname;

    const step = () => {
      if (!scan.isScanning || location.pathname !== scanPath) {
        finishScan("Scan stopped");
        return;
      }
      const previousCount = samples.size;
      // Collect and highlight visible items
      const newItems = extractItemsFromDOM(kind, handle, samples, limit);
      for (const item of newItems) {
        if (samples.size >= limit) break;
        if (!samples.has(item.id)) {
          samples.set(item.id, item);
        }
      }

      updateScanPill(`Scanning ${label} (${samples.size}/${limit})...`);

      if (samples.size !== previousCount) {
        safeSendMessage({ type: "VOICE_SCAN_PROGRESS", kind, count: samples.size, limit });
      }

      if (samples.size >= limit) {
        finishScan(`✓ Saved ${samples.size} ${label.toLowerCase()}`);
        return;
      }

      // X recycles timeline rows, so document height can stay constant while scrolling.
      const position = window.scrollY;
      unchangedCount = position === lastPosition && samples.size === previousCount ? unchangedCount + 1 : 0;
      lastPosition = position;

      if (rounds >= 180 || unchangedCount >= 4) {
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
      scan.isScanning = false;
      if (scan === activeScanState) {
        clearCapturedHighlights();
        if (location.pathname === scanPath) window.scrollTo({ top: initialScrollY, behavior: "smooth" });
      }
      const empty = !samples.size && completionMsg !== "Scan stopped";
      if (scan === activeScanState) hideScanPill(empty ? "No matching " + kind + " found" : completionMsg);

      sendResponse({
        success: !empty,
        ...(empty ? { error: `No matching ${kind} found for @${handle}. Open the ${label} tab, wait for the timeline to load and retry.` } : {}),
        posts: [...samples.values()],
        kind,
        username: handle,
        count: samples.size,
      });
    };

    step();
  };

  let lastInsertedDraft = null;
  let tempHideInline = false;

  // Message listener
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "GET_TEMP_HIDE_INLINE") {
      sendResponse({ hidden: tempHideInline });
      return false;
    }
    if (message?.type === "SET_TEMP_HIDE_INLINE") {
      tempHideInline = Boolean(message.hidden);
      if (tempHideInline) {
        clearThreadContextHighlights();
        clearCapturedHighlights();
      }
      sendResponse({ success: true, hidden: tempHideInline });
      return false;
    }
    if (message?.type === "SHOW_GENERATION_CONTEXT") {
      clearThreadContextHighlights();
      if (tempHideInline) {
        sendResponse({ success: true });
        return false;
      }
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
      const replaceExisting = message.replaceExisting === true;

      if (!textToInsert.trim() || (replaceExisting && !targetPostId)) {
        sendResponse({ success: false, error: "Open an X post and select a draft first." });
        return false;
      }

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

        const matchesTarget = (element) =>
          matchesReplyComposer(element, targetPostId, location, replaceExisting);

        const active = findActiveComposer(document);
        if (active.type === "modal" && !matchesTarget(active.element)) {
          sendResponse({ success: false, error: "Close the reply dialog for the other post, then try again." });
          return;
        }
        const { element: composer, type: composerType } = findActiveComposer(document, matchesTarget);
        if (!composer) {
          sendResponse({
            success: false,
            error: "Open the post and wait for its reply box to load, then try again.",
          });
          return;
        }

        // 3. If composer found, safely focus and insert using Draft.js native pipeline
        if (composer) {
          logInsertionStage(LogStage.TARGET_IDENTIFIED, opId, { type: composerType });

          try {
            const decision = determineInsertionAction(
              readComposerText(composer), textToInsert, lastInsertedDraft, { replaceExisting },
            );

            if (decision.action === "skip") {
              logInsertionStage(LogStage.COMPLETED, opId, { skipped: true, reason: decision.reason });
              sendResponse({ success: true, opId, inserted: false, reason: decision.reason });
              return;
            }

            const pasteMode = replaceExisting || decision.action === "replace_previous" ? "replace" : "cursor";
            const verifyExact = pasteMode === "replace";

            logInsertionStage(LogStage.UPDATE_DISPATCHED, opId, { mode: pasteMode, action: decision.action });
            dispatchPasteEvent(composer, textToInsert, pasteMode);

            // Wait for React to process batched render and reconcile into DOM
            const isVerified = await verifyComposerContent(composer, textToInsert, 220, verifyExact);
            logInsertionStage(LogStage.VERIFIED, opId, { verified: isVerified });

            if (isVerified) {
              lastInsertedDraft = textToInsert;
              composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
              logInsertionStage(LogStage.COMPLETED, opId, { success: true });
              sendResponse({ success: true, opId, inserted: true, verified: true });
              return;
            }

            // Retry against the same composer. Scope the selection to the editor.
            if (!composer.isConnected || !matchesTarget(composer) || findActiveComposer(document, matchesTarget).element !== composer) {
              sendResponse({ success: false, error: "The X reply composer changed. Try inserting again." });
              return;
            }
            logInsertionStage(LogStage.UPDATE_DISPATCHED, opId, { mode: "editor_fallback" });
            if (verifyExact) {
              replaceDraftText(composer, textToInsert);
            } else {
              composer.focus();
              if (composer.ownerDocument.activeElement === composer) {
                composer.ownerDocument.execCommand("insertText", false, textToInsert);
              }
            }

            const fallbackVerified = await verifyComposerContent(composer, textToInsert, 150, verifyExact);
            logInsertionStage(LogStage.VERIFIED, opId, { fallbackVerified });
            if (!fallbackVerified) {
              sendResponse({ success: false, error: "Could not verify the draft in the X reply box." });
              return;
            }

            lastInsertedDraft = textToInsert;
            composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
            logInsertionStage(LogStage.COMPLETED, opId, { success: true, fallback: true });
            sendResponse({ success: true, opId, inserted: true, verified: true });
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
      // A tab can finish loading before X hydrates the account controls.
      let attempts = 0;
      const check = () => {
        const info = getProfileInfo();
        if (info.loggedInHandle || attempts++ >= 8) {
          sendResponse(info);
          return;
        }
        setTimeout(check, 250);
      };
      check();
      return true;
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
      if (!isContextAwarenessEnabled) clearThreadContextHighlights();
      publishPostContext();
      sendResponse({ success: true, enabled: isContextAwarenessEnabled });
      return false;
    }

    if (message?.type === "START_SCAN") {
      const kind = message.kind === "replies" ? "replies" : "posts";
      const limit = Number(message.limit) || (kind === "replies" ? 100 : 40);
      startScan(kind, limit, sendResponse);
      return true; // Keep channel open for async response
    }
  });

  const hideInlineToolsUntilRefresh = () => {
    tempHideInline = true;
    clearThreadContextHighlights();
    clearCapturedHighlights();
    window.dispatchEvent(new CustomEvent("onereply:temp-hide-inline", { detail: { hidden: true } }));
  };

  if (isXPage) startComposerEnhance({ send: safeSendMessage, openPanel: () => safeSendMessage({ type: "OPEN_INLINE_REPLY" }), onHideTools: hideInlineToolsUntilRefresh, getPostContext: (composer) => {
    const dialog = composer.closest('[role="dialog"]');
    if (dialog) {
      // Reply modal: the post being replied to is the article inside the dialog.
      const article = dialog.querySelector('article[data-testid="tweet"], article');
      if (!article) return null;
      const modalPost = getPost(article);
      const pagePost = getPost(null, { useInlineSelection: false });
      return modalPost?.id && pagePost?.id === modalPost.id ? pagePost : modalPost;
    }
    return getPost(null, { useInlineSelection: false });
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
    const key = post ? JSON.stringify(post) : "";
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
  syncContextAwarenessSetting();
  new MutationObserver(() => {
    clearTimeout(window.__onereplyTimer);
    window.__onereplyTimer = setTimeout(publishPostContext, 250);
  }).observe(document.body, { childList: true, subtree: true });
})();
