"use client";

import { trackEvent } from "@/lib/analytics";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/wensity/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/wensity/dialog";

const DISMISS_STORAGE_KEY = "onereply-beta-banner-dismissed";
export const OPEN_WAITLIST_EVENT = "onereply:open-waitlist";

export function openBetaWaitlistModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_WAITLIST_EVENT));
  }
}

export function BetaWaitlistDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useUser();
  const primaryEmail = user?.primaryEmailAddress?.emailAddress ?? "";
  const popupFocusRef = React.useRef<HTMLDivElement>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="form" initialFocus={popupFocusRef}>
        <div ref={popupFocusRef} tabIndex={-1} className="outline-none">
          <DialogHeader className="space-y-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              <span className="size-1.5 rounded-full bg-[var(--good)]" />
              Open Beta
            </span>
            <DialogTitle className="text-[19px]">
              You already have beta access
            </DialogTitle>
            <DialogDescription className="text-[13.5px] leading-relaxed">
              Your OneReply account is already signed in. Paid billing is
              disabled during open beta — 1-month free Creator trials are
              granted directly to existing beta accounts.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-3">
            <div className="rounded-xl border border-[var(--good-border)] bg-[var(--good-bg)] p-4 flex items-start gap-3">
              <CheckCircle2 className="size-5 shrink-0 text-[var(--good)] mt-0.5" />
              <div className="space-y-1 text-[13.5px]">
                <p className="font-semibold text-[var(--fg)]">
                  Signed in{primaryEmail ? ` as ${primaryEmail}` : ""}
                </p>
                <p className="text-[var(--muted-strong)] leading-relaxed">
                  Want a 1-month free Creator trial (500 AI actions/day) enabled
                  on this account? Send us a quick note via Contact with your
                  account email.
                </p>
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button variant="secondary" size="md" asChild>
              <Link href="/dashboard" onClick={() => onOpenChange(false)}>
                Open Dashboard
              </Link>
            </Button>
            <Button
              variant="default"
              size="md"
              leftIcon={<Sparkles className="size-3.5" />}
              asChild
            >
              <Link href="/contact" onClick={() => {
                trackEvent("trial_contact_clicked", { plan: "creator" });
                onOpenChange(false);
              }}>
                Request Creator trial
              </Link>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AnnouncementBar() {
  const { isSignedIn } = useAuth();
  const clerk = useClerk();
  const router = useRouter();

  const [dismissed, setDismissed] = React.useState(false);
  const [signedInInfoOpen, setSignedInInfoOpen] = React.useState(false);

  const handleOpenWaitlist = React.useCallback((event: Event | React.MouseEvent) => {
    const placement = event.type === OPEN_WAITLIST_EVENT ? "pricing" : "announcement";
    trackEvent(isSignedIn ? "trial_info_clicked" : "beta_waitlist_clicked", {
      placement,
      plan: "creator",
    });
    if (isSignedIn) {
      setSignedInInfoOpen(true);
      return;
    }

    if (typeof clerk.openWaitlist === "function") {
      clerk.openWaitlist({ afterJoinWaitlistUrl: "/" });
      return;
    }

    router.push("/waitlist");
  }, [clerk, isSignedIn, router]);

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Storage is optional
    }

    window.addEventListener(OPEN_WAITLIST_EVENT, handleOpenWaitlist);
    return () =>
      window.removeEventListener(OPEN_WAITLIST_EVENT, handleOpenWaitlist);
  }, [handleOpenWaitlist]);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // Storage is optional
    }
  };

  return (
    <>
      {!dismissed && (
        <div
          role="region"
          aria-label="Beta announcement"
          className="pointer-events-auto relative w-full border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md text-[var(--fg)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/35 to-transparent"
          />
          <div className="beta-bar mx-auto max-w-[1160px] px-4 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-3">
            <div className="beta-actions flex flex-1 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-[12px] sm:text-[12.5px] leading-snug min-w-0">
              <span className="beta-status inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--accent)] shrink-0">
                <span className="size-1.5 rounded-full bg-[var(--good)] animate-pulse" />
                Open Beta
              </span>
              <span className="beta-details text-[var(--muted-strong)]">
                Billing is disabled during beta{" "}
                <span className="hidden sm:inline">
                  — join the waitlist for a{" "}
                  <strong className="font-semibold text-[var(--fg)]">
                    1-month free Creator trial
                  </strong>
                </span>
              </span>
              <button
                type="button"
                onClick={handleOpenWaitlist}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--cta-fg)] transition-colors shrink-0 cursor-pointer"
              >
                <span>{isSignedIn ? "Request trial" : "Join waitlist"}</span>
                <ArrowRight className="size-3" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss beta announcement"
              className="shrink-0 rounded-md p-1 text-[var(--muted-foreground)] hover:text-[var(--fg)] hover:bg-[var(--pill-bg)] transition-colors cursor-pointer"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <BetaWaitlistDialog
        open={signedInInfoOpen}
        onOpenChange={setSignedInInfoOpen}
      />
    </>
  );
}
