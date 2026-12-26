import { getSiteUrl } from "@/lib/site-url";
import * as React from "react";
import { Daylight } from "@/components/Daylight";
import "./daylight.css";
import { FAQS } from "@/lib/faq-data";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/",
  "OneReply | AI reply drafts for X in your voice",
  "Draft thoughtful replies in your voice from the Chrome side panel, with context from the X post you open.",
);

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};
const appSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "OneReply",
  applicationCategory: "BrowserApplication",
  operatingSystem: "Google Chrome",
  description:
    "A Chrome side panel that reads open X post context and helps draft a reply for the user to review.",
  offers: [
    { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
    {
      "@type": "Offer",
      name: "Creator",
      price: "4.99",
      priceCurrency: "USD",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: "4.99",
        priceCurrency: "USD",
        billingDuration: "P1M",
      },
    },
  ],
};
const siteUrl = getSiteUrl();
const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@onereply.site";
const orgSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "OneReply",
  url: siteUrl,
  ...(supportEmail ? { email: supportEmail } : {}),
};
const jsonLd = (value: unknown) => ({
  __html: JSON.stringify(value).replace(/</g, "\\u003c"),
});

export default function Home() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(appSchema)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(orgSchema)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(faqSchema)}
      />
      <Daylight />
    </main>
  );
}
