import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export function InfoPage({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return <div className="relative z-10 min-h-screen flex flex-col"><Navbar /><main className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 pt-32 pb-20"><div className="mx-auto max-w-[760px]">
    {eyebrow && <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--accent)]">{eyebrow}</p>}
    <h1 className="mt-3 text-title text-[clamp(1.85rem,3.6vw,2.6rem)] text-[var(--fg)]">{title}</h1>
    {intro && <p className="mt-4 text-[16px] leading-relaxed text-[var(--muted-foreground)]">{intro}</p>}
    <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-[var(--muted-strong)]">{children}</div>
  </div></main><Footer /></div>;
}
