import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LegalToc } from "@/components/LegalToc";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export function LegalLayout({
  title,
  description,
  sections,
}: {
  title: string;
  description: string;
  sections: LegalSection[];
}) {
  const tocItems = sections.map((s) => ({ id: s.id, title: s.title }));

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 pt-32 pb-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16 items-start">
          <div className="min-w-0 max-w-[720px]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <Link href="/" className="hover:text-[var(--fg)] transition-colors">
                Home
              </Link>
              <span aria-hidden="true">›</span>
              <span className="text-[var(--fg)] font-medium">{title}</span>
            </nav>

            <h1 className="mt-5 text-title text-[clamp(2.1rem,4.2vw,3rem)] tracking-[-0.03em] text-[var(--fg)]">
              {title}
              <span className="text-[var(--accent)]">.</span>
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-[var(--muted-strong)]">
              {description}
            </p>
            <p className="mt-3 text-[13.5px] text-[var(--muted-foreground)]">
              Last updated December 4, 2026
            </p>

            <div className="mt-8 lg:hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <LegalToc items={tocItems} />
            </div>

            <div className="mt-12 space-y-10 text-[15px] leading-relaxed text-[var(--muted-strong)]">
              {sections.map((s, i) => (
                <section id={s.id} key={s.id} className="scroll-mt-28 space-y-3">
                  <h2 className="text-heading text-[20px] text-[var(--fg)]">
                    {i + 1}. {s.title}
                  </h2>
                  {s.body}
                </section>
              ))}
            </div>
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-28">
            <LegalToc items={tocItems} />
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
