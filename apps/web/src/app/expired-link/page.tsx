import { StatusPage } from "@/components/StatusPage";
import { privatePageMetadata } from "@/lib/site-metadata";
export const metadata = privatePageMetadata("Expired link | OneReply", "This OneReply link has expired. Return to the app to request a fresh link.");
export default function ExpiredLinkPage() { return <StatusPage code="LINK EXPIRED" title="That link has expired" message="Start again from OneReply and request a fresh link if needed." actions={[<a key="home" href="/" className="rounded-full bg-[var(--accent)] px-5 py-3 font-medium text-white">Go to home</a>, <a key="contact" href="/contact" className="rounded-full border border-[var(--border)] px-5 py-3">Contact support</a>]}/>; }
