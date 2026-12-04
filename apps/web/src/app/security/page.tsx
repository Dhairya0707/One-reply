import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata("/security", "Security | OneReply", "Security practices and vulnerability reporting for OneReply.");

export default function SecurityPage() {
  return (
    <InfoPage
      title="Security"
      intro="OneReply is designed with least-privilege access, authenticated API routes, and minimal data retention."
    >
      <p>
        Account and drafting API routes require authenticated sessions, validate request payloads, and enforce configured daily usage allowances. All traffic between your browser, the extension, and our API is encrypted in transit over HTTPS/TLS.
      </p>
      <p>
        The web application sends standard security headers including <code>X-Content-Type-Options</code>, <code>X-Frame-Options</code>, <code>Referrer-Policy</code>, and <code>Permissions-Policy</code>, and disables <code>X-Powered-By</code>. The API is protected by Cloudflare per-IP rate limiting (120 requests per minute per edge location) to mitigate abuse.
      </p>
      <p>
        Generated prompts, post text, and reply drafts are not stored in our database. Saved voice profiles, preferences, and usage counters are isolated per authenticated account and can be exported or deleted at any time from your Dashboard.
      </p>
      <p>
        If you discover a security vulnerability or have a security-related question, please report it through our{" "}
        <a className="text-[var(--accent)] underline" href="/contact">contact page</a>. Do not include sensitive user data or secrets in your initial message.
      </p>
    </InfoPage>
  );
}
