import { siteMetadata } from "@/lib/site-metadata";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata = siteMetadata("/terms", "Terms | OneReply", "Terms of service for the OneReply web app and browser extension.");

export default function TermsPage() {
  const sections = [
    {
      id: "use",
      title: "Acceptable use",
      body: <p>Use OneReply lawfully and in line with the rules that apply to your X account. Do not use it for spam, mass replying, harassment, or automated posting. OneReply drafts and inserts text; you are responsible for reviewing and deciding whether to publish it.</p>,
    },
    {
      id: "plans",
      title: "Plans and limits",
      body: <p>Free accounts include 20 generations per UTC day and 100 refinements per UTC day. Creator accounts include 500 generations per UTC day and 2,500 refinements per UTC day. Plan allowances and features may be updated with advance notice.</p>,
    },
    {
      id: "output",
      title: "AI output",
      body: <p>Generated text may be inaccurate, incomplete, inappropriate, or similar to other output. Review it and verify any claims before use. You remain responsible for content you post.</p>,
    },
    {
      id: "billing",
      title: "Billing and cancellation",
      body: <p>Paid subscriptions (Creator at $4.99/month, billed monthly) are processed by Dodo Payments, which handles applicable taxes and invoicing. You can manage or cancel your subscription anytime from the Billing Portal in your Dashboard; cancellations remain active through the end of the current paid billing period.</p>,
    },
    {
      id: "termination",
      title: "Suspension and termination",
      body: <p>You may close your account at any time from the Dashboard. We may suspend or terminate access if you violate these terms, abuse the service, or engage in fraudulent or unlawful activity.</p>,
    },
    {
      id: "liability",
      title: "Disclaimers and liability",
      body: <p>OneReply is provided on an “as is” and “as available” basis without warranties of any kind, express or implied. To the maximum extent permitted by law, OneReply is not liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits, data, or goodwill arising from your use of the service.</p>,
    },
    {
      id: "law",
      title: "Governing law",
      body: <p>These terms are governed by applicable law without regard to conflict-of-law principles, except where mandatory consumer protection laws in your jurisdiction apply.</p>,
    },
    {
      id: "contact",
      title: "Contact",
      body: <p>Questions about these terms? Reach out through our <a className="text-[var(--accent)] underline" href="/contact">contact page</a>.</p>,
    },
  ];
  return <LegalLayout title="Terms of service" description="Terms governing your use of the OneReply web app and browser extension." sections={sections} />;
}
