"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const EXCLUDED_PREFIXES = ["/admin", "/dashboard", "/onboarding", "/sign-in", "/sign-up", "/sso-callback", "/auth"];

export function UmamiTracker() {
  const pathname = usePathname();
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const scriptOrigin = process.env.NEXT_PUBLIC_UMAMI_URL;

  const isExcluded = !pathname || EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (!websiteId || !scriptOrigin || isExcluded) return;
    try {
      if (typeof window !== "undefined" && typeof window.umami?.track === "function") {
        window.umami.track((props) => ({
          ...props,
          url: pathname,
        }));
      }
    } catch {
      // Safe no-op
    }
  }, [pathname, websiteId, scriptOrigin, isExcluded]);

  if (!websiteId || !scriptOrigin || isExcluded) {
    return null;
  }

  return (
    <Script
      src={`${scriptOrigin.replace(/\/$/, "")}/script.js`}
      data-website-id={websiteId}
      data-auto-track="false"
      strategy="afterInteractive"
    />
  );
}
