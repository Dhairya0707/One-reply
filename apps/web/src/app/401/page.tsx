import { StatusPage } from "@/components/StatusPage";
import { privatePageMetadata } from "@/lib/site-metadata";
export const metadata = privatePageMetadata("Sign in required | OneReply", "Sign in to continue to this OneReply page.");
export default function UnauthorizedPage() { return <StatusPage code="401" title="Sign in to continue" message="This page needs an active OneReply session." actions={[<a key="sign-in" href="/sign-in" className="rounded-full bg-[var(--accent)] px-5 py-3 font-medium text-white">Sign in</a>, <a key="home" href="/" className="rounded-full border border-[var(--border)] px-5 py-3">Home</a>]}/>; }
