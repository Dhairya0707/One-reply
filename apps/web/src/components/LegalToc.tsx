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
      <p className="px-2.5 text-[12px] font-semibold text-[#465d70]">
        On this page
      </p>
      <ol className="mt-2.5 space-y-0.5">
        {items.map((item, i) => {
          const isActive = activeId === item.id;
          const num = String(i + 1).padStart(2, "0");
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`group flex items-baseline gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] transition-colors ${
                  isActive
                    ? "bg-[#e8f3fd] font-semibold text-[#112739]"
                    : "text-[#465d70] hover:bg-[#f0f6fc] hover:text-[#112739]"
                }`}
              >
                <span
                  className={`font-mono text-[11.5px] tabular-nums ${
                    isActive
                      ? "text-[#1657a5] font-semibold"
                      : "text-[#6b8194] group-hover:text-[#112739]"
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
