"use client";

import React, { useState, useEffect } from "react";
import { Chrome } from "lucide-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { useShortcutLabels } from "@/lib/platform";

export function BottomDock() {
  const { insert } = useShortcutLabels();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 400) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-5 inset-x-0 z-40 max-w-lg mx-auto px-4 pointer-events-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
      <div className="craft-frame frame-nav shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
        <div className="craft-inner px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-[7px] bg-indigo-600 flex items-center justify-center font-bold text-white text-[10px] shrink-0 shadow-inner">
              1R
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-xs text-[var(--fg)] truncate">
                OneReply Companion
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#demo"
              className="btn-ghost interactive-btn h-8 px-2.5 rounded-[8px] text-[11px] font-medium"
            >
              Test Twin
            </a>
            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary interactive-btn h-8 px-3 rounded-[8px] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Chrome className="w-3.5 h-3.5" />
              <span>Add to Chrome</span>
              <kbd className="keycap text-[9px]">{insert}</kbd>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
