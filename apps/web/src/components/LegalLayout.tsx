import Link from "next/link";
import { DaylightShell } from "@/components/DaylightShell";
import { LegalToc } from "@/components/LegalToc";

export type LegalSection = {
  id: string;
  title: string;
  body: React.ReactNode;
};

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy notice" },
  { href: "/terms", label: "Terms of service" },
  { href: "/refund", label: "Cancellation & refunds" },
  { href: "/security", label: "Security" },
] as const;

export function LegalLayout({
  title,
  accentWord,
  description,
  lastUpdated = "December 26, 2026",
  sections,
}: {
  title: string;
  accentWord?: string;
  description: string;
  lastUpdated?: string;
  sections: LegalSection[];
}) {
  const tocItems = sections.map((s) => ({ id: s.id, title: s.title }));

  return (
    <DaylightShell showFooterCta={false}>
      <div className="subpage-wrap">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_248px] lg:gap-16 items-start">
          <div className="min-w-0 max-w-[720px]">
            <header className="subpage-header">
              <nav aria-label="Breadcrumb" className="subpage-breadcrumb">
                <Link href="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span className="text-[#112739] font-medium">{title}</span>
              </nav>

              <h1>
                {accentWord ? (
                  <>
                    {title.replace(accentWord, "").trim()} <em>{accentWord}</em>
                  </>
                ) : (
                  title
                )}
              </h1>
              <p className="subpage-lead">{description}</p>
              <p className="subpage-meta">Last updated {lastUpdated}</p>
            </header>

            <div className="mt-8 lg:hidden subpage-card-tinted">
              <LegalToc items={tocItems} />
            </div>

            <div className="mt-10 space-y-10 subpage-prose">
              {sections.map((s, i) => (
                <section
                  id={s.id}
                  key={s.id}
                  className="scroll-mt-28 space-y-3 border-b border-[#eaf0f5] pb-10 last:border-b-0 last:pb-0"
                >
                  <h2>
                    <span className="mr-2 font-mono text-[15px] font-medium text-[#1657a5] tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.title}
                  </h2>
                  {s.body}
                </section>
              ))}
            </div>

            <nav
              aria-label="Related legal pages"
              className="mt-14 pt-8 border-t border-[#dce5ec]"
            >
              <p className="text-[13px] font-semibold text-[#465d70]">
                Related documents
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {LEGAL_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-lg border border-[#dce5ec] bg-white px-3.5 py-2 text-[14px] font-medium text-[#112739] transition-colors hover:border-[#b7cadb] hover:bg-[#f6fafe]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-28">
            <div className="rounded-2xl border border-[#dce5ec] bg-[#fafcfe] p-4">
              <LegalToc items={tocItems} />
            </div>
          </aside>
        </div>
      </div>
    </DaylightShell>
  );
}
