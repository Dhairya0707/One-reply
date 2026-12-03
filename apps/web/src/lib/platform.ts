"use client";

import * as React from "react";

export interface ShortcutLabels {
  /** True on Apple platforms. */
  isMac: boolean;
  /** Primary shortcut modifier, e.g. "⌘" or "Ctrl". */
  modifier: string;
  /** Insert shortcut as the panel shows it: one keycap, "⌘↵" or "Ctrl ↵". */
  insert: string;
  /** Redo shortcut label, e.g. "⇧⌘Z" or "Ctrl+Y". */
  redo: string;
}

/** True on Apple platforms, where the primary shortcut modifier is ⌘. */
export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return true;
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData;
  const platform = uaData?.platform || navigator.platform || navigator.userAgent || "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

const MAC_LABELS: ShortcutLabels = {
  isMac: true,
  modifier: "⌘",
  insert: "⌘↵",
  redo: "⇧⌘Z",
};
const PC_LABELS: ShortcutLabels = {
  isMac: false,
  modifier: "Ctrl",
  insert: "Ctrl ↵",
  redo: "Ctrl+Y",
};

/**
 * Shortcut labels for this computer. Starts on the Mac labels so the server and
 * the first client render agree, then settles on the real platform on mount.
 */
export function useShortcutLabels(): ShortcutLabels {
  const [labels, setLabels] = React.useState<ShortcutLabels>(MAC_LABELS);
  React.useEffect(() => {
    setLabels(isMacPlatform() ? MAC_LABELS : PC_LABELS);
  }, []);
  return labels;
}
