import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { ContactForm } from "./ContactForm";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/contact", "Contact | OneReply", "Contact OneReply support.");
export default function ContactPage() { const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL; const business = process.env.NEXT_PUBLIC_BUSINESS_EMAIL; return <InfoPage title="Contact OneReply" intro="Send a support request, report a bug, or share feedback. We do not promise a response time." ><p>Support email: {support ? <a className="text-[var(--accent)] underline" href={`mailto:${support}`}>{support}</a> : <strong>TODO: set NEXT_PUBLIC_SUPPORT_EMAIL when confirmed.</strong>}</p><p>Business email: {business ? <a className="text-[var(--accent)] underline" href={`mailto:${business}`}>{business}</a> : <strong>TODO: set NEXT_PUBLIC_BUSINESS_EMAIL.</strong>}</p><ContactForm /><p>For security issues, see <Link className="text-[var(--accent)] underline" href="/security">Security</Link>.</p></InfoPage>; }
