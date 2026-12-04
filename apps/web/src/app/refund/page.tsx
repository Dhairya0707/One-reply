import { LegalLayout, Todo } from "@/components/LegalLayout";
import { draftPolicyMetadata } from "@/lib/site-metadata";
export const metadata = draftPolicyMetadata("/refund", "Cancellation and refunds | OneReply", "Draft cancellation and refund information for OneReply.");
export default function RefundPage() { return <LegalLayout title="Cancellation and refund policy" description="Subscription cancellation and refund terms for OneReply Creator ($4.99/month via Dodo Payments)." sections={[
  { id: "cancellation", title: "Cancellation", body: <p>You can cancel your Creator subscription anytime via the Billing Portal in your OneReply Dashboard. Cancellation stops future renewals and keeps your Creator access active until the end of the current billing period.</p> },
  { id: "refunds", title: "Refunds", body: <p>Refund eligibility, request instructions, and review timing are not final. Paid subscriptions must not be offered until these terms and any regional consumer requirements have been reviewed. <Todo>Approve the refund window, dispute process, regional exceptions, and monitored request channel before launch.</Todo></p> },
  { id: "contact", title: "Contact", body: <p>Billing contact details will be published on the <a className="text-[var(--accent)] underline" href="/contact">contact page</a> before paid subscriptions are offered. <Todo>Verify monitored support and business email addresses.</Todo></p> },
]}/>; }
