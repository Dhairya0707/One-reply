"use client";

export type UmamiEventName =
  | "blog_article_half_read"
  | "blog_product_clicked"
  | "beta_waitlist_clicked"
  | "trial_info_clicked"
  | "trial_contact_clicked"
  | "demo_interacted"
  | "comparison_clicked"
  | "faq_opened"
  | "pricing_viewed"
  | "signup_clicked"
  | "onboarding_completed"
  | "extension_install_clicked"
  | "checkout_started"
  | "billing_portal_opened";

export type UmamiEventProps = {
  article?: string;
  placement?: string;
  plan?: string;
  scenario?: string;
  action?: string;
  question?: string;
  release?: string;
};

declare global {
  interface Window {
    umami?: {
      track: (eventOrPayload?: string | ((props: Record<string, unknown>) => Record<string, unknown>), data?: Record<string, unknown>) => void;
    };
  }
}

export function trackEvent(name: UmamiEventName, props?: UmamiEventProps): void {
  try {
    if (typeof window === "undefined") return;
    if (window.location.pathname.startsWith("/admin")) return;
    if (typeof window.umami?.track !== "function") return;
    window.umami.track(name, props ? { ...props } : undefined);
  } catch {
    // Analytics failure or blocker must never affect product flows
  }
}
