import { getSiteUrl } from "@/lib/site-url";
import * as React from "react";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ReplyStudioDemo } from "@/components/ReplyStudioDemo";
import { WhyOneReplySection } from "@/components/WhyOneReplySection";
import { HowItWorks } from "@/components/HowItWorks";
import { CapabilitiesSection } from "@/components/CapabilitiesSection";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { CtaBanner } from "@/components/CtaBanner";
import { Footer } from "@/components/Footer";
import { FAQS } from "@/lib/faq-data";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata("/", "OneReply: Your thoughts. Your voice. Better replies on X.", "Draft thoughtful replies in your voice from the Chrome side panel, with context from the X post you open.");

const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };
const appSchema = { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "OneReply", applicationCategory: "BrowserApplication", operatingSystem: "Google Chrome", description: "A Chrome side panel that reads open X post context and helps draft a reply for the user to review.", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } };
const siteUrl = getSiteUrl();
const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
const orgSchema = { "@context": "https://schema.org", "@type": "Organization", name: "OneReply", url: siteUrl, ...(supportEmail ? { email: supportEmail } : {}) };
const jsonLd = (value: unknown) => ({ __html: JSON.stringify(value).replace(/</g, "\\u003c") });

export default function Home() {
  return (
    <div className="landing-page relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(appSchema)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(orgSchema)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqSchema)} />
        <HeroSection />
        <ReplyStudioDemo />
        <WhyOneReplySection />
        <HowItWorks />
        <CapabilitiesSection />
        <PricingSection />
        <FaqSection />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
