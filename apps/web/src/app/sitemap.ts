import type { MetadataRoute } from "next";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const routes = ["", "/contact", "/help", "/about", "/changelog", "/security", "/vs/chatgpt"];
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
  const blogRoute = postRoutes.length ? ["/blog"] : [];
  return [...routes, ...blogRoute, ...postRoutes].map((route) => ({ url: new URL(route || "/", base).toString(), changeFrequency: route === "" ? "weekly" : "monthly", priority: route === "" ? 1 : 0.6 }));
}
