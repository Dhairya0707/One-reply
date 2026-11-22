/**
 * OneReply — High-Fidelity Author Avatar Extraction Engine
 *
 * Extracts the real author profile picture from X (Twitter) article elements.
 * Correctly disambiguates the focal author avatar from:
 * 1. Logged-in user avatars (e.g. inline reply composer footer)
 * 2. Quoted tweet avatars
 * 3. Reply / thread comment avatars
 */

/**
 * Extracts the author's avatar URL from an X/Twitter tweet article DOM element.
 *
 * @param {Element} article - The focal tweet article DOM element
 * @param {string} authorHandle - The author's @handle (without @)
 * @param {string|null} loggedInHandle - The currently logged-in user's handle
 * @returns {string|null} Valid profile image URL or null
 */
export function extractAuthorAvatar(article, authorHandle = "", loggedInHandle = null) {
  if (!article) return null;

  try {
    const quoteContainer = article.querySelector
      ? article.querySelector('[data-testid="quoteTweet"], [data-testid="quotedTweet"]')
      : null;

    // Prioritized candidate list
    const candidates = [
      article.querySelector ? article.querySelector('[data-testid="Tweet-User-Avatar"] img') : null,
      article.querySelector ? article.querySelector('[data-testid="User-Avatar"] img') : null,
      article.querySelector ? article.querySelector('[data-testid="UserAvatar-Container"] img') : null,
      authorHandle && article.querySelector
        ? article.querySelector(`a[href^="/${authorHandle}"][role="link"] img`)
        : null,
      authorHandle && article.querySelector
        ? article.querySelector(`a[href*="/${authorHandle}"] img[src*="profile_images"]`)
        : null,
      ...(article.querySelectorAll ? [...article.querySelectorAll('img[src*="profile_images"]')] : []),
    ].filter(Boolean);

    for (const img of candidates) {
      // 1. Exclude avatars belonging to quoted tweets
      if (quoteContainer && quoteContainer.contains && quoteContainer.contains(img)) {
        continue;
      }

      const src = img.currentSrc || img.getAttribute?.("src") || img.src || "";
      if (!src || !src.includes("profile_images")) {
        continue;
      }

      // 2. Exclude avatars linking to logged-in user if different from author
      const parentLink = img.closest ? img.closest("a") : null;
      if (parentLink && authorHandle && loggedInHandle) {
        const linkHref = (parentLink.getAttribute?.("href") || "").toLowerCase();
        if (
          linkHref.includes(`/${loggedInHandle.toLowerCase()}`) &&
          loggedInHandle.toLowerCase() !== authorHandle.toLowerCase()
        ) {
          continue;
        }
      }

      return src;
    }
  } catch {}

  return null;
}
