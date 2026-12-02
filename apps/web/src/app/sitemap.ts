import type { MetadataRoute } from "next";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const routes = ["", "/privacy", "/terms", "/refund", "/contact", "/help", "/about", "/changelog", "/security", "/vs/chatgpt", "/blog"];
  const contentDir = path.join(process.cwd(), "content/blog");
  const postFiles = await readdir(contentDir).catch(() => [] as string[]);
  const publishedPosts = await Promise.all(
    postFiles
      .filter((file) => file.endsWith(".mdx"))
      .map(async (file) => {
        const source = await readFile(path.join(contentDir, file), "utf8").catch(() => "");
        const frontmatter = matter(source).data as { draft?: boolean };
        return frontmatter.draft === true ? null : `/blog/${file.replace(/\.mdx$/, "")}`;
      })
  );
  const postRoutes = publishedPosts.filter((route): route is string => Boolean(route));
  return [...routes, ...postRoutes].map((route) => ({ url: new URL(route || "/", base).toString(), lastModified: new Date("2026-11-30"), changeFrequency: route === "" ? "weekly" : "monthly", priority: route === "" ? 1 : 0.6 }));
}
