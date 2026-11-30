import type { MetadataRoute } from "next";
import { readdir } from "node:fs/promises";
import path from "node:path";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const routes = ["", "/privacy", "/terms", "/refund", "/contact", "/help", "/about", "/changelog", "/security", "/vs/chatgpt", "/blog"];
  const postFiles = await readdir(path.join(process.cwd(), "content/blog")).catch(() => [] as string[]);
  const postRoutes = postFiles.filter((file) => file.endsWith(".mdx")).map((file) => `/blog/${file.replace(/\.mdx$/, "")}`);
  return [...routes, ...postRoutes].map((route) => ({ url: new URL(route || "/", base).toString(), lastModified: new Date("2026-11-30"), changeFrequency: route === "" ? "weekly" : "monthly", priority: route === "" ? 1 : 0.6 }));
}
