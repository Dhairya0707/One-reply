"use client";

import { useEffect, useState } from "react";

export type TocItem = { id: string; title: string };

export function LegalToc({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-100px 0px -65% 0px", threshold: 0 }
    );

    items.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page">
      <h2 className="px-2.5 text-xs font-semibold uppercase tracking-[.12em] text-[var(--fg)]">
        On this page
      </h2>
      <ol className="mt-3 space-y-1">
        {items.map((item, i) => {
          const isActive = activeId === item.id;
          const num = String(i + 1).padStart(2, "0");
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`group flex items-baseline gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] transition-all duration-150 ${
                  isActive
                    ? "bg-[var(--surface)] font-medium text-[var(--fg)] ring-1 ring-[var(--border)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--surface)]/60 hover:text-[var(--fg)]"
                }`}
              >
                <span
                  className={`font-mono text-[11.5px] tabular-nums transition-colors ${
                    isActive
                      ? "text-[var(--accent)] font-semibold"
                      : "text-[var(--muted-foreground)] group-hover:text-[var(--fg)]"
                  }`}
                >
                  {num}
                </span>
                <span className="truncate">{item.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
