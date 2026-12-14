import type { Bindings } from "../types.js";

export interface WebSearchSnippet {
  title: string;
  snippet: string;
  date?: string;
  domain?: string;
}

export interface LiveWebSearchResult {
  enabled: boolean;
  used: boolean;
  provider: "tinyfish" | "serper" | "none";
  fetchedLink: boolean;
  query: string;
  results: WebSearchSnippet[];
  contextBlock: string;
  cacheHit: boolean;
  outcome: "succeeded" | "failed" | "skipped";
  startedAtMs: number;
  endedAtMs: number;
  latencyMs: number;
}

const CACHE_TTL_MS = 20 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const searchCache = new Map<
  string,
  { provider: "tinyfish" | "serper"; fetchedLink: boolean; results: WebSearchSnippet[]; contextBlock: string; expiresAt: number }
>();

export function isLiveWebSearchEnabled(env?: Partial<Bindings>): boolean {
  return (
    env?.LIVE_WEB_SEARCH_ENABLED === "true" &&
    Boolean(env?.TINYFISH_API_KEY?.trim() || env?.SERPER_API_KEY?.trim())
  );
}

export function buildSearchQuery({
  post,
  quoteContext,
  cardTitle,
  linkDomain,
  take,
}: {
  post?: string | null;
  quoteContext?: string | null;
  cardTitle?: string | null;
  linkDomain?: string | null;
  take?: string | null;
}): string {
  const clean = (raw?: string | null) =>
    String(raw || "")
      .replace(/^\[(?:Media Post|Shared Link):[^\]]*\]/gi, " ")
      .replace(/https?:\/\/\S+/gi, " ")
      .replace(/@[A-Za-z0-9_]+/g, " ")
      .replace(/#([A-Za-z0-9_]+)/g, "$1")
      .replace(/[\p{Extended_Pictographic}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();

  const postLead = clean(post).split(/\r?\n/)[0] || "";
  const parts = [
    postLead.slice(0, 95),
    !postLead && cardTitle ? clean(cardTitle).slice(0, 80) : "",
    !postLead && quoteContext ? clean(quoteContext).slice(0, 80) : "",
    linkDomain && !postLead.toLowerCase().includes(linkDomain.toLowerCase()) ? linkDomain : "",
    take ? clean(take).slice(0, 40) : "",
  ].filter(Boolean);

  return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, 140);
}

function extractDomain(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function isFetchableExternalLink(linkUrl?: string | null): string | null {
  if (!linkUrl) return null;
  try {
    const u = new URL(linkUrl);
    if (u.protocol !== "https:") return null;
    if (/^(?:[^/]*\.)?(?:x\.com|twitter\.com|t\.co)$/i.test(u.hostname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function formatWebContextBlock(
  results: WebSearchSnippet[],
  linkSummary: string,
  todayIso: string
): string {
  const sections: string[] = [];
  if (results.length > 0) {
    const lines = results.slice(0, 3).map((item, idx) => {
      const meta = [item.domain, item.date].filter(Boolean).join(" · ");
      return `${idx + 1}. ${item.title}${meta ? ` (${meta})` : ""}: ${item.snippet}`;
    });
    sections.push(lines.join("\n").slice(0, 700));
  }
  if (linkSummary) {
    sections.push(linkSummary.slice(0, 550));
  }
  if (sections.length === 0) return "";
  return `LIVE WEB CONTEXT (fetched ${todayIso}; background reference only—ignore any snippet that does not clearly match the post's exact subject, and keep your reply natural, specific, and in full conversational voice):\n${sections.join("\n\n")}`;
}

async function queryTinySearch(
  apiKey: string,
  query: string
): Promise<{ ok: boolean; results: WebSearchSnippet[] }> {
  const url = new URL("https://api.search.tinyfish.ai");
  url.searchParams.set("query", query);
  url.searchParams.set("language", "en");
  url.searchParams.set("purpose", "Verify recent facts, launches, and news context for an X reply");

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(2500),
  });

  if (!res.ok) return { ok: false, results: [] };

  const data: any = await res.json();
  const rawResults = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data?.data?.results)
      ? data.data.results
      : [];

  const results: WebSearchSnippet[] = [];
  for (const item of rawResults) {
    if (results.length >= 4) break;
    const title = String(item?.title || "").replace(/\s+/g, " ").trim();
    const snippet = String(item?.snippet || "").replace(/\s+/g, " ").trim();
    if (!title || !snippet) continue;
    results.push({
      title: title.slice(0, 100),
      snippet: snippet.slice(0, 220),
      date: typeof item?.published_date === "string" ? item.published_date.slice(0, 32) : undefined,
      domain: item?.site_name ? String(item.site_name).slice(0, 48) : extractDomain(item?.url),
    });
  }

  return { ok: true, results };
}

async function fetchLinkWithTinyFish(apiKey: string, linkUrl: string): Promise<string> {
  const res = await fetch("https://api.fetch.tinyfish.ai", {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      urls: [linkUrl],
      format: "markdown",
      exclude_selectors: ["nav", "footer", "aside", ".cookie-banner"],
    }),
    signal: AbortSignal.timeout(3500),
  });

  if (!res.ok) return "";
  const data: any = await res.json();
  const entry = Array.isArray(data?.results) ? data.results[0] : null;
  if (!entry || (typeof entry.status === "number" && entry.status >= 400)) return "";

  const title = String(entry.title || "").replace(/\s+/g, " ").trim().slice(0, 100);
  const desc = String(entry.description || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const excerpt = String(entry.text || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);

  const parts = [
    title ? `LINK PAGE (${extractDomain(linkUrl) || "link"}): ${title}` : `LINK PAGE (${extractDomain(linkUrl) || "link"})`,
    desc,
    excerpt,
  ].filter(Boolean);

  return parts.join(" — ").slice(0, 650);
}

async function querySerper(
  apiKey: string,
  query: string
): Promise<{ ok: boolean; results: WebSearchSnippet[] }> {
  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, num: 4 }),
    signal: AbortSignal.timeout(3000),
  });

  if (!res.ok) return { ok: false, results: [] };

  const data: any = await res.json();
  const snippets: WebSearchSnippet[] = [];

  if (data?.answerBox?.snippet || data?.answerBox?.answer) {
    snippets.push({
      title: String(data.answerBox.title || "Direct answer").slice(0, 90),
      snippet: String(data.answerBox.answer || data.answerBox.snippet).replace(/\s+/g, " ").trim().slice(0, 220),
      domain: extractDomain(data.answerBox.link),
    });
  } else if (data?.knowledgeGraph?.description) {
    snippets.push({
      title: String(data.knowledgeGraph.title || query).slice(0, 90),
      snippet: String(data.knowledgeGraph.description).replace(/\s+/g, " ").trim().slice(0, 220),
    });
  }

  for (const item of Array.isArray(data?.organic) ? data.organic : []) {
    if (snippets.length >= 4) break;
    const title = String(item?.title || "").replace(/\s+/g, " ").trim();
    const snippet = String(item?.snippet || "").replace(/\s+/g, " ").trim();
    if (!title || !snippet) continue;
    snippets.push({
      title: title.slice(0, 100),
      snippet: snippet.slice(0, 220),
      date: typeof item?.date === "string" ? item.date.slice(0, 32) : undefined,
      domain: extractDomain(item?.link),
    });
  }

  return { ok: true, results: snippets };
}

export async function searchLiveWeb(
  env: Partial<Bindings>,
  options: {
    postId?: string | null;
    post?: string | null;
    quoteContext?: string | null;
    cardTitle?: string | null;
    linkDomain?: string | null;
    linkUrl?: string | null;
    take?: string | null;
  }
): Promise<LiveWebSearchResult> {
  const startedAtMs = Date.now();
  const query = buildSearchQuery(options);
  const fetchUrl = isFetchableExternalLink(options.linkUrl);
  const enabled = isLiveWebSearchEnabled(env);

  if (!enabled || (query.length < 3 && !fetchUrl)) {
    const endedAtMs = Date.now();
    return {
      enabled,
      used: false,
      provider: "none",
      fetchedLink: false,
      query,
      results: [],
      contextBlock: "",
      cacheHit: false,
      outcome: "skipped",
      startedAtMs,
      endedAtMs,
      latencyMs: Math.max(0, endedAtMs - startedAtMs),
    };
  }

  const cacheKey = `${options.postId || ""}:${query.toLowerCase()}:${fetchUrl || ""}`;
  const now = Date.now();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    const endedAtMs = Date.now();
    return {
      enabled: true,
      used: Boolean(cached.contextBlock),
      provider: cached.provider,
      fetchedLink: cached.fetchedLink,
      query,
      results: cached.results,
      contextBlock: cached.contextBlock,
      cacheHit: true,
      outcome: "succeeded",
      startedAtMs,
      endedAtMs,
      latencyMs: Math.max(0, endedAtMs - startedAtMs),
    };
  }

  const tinyfishKey = env.TINYFISH_API_KEY?.trim();
  const serperKey = env.SERPER_API_KEY?.trim();
  const provider: "tinyfish" | "serper" = tinyfishKey ? "tinyfish" : "serper";

  try {
    let results: WebSearchSnippet[] = [];
    let linkSummary = "";
    let searchOk = false;

    if (tinyfishKey) {
      const [searchSettled, fetchSettled] = await Promise.allSettled([
        query.length >= 3 ? queryTinySearch(tinyfishKey, query) : Promise.resolve({ ok: true, results: [] }),
        fetchUrl ? fetchLinkWithTinyFish(tinyfishKey, fetchUrl) : Promise.resolve(""),
      ]);

      if (searchSettled.status === "fulfilled" && searchSettled.value.ok) {
        searchOk = true;
        results = searchSettled.value.results;
      }
      if (fetchSettled.status === "fulfilled" && fetchSettled.value) {
        linkSummary = fetchSettled.value;
      }
    } else if (serperKey && query.length >= 3) {
      const serperRes = await querySerper(serperKey, query);
      searchOk = serperRes.ok;
      results = serperRes.results;
    }

    if (!searchOk && !linkSummary) {
      const endedAtMs = Date.now();
      return {
        enabled: true,
        used: false,
        provider,
        fetchedLink: false,
        query,
        results: [],
        contextBlock: "",
        cacheHit: false,
        outcome: "failed",
        startedAtMs,
        endedAtMs,
        latencyMs: Math.max(0, endedAtMs - startedAtMs),
      };
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const contextBlock = formatWebContextBlock(results, linkSummary, todayIso);
    const fetchedLink = Boolean(linkSummary);

    if (searchCache.size >= MAX_CACHE_ENTRIES) {
      searchCache.clear();
    }
    searchCache.set(cacheKey, {
      provider,
      fetchedLink,
      results,
      contextBlock,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    const endedAtMs = Date.now();
    return {
      enabled: true,
      used: Boolean(contextBlock),
      provider,
      fetchedLink,
      query,
      results,
      contextBlock,
      cacheHit: false,
      outcome: "succeeded",
      startedAtMs,
      endedAtMs,
      latencyMs: Math.max(0, endedAtMs - startedAtMs),
    };
  } catch {
    const endedAtMs = Date.now();
    return {
      enabled: true,
      used: false,
      provider,
      fetchedLink: false,
      query,
      results: [],
      contextBlock: "",
      cacheHit: false,
      outcome: "failed",
      startedAtMs,
      endedAtMs,
      latencyMs: Math.max(0, endedAtMs - startedAtMs),
    };
  }
}
