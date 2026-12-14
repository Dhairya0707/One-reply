import { getPostStatusLink, getPostTextNodes, getQuoteContainer, getStatusId } from "./post-context.js";

export function readVoiceSample(article, handle, readText) {
  if (article.parentElement?.closest("article") || article.closest('[data-testid="placementTracking"]')) return null;
  const social = article.querySelector('[data-testid="socialContext"]');
  if (/\b(reposted|retweeted)\b/i.test(social?.textContent || "")) return null;

  const quote = getQuoteContainer(article);
  const header = article.querySelector('[data-testid="User-Name"]');
  const owner = handle.replace(/^@/, "").toLowerCase();
  const link = getPostStatusLink(article);
  const path = link?.pathname || "";
  const slug = path.match(/^\/([\w]+)\/status\/\d+/)?.[1]?.toLowerCase();
  // X also renders /i/status/<id> and /i/web/status/<id>.
  const permalinkAuthor = slug === "i" ? null : slug;
  if (permalinkAuthor && permalinkAuthor !== owner) return null;

  let author;
  if (header && !quote?.contains(header)) {
    const profile = [...header.querySelectorAll("a[href]")].find(a => /^\/[\w]{1,15}\/?$/.test(a.pathname));
    const handles = (header.innerText || header.textContent || "").match(/@[\w]{1,15}\b/g);
    author = (profile?.pathname.split("/")[1] || handles?.at(-1)?.slice(1))?.toLowerCase();
  }
  if ((author || permalinkAuthor) !== owner) return null;

  const text = getPostTextNodes(article, quote).main
    .map(readText).filter(Boolean).join("\n\n").trim();
  if (!text) return null;
  const id = getStatusId(path);
  if (id) return { id, text, url: `https://x.com/${owner}/status/${id}` };

  // A virtualized row can have a timestamp before its permalink mounts.
  const time = header?.querySelector("time")?.getAttribute("datetime");
  if (!author) return null;
  if (time) return { id: `time:${owner}:${time}`, text, url: "" };
  // Some compact rows expose only the author's profile and caption.
  let fingerprint = 2166136261;
  for (let i = 0; i < text.length; i++) {
    fingerprint = Math.imul(fingerprint ^ text.charCodeAt(i), 16777619);
  }
  return { id: `caption:${owner}:${fingerprint >>> 0}`, text, url: "" };
}
