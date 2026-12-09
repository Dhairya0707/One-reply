"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";

const EXCLUDED_PREFIXES = ["/admin", "/dashboard", "/onboarding", "/sign-in", "/sign-up", "/sso-callback", "/auth"];

export function UmamiTracker() {
  const pathname = usePathname();
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const scriptOrigin = process.env.NEXT_PUBLIC_UMAMI_URL;
  const lastTracked = useRef<string | null>(null);
  const isExcluded = !pathname || EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  const trackPage = useCallback(() => {
    if (!websiteId || !scriptOrigin || isExcluded || !pathname || lastTracked.current === pathname || typeof window.umami?.track !== "function") return;
    try {
      window.umami.track((props) => ({ ...props, url: pathname }));
      lastTracked.current = pathname;
    } catch { /* An analytics failure must not affect navigation. */ }
  }, [pathname, websiteId, scriptOrigin, isExcluded]);

  useEffect(() => {
    if (isExcluded) { lastTracked.current = null; return; }
    if (pathname?.startsWith('/blog/')) {
      try { sessionStorage.setItem('onereply-blog-source', pathname.slice('/blog/'.length)); } catch { /* Storage is optional. */ }
    }
    trackPage();
  }, [pathname, isExcluded, trackPage]);

  useEffect(() => {
    if (isExcluded) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;
      try {
        const url = new URL(link.href);
        if (!['chromewebstore.google.com', 'chrome.google.com'].includes(url.hostname)) return;
        let article: string | undefined;
        try { article = sessionStorage.getItem('onereply-blog-source') ?? undefined; } catch { /* Storage is optional. */ }
        trackEvent('extension_install_clicked', { placement: pathname ?? undefined, article });
      } catch { /* Ignore malformed links. */ }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [pathname, isExcluded]);

  if (!websiteId || !scriptOrigin || isExcluded) return null;
  return <Script src={`${scriptOrigin.replace(/\/$/, "")}/script.js`} data-website-id={websiteId} data-auto-track="false" strategy="afterInteractive" onReady={trackPage} />;
}
