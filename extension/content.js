(() => {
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

  const getPost = () => {
    const statusMatch = location.pathname.match(/\/status\/(\d+)/);
    let article = null;
    if (statusMatch) {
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
    const link = article.querySelector('a[href*="/status/"]');
    const href = link ? link.getAttribute("href") : "";
    const idMatch =
      (href && href.match(/\/status\/(\d+)/)) ||
      location.pathname.match(/\/status\/(\d+)/);
    const id = idMatch ? idMatch[1] : null;
    const canonicalUrl = link
      ? new URL(href, location.origin).href
      : location.href;

    // 2. Author display name & @handle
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
    }

    // 3. Main post text & quoted tweet separation
    const allTextNodes = [
      ...article.querySelectorAll('[data-testid="tweetText"]'),
    ];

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
    } else {
      text = article.innerText.trim().slice(0, 1400);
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

    // 4. Link preview card metadata
    const cardElem = article.querySelector(
      '[data-testid="card.wrapper"], [data-testid="tweetCard"], [data-testid="card.layoutLarge.detail"], [data-testid="card.layoutSmall.detail"]',
    );
    let cardContext = null;
    if (cardElem) {
      const rawCard = (cardElem.innerText || "").trim();
      if (rawCard) {
        cardContext = rawCard.replace(/\r?\n+/g, " · ");
      }
    }

    // 5. Media flags & image alt text
    const hasImage = Boolean(
      article.querySelector('[data-testid="tweetPhoto"]') ||
      article.querySelector('img[src*="pbs.twimg.com/media/"]'),
    );
    const hasVideo = Boolean(
      article.querySelector(
        '[data-testid="videoPlayer"], [data-testid="videoComponent"]',
      ),
    );
    const imageAlts = [
      ...article.querySelectorAll('[data-testid="tweetPhoto"] img, img[alt]'),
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

    const images = [...article.querySelectorAll("img")]
      .map((img) => img.currentSrc || img.src)
      .filter(
        (src) =>
          src &&
          (src.includes("pbs.twimg.com/media/") ||
            (!src.includes("profile_images") &&
              !src.includes("emoji") &&
              !src.includes("svg"))),
      )
      .slice(0, 4);

    // Fallback if text is empty but card or media is attached
    if (!text) {
      if (cardContext) {
        text = `[Shared Link: ${cardContext}]`;
      } else if (hasImage || hasVideo) {
        text = `[Media Post: ${imageAlt || (hasVideo ? "Video" : "Image")}]`;
      }
    }

    if (!text && !cardContext && !hasImage && !hasVideo) return null;

    return {
      id: id || canonicalUrl,
      text,
      authorName: authorName || "Author",
      authorHandle: authorHandle || "",
      url: canonicalUrl,
      cardContext: cardContext || null,
      quoteContext: quoteContext || null,
      hasImage,
      hasVideo,
      imageAlt: imageAlt || null,
      images,
    };
  };

  // -------------------------------------------------------------
  // On-Page Visual Highlight Box for Captured Tweets
  // -------------------------------------------------------------
  const highlightCapturedTweet = (article, captureIndex) => {
    if (!article || article.dataset.onereplyCaptured === "true") return;
    article.dataset.onereplyCaptured = "true";

    // Apply clean temporary highlight box
    article.style.position = "relative";
    article.style.outline = "2px solid #4BA8F7";
    article.style.outlineOffset = "-2px";
    article.style.borderRadius = "12px";
    article.style.backgroundColor = "rgba(75, 168, 247, 0.06)";
    article.style.transition = "outline 0.2s ease, background-color 0.2s ease";

    // Corner pill: ✓ Captured #N
    const badge = document.createElement("div");
    badge.className = "onereply-captured-badge";
    badge.textContent = `✓ Captured #${captureIndex}`;
    badge.style.cssText = `
      position: absolute;
      top: 8px;
      right: 12px;
      z-index: 10;
      background: #121316;
      color: #ffffff;
      font: 600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 3px 8px;
      border-radius: 9999px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      pointer-events: none;
      user-select: none;
    `;
    article.appendChild(badge);
  };

  const clearCapturedHighlights = () => {
    document
      .querySelectorAll(".onereply-captured-badge")
      .forEach((b) => b.remove());
    document.querySelectorAll("[data-onereply-captured]").forEach((article) => {
      article.removeAttribute("data-onereply-captured");
      article.style.outline = "";
      article.style.outlineOffset = "";
      article.style.borderRadius = "";
      article.style.backgroundColor = "";
      article.style.transition = "";
      if (article.style.position === "relative") {
        article.style.position = "";
      }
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

  // Message listener
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "GET_POST") {
      sendResponse({ post: getPost() });
      return false;
    }

    if (message?.type === "INSERT_REPLY_TEXT") {
      const textToInsert = message.text || "";
      const targetPostId = message.postId || null;

      (async () => {
        // 1. Look for an already-open X reply composer
        let composer = document.querySelector(
          'div[data-testid="tweetTextarea_0"], div[role="textbox"][contenteditable="true"]',
        );

        // 2. If no composer is mounted, locate the focal tweet and click its native reply button
        if (!composer) {
          let targetArticle = null;
          if (targetPostId) {
            targetArticle = [...document.querySelectorAll("article")].find((a) =>
              a.querySelector(`a[href*="/status/${targetPostId}"]`),
            );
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
            const replyBtn = targetArticle.querySelector('[data-testid="reply"]');
            if (replyBtn) {
              replyBtn.click();
              // Wait ~350ms for X's modal or inline composer to mount
              await new Promise((r) => setTimeout(r, 350));
              composer = document.querySelector(
                'div[data-testid="tweetTextarea_0"], div[role="textbox"][contenteditable="true"]',
              );
            }
          }
        }

        // 3. If composer found, focus and insert
        if (composer) {
          try {
            composer.focus();

            // Select all existing text if any to replace
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(composer);
            selection.removeAllRanges();
            selection.addRange(range);

            const inserted = document.execCommand("insertText", false, textToInsert);
            if (!inserted) {
              composer.textContent = textToInsert;
            }
            composer.dispatchEvent(
              new InputEvent("input", {
                bubbles: true,
                cancelable: true,
                inputType: "insertText",
                data: textToInsert,
              }),
            );

            composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
            sendResponse({ success: true, inserted: true });
            return;
          } catch (err) {
            // Fall through to clipboard fallback
          }
        }

        // 4. Fallback if composer still cannot be found: copy to clipboard
        try {
          await navigator.clipboard.writeText(textToInsert);
          sendResponse({ success: true, fallbackCopied: true });
        } catch (clipErr) {
          sendResponse({ success: false, reason: "no_composer" });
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

    if (message?.type === "START_SCAN") {
      const kind = message.kind === "replies" ? "replies" : "posts";
      const limit = Number(message.limit) || (kind === "replies" ? 50 : 40);
      startScan(kind, limit, sendResponse);
      return true; // Keep channel open for async response
    }
  });

  // Automatically broadcast current post context on page changes
  let lastPostKey = "";
  const publishPostContext = () => {
    const post = getPost();
    const key = post ? `${post.id || post.url}\n${post.text}` : "";
    if (key === lastPostKey) return;
    lastPostKey = key;
    try {
      chrome.runtime.sendMessage(
        { type: "POST_CONTEXT", post },
        () => void chrome.runtime.lastError,
      );
    } catch {}
  };

  publishPostContext();
  new MutationObserver(() => {
    clearTimeout(window.__onereplyTimer);
    window.__onereplyTimer = setTimeout(publishPostContext, 250);
  }).observe(document.body, { childList: true, subtree: true });
})();
