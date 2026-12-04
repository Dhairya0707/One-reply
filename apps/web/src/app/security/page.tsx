import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/security", "Security | OneReply", "How to report a security issue to OneReply.");
export default function SecurityPage() {
  return <InfoPage title="Security" intro="Account and drafting API routes require authentication and validate request payloads. The health endpoint is public. This page describes code and settings that have been checked; it is not a certification.">
    <p>A monitored security reporting address has not been configured yet. Contact details will be published before public launch. Do not include real user content or secrets in general inquiries.</p>
    <p>Account and drafting routes validate request shapes and enforce configured daily allowances. The web app sends <code>X-Content-Type-Options</code>, <code>X-Frame-Options</code>, <code>Referrer-Policy</code>, and <code>Permissions-Policy</code> headers and disables <code>X-Powered-By</code>. The API configuration now includes a Cloudflare per-IP rate limit of 120 requests per minute per edge location; this requires deployment before it protects production traffic.</p>
    <p>A Content Security Policy, HSTS, production error and uptime alerts, and a tested backup and restore procedure are not verified. Configure HSTS after the final domain has stable HTTPS.</p>
    <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">Before launch, confirm the monitored security contact, incident response process, backup and recovery approach, log retention, and production monitoring.</p>
  </InfoPage>;
}
