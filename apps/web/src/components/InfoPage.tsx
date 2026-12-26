import type { ReactNode } from "react";
import Link from "next/link";
import { DaylightShell } from "@/components/DaylightShell";

export function InfoPage({
  title,
  accentWord,
  breadcrumb,
  intro,
  showFooterCta = true,
  children,
}: {
  title: string;
  accentWord?: string;
  breadcrumb?: string;
  intro?: string;
  showFooterCta?: boolean;
  children?: ReactNode;
}) {
  return (
    <DaylightShell showFooterCta={showFooterCta}>
      <div className="subpage-wrap">
        <div className="max-w-[780px]">
          <header className="subpage-header">
            <nav aria-label="Breadcrumb" className="subpage-breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#112739] font-medium">
                {breadcrumb ?? title}
              </span>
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
            {intro ? <p className="subpage-lead">{intro}</p> : null}
          </header>

          <div className="mt-10 space-y-8 subpage-prose">{children}</div>
        </div>
      </div>
    </DaylightShell>
  );
}
