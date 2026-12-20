import type { Metadata } from "next";
import Link from "next/link";
import { compileMDX } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { ArrowRight, Chrome, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BlogCover } from "@/components/BlogCover";
import { getPost, getPosts, headingId } from "@/lib/blog";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { getSiteUrl } from "@/lib/site-url";
import { BlogAnalytics } from "@/components/BlogAnalytics";
import { LegalToc } from "@/components/LegalToc";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { StyleExplorer } from "@/components/blog/StyleExplorer";
import { InlineComposerShowcase } from "@/components/blog/InlineComposerShowcase";
import { WorkflowCompare } from "@/components/blog/WorkflowCompare";
import { InstallAndShortcutsCard } from "@/components/blog/InstallAndShortcutsCard";
import { WorkflowPipeline } from "@/components/blog/WorkflowPipeline";
import { SidepanelVisualTour } from "@/components/blog/SidepanelVisualTour";
import { VoiceAndMemoryVisual } from "@/components/blog/VoiceAndMemoryVisual";
import { AntiAiLinterVisual } from "@/components/blog/AntiAiLinterVisual";
import {
  Callout,
  FaqGroup,
  FaqItem,
  FaqList,
  FeatureCard,
  FeatureGrid,
  PricingOverview,
  ProductShot,
  UseCaseCard,
  UseCaseGrid,
} from "@/components/blog/GuideBlocks";

function nodeText(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(nodeText).join("");
  }
  if (children && typeof children === "object" && "props" in children) {
    const props = (children as { props?: { children?: React.ReactNode } }).props;
    return nodeText(props?.children);
  }
  return "";
}

export async function generateStaticParams() {
  return (await getPosts()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const title = `${post.title} | OneReply`;
  const image = `/blog/${slug}/opengraph-image`;
  return {
    title,
    description: post.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title,
      description: post.description,
      type: "article",
      url: `/blog/${slug}`,
      publishedTime: post.date,
      ...(post.updatedAt ? { modifiedTime: post.updatedAt } : {}),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: post.description,
      images: [image],
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const posts = await getPosts();
  const linkedSlugs = [...post.content.matchAll(/\]\(\/blog\/([a-z0-9-]+)\)/g)].map((match) => match[1]);
  const related = [...new Set(linkedSlugs)].map((id) => posts.find((p) => p.slug === id)).filter((p): p is NonNullable<typeof p> => !!p && p.slug !== slug).slice(0, 2);
  for (const candidate of posts) {
    if (related.length >= 2) break;
    if (candidate.slug !== slug && !related.some((p) => p.slug === candidate.slug)) related.push(candidate);
  }
  const headings = [...post.content.matchAll(/^## (.+)$/gm)].map((m) => ({
    title: m[1].trim().replace(/^\d+\.\s+/, ""),
    id: headingId(m[1]),
  }));

  const { content } = await compileMDX({
    source: post.content,
    components: {
      h2: ({ children }) => (
        <h2 id={headingId(nodeText(children))}>{children}</h2>
      ),
      h3: ({ children }) => (
        <h3 id={headingId(nodeText(children))}>{children}</h3>
      ),
      ProductShot,
      Callout,
      FeatureGrid,
      FeatureCard,
      StyleExplorer,
      InlineComposerShowcase,
      WorkflowCompare,
      InstallAndShortcutsCard,
      WorkflowPipeline,
      SidepanelVisualTour,
      VoiceAndMemoryVisual,
      AntiAiLinterVisual,
      UseCaseGrid,
      UseCaseCard,
      PricingOverview,
      FaqGroup,
      FaqItem,
      FaqList,
    },
  });

  const base = getSiteUrl();
  const url = new URL(`/blog/${slug}`, base).toString();

  const schemas: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updatedAt || post.date,
      author: { "@type": "Organization", name: post.author },
      publisher: { "@type": "Organization", name: "OneReply", url: base },
      mainEntityOfPage: url,
      image: `${url}/opengraph-image`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: base },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  if (Array.isArray(post.faq) && post.faq.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <ReadingProgress />
      <Navbar />
      <BlogAnalytics slug={slug} />
      <main className="blog-shell article-shell flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schemas).replace(/</g, "\\u003c"),
          }}
        />

        <nav aria-label="Breadcrumb" className="blog-breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog">Blog</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{post.title}</span>
        </nav>

        <header className="article-header">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="brand" size="sm">
                {post.category}
              </Badge>
              <span className="blog-meta">{post.readTime}</span>
            </div>
            <h1>{post.title}</h1>
            <div className="article-byline">
              By {post.author}
              <span>·</span>
              <time dateTime={post.date}>
                {new Date(`${post.date}T00:00:00Z`).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </time>
            </div>
          </div>
          <p>{post.description}</p>
        </header>

        <BlogCover slug={slug} priority />

        <div className="article-layout">
          <article className="blog-prose">
            {content}

            <div className="not-prose mt-12 craft-frame frame-master">
              <div className="craft-inner p-6 sm:p-8 bg-[var(--accent-bg)] space-y-4">
                <Badge variant="brand" size="sm" leftIcon={<Sparkles className="size-3" />}>
                  Try OneReply
                </Badge>
                <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--fg)]">
                  Make your next reply your own.
                </h2>
                <p className="text-[15.5px] leading-relaxed text-[var(--muted-strong)] max-w-[54ch]">
                  OneReply opens beside any X post, shapes a reply from your rough thought
                  and Voice Studio profile, and leaves every posting decision with you.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button asChild variant="default" size="md">
                    <a
                      href={CHROME_WEB_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Chrome className="size-4" aria-hidden="true" />
                      <span>Add to Chrome</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="md">
                    <Link href="/?source=blog#demo" data-blog-product>
                      Try interactive demo
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="md">
                    <Link href="/help">Installation guide</Link>
                  </Button>
                </div>
              </div>
            </div>
          </article>

          <aside className="article-aside">
            <div className="article-toc space-y-6">
              <LegalToc items={headings} />

              <div className="hidden md:block craft-frame frame-card">
                <div className="craft-inner p-4 space-y-3 bg-[var(--surface)]">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--fg)]">
                    <span className="size-2 rounded-full bg-[var(--good)]" />
                    <span>No auto-posting</span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--muted-foreground)]">
                    20 free AI actions per day. Works inside Chrome on x.com and twitter.com.
                  </p>
                  <div className="flex flex-col gap-1.5 pt-0.5">
                    <a
                      href={CHROME_WEB_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <span>Add to Chrome</span>
                      <ArrowRight size={14} />
                    </a>
                    <Link
                      href="/?source=blog#demo"
                      data-blog-product
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted-strong)] hover:text-[var(--fg)]"
                    >
                      <span>Try the interactive demo</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {related.length > 0 ? (
          <section className="related">
            <div className="blog-section-head">
              <h2>Keep reading</h2>
              <Link href="/blog">
                All articles <ArrowRight size={16} />
              </Link>
            </div>
            <div className="blog-grid">
              {related.map((p) => (
                <Link
                  href={`/blog/${p.slug}`}
                  className="craft-frame frame-card blog-card-frame group"
                  key={p.slug}
                >
                  <article className="craft-inner blog-card">
                    <BlogCover slug={p.slug} decorative />
                    <div className="blog-card-body">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral" size="sm">
                          {p.category}
                        </Badge>
                        <span className="blog-meta">{p.readTime}</span>
                      </div>
                      <h3>{p.title}</h3>
                      <span className="blog-read">
                        Read the article
                        <ArrowRight
                          size={16}
                          className="transition-transform duration-150 group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}
