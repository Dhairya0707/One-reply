import { draftPolicyMetadata } from "@/lib/site-metadata";
import { LegalLayout, Todo } from "@/components/LegalLayout";

export const metadata = draftPolicyMetadata("/terms", "Terms | OneReply", "Draft terms for the OneReply web app and browser extension.");

export default function TermsPage() {
  const sections = [
    { id: "use", title: "Acceptable use", body: <p>Use OneReply lawfully and in line with the rules that apply to your X account. Do not use it for spam, mass replying, harassment, or automated posting. OneReply drafts and inserts text; you are responsible for reviewing and deciding whether to publish it.</p> },
    { id: "plans", title: "Plans and limits", body: <p>The API configuration currently sets 20 generations per UTC day for Free accounts and 500 per UTC day for Creator accounts. Refinements have a separate allowance set to five times the generation allowance: 100/day for Free and 2,500/day for Creator. <Todo>Confirm public plan names and entitlements before publication.</Todo></p> },
    { id: "output", title: "AI output", body: <p>Generated text may be inaccurate, incomplete, inappropriate, or similar to other output. Review it and verify any claims before use. You remain responsible for content you post.</p> },
    { id: "billing", title: "Billing and cancellation", body: <p>Paid subscriptions (Creator at $4.99/month, billed monthly) are processed by Dodo Payments. You can manage or cancel your subscription anytime from the Billing Portal in your Dashboard; cancellations remain active through the end of the current paid billing period. <Todo>Confirm final tax, invoice, and regional consumer-rights disclosures before launch.</Todo></p> },
    { id: "termination", title: "Suspension and termination", body: <p><Todo>Confirm when OneReply may suspend or terminate access and how users can close their account.</Todo></p> },
    { id: "liability", title: "Liability", body: <p><Todo>Have counsel draft the applicable warranty, liability, and consumer-rights language.</Todo></p> },
    { id: "law", title: "Governing law", body: <p><Todo>Add governing law, venue, and business identity after legal review.</Todo></p> },
    { id: "contact", title: "Contact", body: <p>Questions: use the <a className="text-[var(--accent)] underline" href="/contact">contact page</a>. <Todo>Confirm support and business email details.</Todo></p> },
  ];
  return <LegalLayout title="Terms of service" description="This draft reflects the repository where verifiable. Terms requiring business and legal decisions are marked TODO and need legal review." sections={sections} />;
}
