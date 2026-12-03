"use client";

export type UmamiEventName =
  | "pricing_viewed"
  | "signup_clicked"
  | "onboarding_completed"
  | "extension_install_clicked"
  | "checkout_started"
  | "billing_portal_opened";

export type UmamiEventProps = {
  placement?: string;
  plan?: string;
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
