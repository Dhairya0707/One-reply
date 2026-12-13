/**
 * Resolves a direct MP4 video URL and duration for an X (Twitter) video post
 * via X's public syndication tweet-result endpoint when the client only had a blob: URL.
 */

const videoCache = new Map<string, { videoUrl: string | null; durationSec: number | null; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

export function extractXStatusId(postId?: string | null, postUrl?: string | null): string | null {
  if (postId && /^\d{5,25}$/.test(postId.trim())) {
    return postId.trim();
  }
  const match = postUrl?.match(/\/status\/(\d{5,25})(?:[/?#]|$)/);
  return match?.[1] || null;
}

export function pickBestMp4Variant(variants: Array<{ content_type?: string; type?: string; bitrate?: number; url?: string; src?: string }>): string | null {
  const mp4s = (variants || [])
    .map((v) => ({
      mime: v.content_type || v.type || "",
      bitrate: typeof v.bitrate === "number" ? v.bitrate : 0,
      url: v.url || v.src || "",
    }))
    .filter((v) => v.mime === "video/mp4" && /^https:\/\/[^/]*twimg\.com\//i.test(v.url));

  if (mp4s.length === 0) return null;

  // Prefer crisp 480p-720p variants (<= 2.5 Mbps) so NVIDIA NIM downloads & decodes fast.
  const midTier = mp4s
    .filter((v) => v.bitrate > 0 && v.bitrate <= 2_500_000)
    .sort((a, b) => b.bitrate - a.bitrate);
  if (midTier.length > 0) return midTier[0].url;

  // Otherwise pick the smallest positive bitrate variant to avoid 1080p raw files timing out.
  const positive = mp4s.filter((v) => v.bitrate > 0).sort((a, b) => a.bitrate - b.bitrate);
  if (positive.length > 0) return positive[0].url;

  return mp4s[0].url;
}

export async function resolveXVideoAsset(options: {
  postId?: string | null;
  postUrl?: string | null;
  existingVideoUrl?: string | null;
}): Promise<{ videoUrl: string | null; durationSec: number | null }> {
  if (options.existingVideoUrl && /^https:\/\/[^/]*twimg\.com\//i.test(options.existingVideoUrl)) {
    return { videoUrl: options.existingVideoUrl, durationSec: null };
  }

  const statusId = extractXStatusId(options.postId, options.postUrl);
  if (!statusId) return { videoUrl: null, durationSec: null };

  const now = Date.now();
  const cached = videoCache.get(statusId);
  if (cached && cached.expiresAt > now) {
    return { videoUrl: cached.videoUrl, durationSec: cached.durationSec };
  }

  try {
    const token = ((Number(statusId) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
    const endpoint = `https://cdn.syndication.twimg.com/tweet-result?id=${statusId}&lang=en&token=${token}`;
    const res = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      return { videoUrl: null, durationSec: null };
    }
    const data: any = await res.json();
    const variants =
      data?.video?.variants ||
      data?.mediaDetails?.find?.((m: any) => Array.isArray(m?.video_info?.variants))?.video_info?.variants ||
      [];
    const videoUrl = pickBestMp4Variant(variants);
    const durationMs =
      data?.video?.durationMs ||
      data?.mediaDetails?.find?.((m: any) => typeof m?.video_info?.duration_millis === "number")?.video_info?.duration_millis ||
      null;
    const durationSec = typeof durationMs === "number" && durationMs > 0
      ? Number((durationMs / 1000).toFixed(1))
      : null;

    if (videoCache.size > 200) videoCache.clear();
    videoCache.set(statusId, { videoUrl, durationSec, expiresAt: now + CACHE_TTL_MS });
    return { videoUrl, durationSec };
  } catch {
    return { videoUrl: null, durationSec: null };
  }
}
