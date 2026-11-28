import * as React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Privacy Policy | OneReply",
  description: "How OneReply handles your X thread context, Voice Studio profile, and account data.",
};

export default function PrivacyPage() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-[760px] px-4 sm:px-6 pt-32 pb-20">
        <h1 className="text-title text-[clamp(1.85rem,3.6vw,2.6rem)] text-[var(--fg)]">
          Privacy Policy
        </h1>
        <p className="mt-3 text-[14px] text-[var(--muted-foreground)]">
          Last updated: November 2026
        </p>

        <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-[var(--muted-strong)]">
          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              1. What data OneReply processes
            </h2>
            <p>
              When you open the OneReply Chrome Side Panel and ask for a draft, the extension sends only the active post text, quoted post context, and optional rough thought to our API to generate a reply.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              2. Account and Voice Studio settings
            </h2>
            <p>
              Your authentication session is managed by Clerk. Your Voice Studio Markdown rules, dial preferences, and usage counters are stored securely so they remain synchronized between the web dashboard and Chrome extension.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              3. No background scraping or data selling
            </h2>
            <p>
              OneReply never scrapes your X feed in the background, never posts automatically on your behalf, and never sells or shares your data with third-party data brokers.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-heading text-[18px] text-[var(--fg)]">
              4. Contact and deletion requests
            </h2>
            <p>
              You can request account or Voice Studio data deletion anytime by emailing{" "}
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
