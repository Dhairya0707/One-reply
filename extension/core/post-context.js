const quoteSelector = '[data-testid="quoteTweet"], [data-testid="quotedTweet"]';
const authorSelector = '[data-testid="User-Name"]';
const metadataSelector = [
  authorSelector,
  '[data-testid="socialContext"]',
  '[data-testid="tweetPhoto"]',
  '[data-testid^="card."]',
  '[role="group"]',
  '[role="button"]',
  'button',
  'time',
].join(", ");

export function getQuoteContainer(article) {
  const author = article.querySelector(authorSelector);
  return [...article.querySelectorAll(`${quoteSelector}, [role="link"]`)].find(
    (node) => node.closest("article") === article &&
      (node.matches(quoteSelector) || (node.querySelector(authorSelector) && !node.contains(author))),
  );
}

export function getPostTextNodes(article, quote = getQuoteContainer(article), authorName = "") {
  const isQuote = (node) => Boolean(quote?.contains(node));
  const belongsToPost = (node) => node.closest("article") === article || isQuote(node);
  const textNodes = [...article.querySelectorAll('[data-testid="tweetText"]')]
    .filter(belongsToPost);
  const main = textNodes.filter((node) => !isQuote(node));
  const quoted = textNodes.filter(isQuote);

  if (!main.length || (quote && !quoted.length)) {
    const fallbackExclusions = `${metadataSelector}, a[href*="/status/"], a[href*="/analytics"]`;
    const fallback = [...article.querySelectorAll('[lang], [dir="auto"]')].filter((node) => {
      if (!belongsToPost(node) || node.closest(fallbackExclusions) || node.querySelector(metadataSelector)) {
        return false;
      }
      const text = (node.innerText || node.textContent || "").trim();
      // Some X layouts expose the display name as a profile link outside User-Name.
      return Boolean(text) && (isQuote(node) || !node.closest('a[href]') || text !== authorName);
    });
    const outermost = fallback.filter((node) => !fallback.some(
      (other) => other !== node && isQuote(other) === isQuote(node) && other.contains(node),
    ));
    if (!main.length) main.push(...outermost.filter((node) => !isQuote(node)));
    if (quote && !quoted.length) quoted.push(...outermost.filter(isQuote));
  }
  return { main, quoted };
}

export function getStatusId(path) {
  return path?.match(/\/status\/(\d+)(?:[/?#]|$)/)?.[1] || null;
}

export function getReplyTargetId(pathname, search = "") {
  const statusId = getStatusId(pathname);
  if (statusId) return statusId;
  if (pathname !== "/compose/post") return null;
  const replyId = new URLSearchParams(search).get("in_reply_to");
  return /^\d+$/.test(replyId || "") ? replyId : null;
}

export function getPostStatusLink(article, preferredId = null) {
  const quote = getQuoteContainer(article);
  const links = [...article.querySelectorAll('a[href*="/status/"]')].filter(
    (link) => link.closest("article") === article &&
      !quote?.contains(link) &&
      getStatusId(link.pathname),
  );
  const timestamp = links.find((link) => link.querySelector("time"));
  if (timestamp) return timestamp;
  return links.find((link) => getStatusId(link.pathname) === preferredId) || links[0];
}

export function findFocalPost(articles, statusId) {
  const focal = articles.find((article) =>
    getStatusId(getPostStatusLink(article, statusId)?.pathname) === statusId,
  );
  const first = articles[0];
  return focal || (first && !getPostStatusLink(first) ? first : null);
}

export function collectParentContext(articles, focalArticle, readText, isPromoted = () => false) {
  const index = articles.indexOf(focalArticle);
  if (index <= 0) return { text: null, imageUrl: null, count: 0 };

  const posts = [];
  let imageUrl = null;
  for (const article of articles.slice(Math.max(0, index - 8), index)) {
    if (isPromoted(article)) continue;
    const author = article.querySelector(authorSelector)?.innerText || "";
    const handle = author.match(/@[A-Za-z0-9_]{1,15}/)?.[0];
    const body = getPostTextNodes(article).main.map(readText).filter(Boolean).join("\n\n");
    const img = article.querySelector('[data-testid="tweetPhoto"] img[src*="pbs.twimg.com/media/"]');
    const src = img?.currentSrc || img?.src;
    const alt = img?.getAttribute("alt")?.trim();
    const media = src ? ` [Attached image${alt && alt !== "Image" ? `: ${alt.slice(0, 250)}` : ""}]` : "";
    if (!body && !media) continue;

    if (src) imageUrl = src;
    const truncated = article.querySelector('[data-testid="tweet-text-show-more-link"]');
    posts.push(`${handle || "Earlier participant"}: ${body.slice(0, 1500)}${truncated ? " [Post text collapsed on X]" : ""}${media}`);
  }
  const text = posts.length ? `Earlier posts in order (oldest first):\n${posts.join("\n\n")}` : null;
  return { text, imageUrl, count: posts.length };
}

export function findFocalVideoElement(article) {
  if (!article) return null;
  const quote = getQuoteContainer(article);
  const videos = [...article.querySelectorAll("video")];
  return videos.find((v) => !quote || !quote.contains(v)) || videos[0] || null;
}

export function extractVideoTranscript(video, article) {
  const lines = [];
  const seen = new Set();
  const pushLine = (raw) => {
    const clean = String(raw || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length < 2) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    lines.push(clean);
  };
  try {
    if (video?.textTracks) {
      for (const track of [...video.textTracks]) {
        const cues = track.activeCues?.length ? track.activeCues : track.cues;
        if (!cues) continue;
        for (const cue of [...cues]) {
          if (cue?.text) pushLine(cue.text);
        }
      }
    }
  } catch {}
  try {
    if (article) {
      for (const node of article.querySelectorAll('[data-testid="videoPlayer"] [aria-live], [data-testid="videoComponent"] [aria-live], [data-testid="captions"]')) {
        if (node.innerText) pushLine(node.innerText);
      }
    }
  } catch {}
  return lines.length ? lines.join(" ").slice(0, 800) : null;
}

export function replyContextPayload(post) {
  const candidates = [
    ...(Array.isArray(post.images) ? post.images : []),
    post.videoPoster,
    post.hasImage ? null : post.parentImageUrl,
  ].filter(Boolean);
  const uniqueImages = [];
  for (const url of candidates) {
    if (!uniqueImages.includes(url)) {
      uniqueImages.push(url);
      if (uniqueImages.length >= 3) break;
    }
  }
  const primaryImage = uniqueImages[0] || null;

  return {
    postId: post.id || null,
    postUrl: post.url || null,
    postTimestamp: post.postTimestamp || null,
    post: post.text,
    postAuthor: post.authorName || post.authorHandle,
    authorHandle: post.authorHandle,
    cardContext: post.cardContext || null,
    quoteContext: post.quoteContext || null,
    parentContext: post.parentContext || null,
    linkUrl: post.linkUrl || null,
    linkDomain: post.linkDomain || null,
    cardTitle: post.cardTitle || null,
    hasLink: Boolean(post.hasLink),
    hasImage: Boolean(post.hasImage),
    hasVideo: Boolean(post.hasVideo),
    isGif: Boolean(post.isGif),
    imageAlt: post.imageAlt || null,
    imageUrl: primaryImage,
    imageUrls: uniqueImages,
    videoUrl: post.videoUrl || null,
    videoTranscript: post.videoTranscript || null,
    videoDurationSec: typeof post.videoDurationSec === "number" ? post.videoDurationSec : null,
    threadComments: post.threadComments || [],
  };
}

export function recoverFocalCaption(text, { authorName, authorHandle, postId, metadataUrl, title }) {
  const normalized = (value) => (value || "").normalize("NFKC").trim().toLowerCase().replace(/^@/, "");
  const captured = normalized(text);
  if (captured && captured !== normalized(authorName) && captured !== normalized(authorHandle)) return text;

  // X updates titles during SPA navigation. Only use metadata that identifies the same post.
  if (!postId || getStatusId(metadataUrl) !== postId) return "";
  const match = title?.match(/^(.+?) on (?:X|Twitter):\s*["“]([\s\S]+?)["”](?:\s*\/\s*(?:X|Twitter))?$/i);
  if (!match || ![normalized(authorName), normalized(authorHandle)].includes(normalized(match[1]))) return "";
  const caption = match[2].trim();
  return [normalized(authorName), normalized(authorHandle)].includes(normalized(caption)) ? "" : caption;
}
