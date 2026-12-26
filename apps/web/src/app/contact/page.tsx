import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { ContactForm } from "@/components/ContactForm";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/contact",
  "Contact | OneReply",
  "Contact OneReply for support, billing, privacy, or security questions."
);

export default function ContactPage() {
  const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@onereply.site";
  const business = process.env.NEXT_PUBLIC_BUSINESS_EMAIL || support;
  const sameInbox = support.toLowerCase() === business.toLowerCase();

  return (
    <InfoPage
      title="Contact OneReply"
      accentWord="OneReply"
      breadcrumb="Contact"
      intro="Send a support request, report a bug, or reach out about billing, privacy, or partnerships."
      showFooterCta={false}
    >
      <ContactForm supportEmail={support} />

      <div className="subpage-card-tinted space-y-1.5 text-[14.5px]">
        {sameInbox ? (
          <p>
            <strong className="text-[#112739]">Support &amp; inquiries:</strong>{" "}
            <a href={`mailto:${support}`}>{support}</a>
          </p>
        ) : (
          <>
            <p>
              <strong className="text-[#112739]">Support:</strong>{" "}
              <a href={`mailto:${support}`}>{support}</a>
            </p>
            <p>
              <strong className="text-[#112739]">Business:</strong>{" "}
              <a href={`mailto:${business}`}>{business}</a>
            </p>
          </>
        )}
      </div>

      <p className="text-[14.5px] text-[#465d70]">
        Reporting a vulnerability? Review our{" "}
        <Link href="/security">security practices</Link> first and avoid
        including secrets in your initial note.
      </p>
    </InfoPage>
  );
}
