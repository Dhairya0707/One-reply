import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const privateRoutes = ["/dashboard", "/admin", "/sign-in", "/sign-up", "/onboarding", "/401", "/403", "/expired-link", "/maintenance"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privateRoutes },
      { userAgent: ["GPTBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended"], allow: ["/", "/about", "/help", "/vs/chatgpt", "/blog"], disallow: privateRoutes },
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
