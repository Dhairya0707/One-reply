import * as React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Terms of Service | OneReply",
  description: "Terms of service for using OneReply web dashboard and Chrome extension.",
};

export default function TermsPage() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[760px] px-4 sm:px-6 pt-32 pb-20">
        <h1 className="text-title text-[clamp(1.85rem,3.6vw,2.6rem)] text-[var(--fg)]">
          Terms of Service
        </h1>
        <p className="mt-3 text-[14px] text-[var(--muted-foreground)]">
          Last updated: November 2026
        </p>

        <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-[var(--muted-strong)]">
          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              1. Acceptable use
            </h2>
            <p>
              OneReply is a drafting assistant for human authors. You are responsible for reviewing every reply before publishing on X and complying with X platform rules against spam, harassment, and automated abuse.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              2. Plans and monthly billing
            </h2>
            <p>
              The Free plan includes 25 replies per month. The Creator plan is billed monthly at $4.99/month and includes 500 replies per month plus Voice Studio syncing. You may cancel anytime.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              3. Service availability
            </h2>
            <p>
              We work to keep generation fast and reliable, including automatic provider fallback routing, though uninterrupted availability cannot be guaranteed during third-party outages.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              4. Contact
            </h2>
            <p>
              Questions about these terms can be sent to{" "}
              <a
                href="mailto:support@onereply.app"
                className="text-[var(--accent)] underline underline-offset-4"
              >
                support@onereply.app
              </a>
              .
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
