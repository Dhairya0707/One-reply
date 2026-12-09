const PRODUCTION_SITE = "https://onereply.pages.dev";

/** Keep local development URLs local, but never publish localhost in production metadata. */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      const url = new URL(configured);
      const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
      if (["http:", "https:"].includes(url.protocol) && !(process.env.NODE_ENV === "production" && local)) return url.origin;
    } catch { /* Fall back to a known origin. */ }
  }
  return process.env.NODE_ENV === "production" ? PRODUCTION_SITE : "http://localhost:3000";
}
