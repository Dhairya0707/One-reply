import { StatusPage } from "@/components/StatusPage";
import { privatePageMetadata } from "@/lib/site-metadata";
export const metadata = privatePageMetadata("Maintenance | OneReply", "OneReply is temporarily unavailable while maintenance is in progress.");
export default function MaintenancePage() { return <StatusPage code="BACK SOON" title="OneReply is taking a short pause" message="The service is temporarily unavailable. Please try again later." actions={[<a key="home" href="/" className="rounded-full bg-[var(--accent)] px-5 py-3 font-medium text-white">Refresh home</a>, <a key="help" href="/help" className="rounded-full border border-[var(--border)] px-5 py-3">Help</a>]}/>; }
