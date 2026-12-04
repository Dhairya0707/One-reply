import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";

import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/contact", "Contact | OneReply", "Contact OneReply support.");
export default function ContactPage() {
  const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const business = process.env.NEXT_PUBLIC_BUSINESS_EMAIL;
  const hasContact = Boolean(support || business);
  return (
    <InfoPage title="Contact OneReply" intro={hasContact ? "Send a support request, report a bug, or share feedback. We do not promise a response time." : "Contact details are being prepared for launch."}>
      {support && <p>Support: <a className="text-[var(--accent)] underline" href={`mailto:${support}`}>{support}</a></p>}
      {business && <p>Business: <a className="text-[var(--accent)] underline" href={`mailto:${business}`}>{business}</a></p>}
      {!hasContact && <p role="status" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--muted-foreground)]">Contact email addresses will be published before launch.</p>}
      {hasContact && <p>Open an email link above and send your message from your email app. Include the issue and steps to reproduce it. Do not include passwords, API keys, card details, or private X messages.</p>}
      <p>For security issues, see <Link className="text-[var(--accent)] underline" href="/security">Security</Link>.</p>
    </InfoPage>
  );
}
