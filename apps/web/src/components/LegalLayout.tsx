import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export function LegalLayout({ title, description, sections }: { title: string; description: string; sections: LegalSection[] }) {
  return <div className="relative z-10 min-h-screen flex flex-col">
    <Navbar />
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 pt-32 pb-20">
      <div className="mx-auto max-w-[760px]">
        <Link href="/" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--fg)]">← OneReply home</Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[.16em] text-[var(--accent)]">Draft · needs legal review</p>
        <h1 className="mt-3 text-title text-[clamp(1.85rem,3.6vw,2.6rem)] text-[var(--fg)]">{title}</h1>
        <p className="mt-3 text-[15px] text-[var(--muted-foreground)]">Draft updated: December 4, 2026</p>
        <p className="mt-5 text-[15px] leading-relaxed text-[var(--muted-strong)]">{description}</p>
        <nav aria-label="On this page" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--fg)]">On this page</h2>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">{sections.map((s, i) => <li key={s.id}><a className="text-sm text-[var(--muted-foreground)] hover:text-[var(--accent)]" href={`#${s.id}`}>{i + 1}. {s.title}</a></li>)}</ol>
        </nav>
        <div className="mt-10 space-y-9 text-[15px] leading-relaxed text-[var(--muted-strong)]">
          {sections.map((s, i) => <section id={s.id} key={s.id} className="scroll-mt-28 space-y-3">
            <h2 className="text-heading text-[19px] text-[var(--fg)]">{i + 1}. {s.title}</h2>{s.body}
          </section>)}
        </div>
      </div>
    </main>
    <Footer />
  </div>;
}

export function Todo({ children }: { children: React.ReactNode }) {
  return (
    <span
      role="note"
      className="my-1 inline-flex flex-wrap items-baseline gap-x-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[0.9em] text-[var(--muted-foreground)]"
    >
      <strong className="font-semibold text-[var(--fg)]">Before publication:</strong>
      {children}
    </span>
  );
}
