"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getSiteUrl } from "@/lib/site-url";

const configuredWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const configuredScriptOrigin = process.env.NEXT_PUBLIC_UMAMI_URL;
const hasCustomConfig = Boolean(configuredWebsiteId && configuredScriptOrigin);
const useCloudTracker = !hasCustomConfig && process.env.NODE_ENV === "production";
const websiteId = useCloudTracker ? "99ca37b0-d64c-4eca-a9e4-d1d6b8306e70" : configuredWebsiteId;
const scriptOrigin = useCloudTracker ? "https://cloud.umami.is" : configuredScriptOrigin;
const trackingDomain = useCloudTracker ? new URL(getSiteUrl()).hostname : undefined;

const EXCLUDED_PREFIXES = ["/admin", "/dashboard", "/onboarding", "/sign-in", "/sign-up", "/sso-callback", "/auth"];

export function UmamiTracker() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const lastTracked = useRef<string | null>(null);
  const isExcluded = !pathname || EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  const trackPage = useCallback(() => {
    if (!websiteId || !scriptOrigin || isExcluded || !pathname || lastTracked.current === pathname || typeof window.umami?.track !== "function") return;
    try {
      window.umami.track((props) => ({ ...props, url: pathname }));
      lastTracked.current = pathname;
    } catch { /* An analytics failure must not affect navigation. */ }
  }, [pathname, isExcluded]);

  useEffect(() => {
    if (isExcluded) { lastTracked.current = null; return; }
    if (pathname?.startsWith('/blog/')) {
      try { sessionStorage.setItem('onereply-blog-source', pathname.slice('/blog/'.length)); } catch { /* Storage is optional. */ }
    }
    trackPage();
  }, [pathname, isExcluded, trackPage]);

  useEffect(() => {
    if (!ready || pathname !== "/" || !("IntersectionObserver" in window)) return;
    const heading = document.querySelector("#pricing h2");
    if (!heading) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      trackEvent("pricing_viewed");
      observer.disconnect();
    }, { threshold: 0.5, rootMargin: "-128px 0px 0px" });
    observer.observe(heading);
    return () => observer.disconnect();
  }, [pathname, ready]);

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
        trackEvent('extension_install_clicked', { placement: link.dataset.placement ?? pathname ?? undefined, article });
      } catch { /* Ignore malformed links. */ }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [pathname, isExcluded]);

  if (!websiteId || !scriptOrigin || isExcluded) return null;
  return (
    <Script
      src={`${scriptOrigin.replace(/\/$/, "")}/script.js`}
      data-website-id={websiteId}
      data-domains={trackingDomain}
      data-auto-track="false"
      data-exclude-search="true"
      data-exclude-hash="true"
      strategy="afterInteractive"
      onReady={() => {
        setReady(true);
        trackPage();
      }}
    />
  );
}
