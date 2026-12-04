import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { ContactForm } from "@/components/ContactForm";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata("/contact", "Contact | OneReply", "Contact OneReply support.");

export default function ContactPage() {
  const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const business = process.env.NEXT_PUBLIC_BUSINESS_EMAIL;

  return (
    <InfoPage
      title="Contact OneReply"
      intro="Send a support request, report a bug, or reach out about billing, privacy, or partnerships."
    >
      <ContactForm supportEmail={support} />
      {(support || business) && (
        <div className="space-y-1 text-sm text-[var(--muted-foreground)]">
          {support && (
            <p>
              Support:{" "}
              <a className="text-[var(--accent)] underline" href={`mailto:${support}`}>
                {support}
              </a>
            </p>
          )}
          {business && (
            <p>
              Business:{" "}
              <a className="text-[var(--accent)] underline" href={`mailto:${business}`}>
                {business}
              </a>
            </p>
          )}
        </div>
      )}
      <p>
        For security issues, see{" "}
        <Link className="text-[var(--accent)] underline" href="/security">
          Security
        </Link>
        .
      </p>
    </InfoPage>
  );
}
