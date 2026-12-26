import { LegalLayout } from "@/components/LegalLayout";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/security",
  "Security | OneReply",
  "Security practices and vulnerability reporting for OneReply."
);

export default function SecurityPage() {
  return (
    <LegalLayout
      title="Security practices"
      accentWord="practices"
      description="How OneReply handles authentication, transport encryption, rate limiting, and account data isolation."
      sections={[
        {
          id: "auth-transport",
          title: "Authentication and transport",
          body: (
            <p>
              Account and drafting API routes require authenticated sessions, validate request payloads, and enforce configured daily usage limits. All traffic between your browser, the Chrome extension, and our API is encrypted in transit over HTTPS/TLS.
            </p>
          ),
        },
        {
          id: "infrastructure",
          title: "Headers and rate limiting",
          body: (
            <p>
              The web application sends standard security headers including <code>X-Content-Type-Options</code>, <code>X-Frame-Options</code>, <code>Referrer-Policy</code>, and <code>Permissions-Policy</code>, and disables <code>X-Powered-By</code>. The API is protected by Cloudflare per-IP rate limiting (120 requests per minute per edge location) to reduce abuse.
            </p>
          ),
        },
        {
          id: "data-isolation",
          title: "Data minimization and isolation",
          body: (
            <p>
              Generated prompts, post text, and reply drafts are not stored in our database. Saved voice profiles, preferences, and usage counters are isolated per authenticated account and can be exported or deleted at any time from your Dashboard.
            </p>
          ),
        },
        {
          id: "reporting",
          title: "Report a vulnerability",
          body: (
            <p>
              If you find a security issue or have a security question, report it through our{" "}
              <a href="/contact">contact page</a>. Do not include sensitive user data or secrets in your initial message.
            </p>
          ),
        },
      ]}
    />
  );
}
