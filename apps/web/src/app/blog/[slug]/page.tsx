import type { Metadata } from "next";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { compileMDX } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { InfoPage } from "@/components/InfoPage";

const contentDir = path.join(process.cwd(), "content/blog");
async function loadArticle(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const file = await fs.readFile(path.join(contentDir, `${slug}.mdx`), "utf8");
    const parsed = matter(file);
    const compiled = await compileMDX({ source: parsed.content });
    return { frontmatter: parsed.data as { title?: string; description?: string; author?: string; date?: string; draft?: boolean }, content: compiled.content };
  } catch { return null; }
}
export async function generateStaticParams() {
  const files = await fs.readdir(contentDir).catch(() => [] as string[]);
  const published = await Promise.all(files.filter((file) => file.endsWith(".mdx")).map(async (file) => {
    const source = await fs.readFile(path.join(contentDir, file), "utf8").catch(() => "");
    return matter(source).data.draft === true ? null : { slug: file.replace(/\.mdx$/, "") };
  }));
  return published.filter((item): item is { slug: string } => item !== null);
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const post = await loadArticle(slug); if (!post) return {};
  const title = `${post.frontmatter.title || "Article"} | OneReply`;
  const image = `/blog/${slug}/opengraph-image`;
  return { title, description: post.frontmatter.description, alternates: { canonical: `/blog/${slug}` }, robots: post.frontmatter.draft ? { index: false, follow: false } : undefined, openGraph: { title, description: post.frontmatter.description, type: "article", url: `/blog/${slug}`, images: [image] }, twitter: { card: "summary_large_image", title, description: post.frontmatter.description, images: [image] } };
}
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const post = await loadArticle(slug); if (!post || post.frontmatter.draft) notFound();
  const date = post.frontmatter.date || "";
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const author = post.frontmatter.author;
  const articleSchema = { "@context": "https://schema.org", "@type": "Article", headline: post.frontmatter.title, description: post.frontmatter.description, datePublished: date, ...(author ? { author: { "@type": "Person", name: author } } : {}), publisher: { "@type": "Organization", name: "OneReply", url: base }, mainEntityOfPage: `${base}/blog/${slug}`, image: `${base}/blog/${slug}/opengraph-image` };
  return <InfoPage eyebrow="Writing notes" title={post.frontmatter.title || "Article"} intro={post.frontmatter.description}><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, "\\u003c") }} /><div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--muted-foreground)]">{author && <span>By {author}</span>}{date && <time dateTime={date}>{date}</time>}</div><article className="prose prose-invert max-w-none text-[var(--muted-strong)]">{post.content}</article></InfoPage>;
}
