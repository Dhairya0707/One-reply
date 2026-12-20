import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Chrome, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BlogCover } from "@/components/BlogCover";
import { Badge } from "@/components/wensity/badge";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { getPosts } from "@/lib/blog";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/blog",
  "The OneReply blog | Better conversations on X",
  "Product guides and practical playbooks for writing thoughtful replies, finding your voice, and joining conversations on X.",
);

export default async function BlogIndex() {
  const posts = await getPosts();
  const [featured, ...rest] = posts;

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="blog-shell flex-1">
        <header className="blog-hero">
          <div className="blog-pill">
            <span aria-hidden="true" />
            <span>The OneReply blog</span>
          </div>
          <h1>
            Good conversations
            <br />
            start with a reply.
          </h1>
          <p>
            Official product guides and practical playbooks for showing up on X,
            keeping your own voice, and adding something worth reading.
          </p>
        </header>

        {featured ? (
          <>
            <div className="blog-section-head">
              <h2>Start here</h2>
              <span>Complete guide &amp; flagship resource</span>
            </div>

            <Link
              className="craft-frame frame-master blog-feature-frame group"
              href={`/blog/${featured.slug}`}
            >
              <div className="craft-inner blog-feature">
                <BlogCover slug={featured.slug} decorative priority />
                <div className="blog-feature-copy">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand" size="sm" leftIcon={<BookOpen className="size-3" />}>
                      {featured.category}
                    </Badge>
                    <span className="blog-meta">{featured.readTime}</span>
                  </div>
                  <h3>{featured.title}</h3>
                  <p>{featured.description}</p>
                  <span className="blog-read">
                    Read the complete guide
                    <ArrowUpRight
                      size={17}
                      className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>
              </div>
            </Link>

            {rest.length > 0 ? (
              <>
                <div className="blog-section-head blog-latest">
                  <h2>More to explore</h2>
                  <span>Playbooks for your next conversation</span>
                </div>
                <div className="blog-grid">
                  {rest.map((post) => (
                    <Link
                      href={`/blog/${post.slug}`}
                      className="craft-frame frame-card blog-card-frame group"
                      key={post.slug}
                    >
                      <article className="craft-inner blog-card">
                        <BlogCover slug={post.slug} decorative />
                        <div className="blog-card-body">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="neutral" size="sm">
                              {post.category}
                            </Badge>
                            <span className="blog-meta">{post.readTime}</span>
                          </div>
                          <h3>{post.title}</h3>
                          <p>{post.description}</p>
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
              </>
            ) : null}

            <section className="mt-20 craft-frame frame-card">
              <div className="craft-inner p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[var(--surface)]">
                <div className="max-w-xl space-y-2">
                  <Badge variant="brand" size="sm" leftIcon={<Sparkles className="size-3" />}>
                    Chrome side panel for X
                  </Badge>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--fg)]">
                    Draft beside the thread, in your own words.
                  </h2>
                  <p className="text-[15px] text-[var(--muted-strong)] leading-relaxed">
                    20 free AI actions every day, Voice Studio personalization, and zero auto-posting.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    className="blog-action blog-action-primary"
                    href={CHROME_WEB_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Chrome className="size-4" aria-hidden="true" />
                    <span>Add to Chrome</span>
                  </a>
                  <Link className="blog-action blog-action-secondary" href="/?source=blog#demo">Explore interactive demo</Link>
                </div>
              </div>
            </section>
          </>
        ) : (
          <p className="text-center text-[var(--muted-foreground)]">
            New articles will appear here after review.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
