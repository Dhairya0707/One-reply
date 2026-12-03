"use client";

import * as React from "react";

/**
 * Keeps a horizontally scrollable row's `data-fade` attribute in sync with
 * which edges still have content behind them, so the CSS edge fade only appears
 * where there is more to scroll.
 */
export function useEdgeFade<T extends HTMLElement>(refreshKey: unknown = null) {
  const ref = React.useRef<T | null>(null);

  React.useEffect(() => {
    const row = ref.current;
    if (!row) return;

    const update = () => {
      const maxScroll = row.scrollWidth - row.clientWidth;
      let fade = "";
      if (maxScroll > 2) {
        const atStart = row.scrollLeft <= 2;
        const atEnd = row.scrollLeft >= maxScroll - 2;
        fade = atStart ? "end" : atEnd ? "start" : "both";
      }
      if (fade) row.setAttribute("data-fade", fade);
      else row.removeAttribute("data-fade");
    };

    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [refreshKey]);

  return ref;
}
