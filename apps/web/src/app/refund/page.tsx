import { LegalLayout, Todo } from "@/components/LegalLayout";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/refund", "Cancellation and refunds | OneReply", "Draft cancellation and refund information for OneReply.");
export default function RefundPage() { return <LegalLayout title="Cancellation and refund policy" description="Subscription cancellation and refund terms for OneReply Creator ($4.99/month via Dodo Payments)." sections={[
  { id: "cancellation", title: "Cancellation", body: <p>You can cancel your Creator subscription anytime via the Billing Portal in your OneReply Dashboard. Cancellation stops future renewals and keeps your Creator access active until the end of the current billing period.</p> },
  { id: "refunds", title: "Refunds", body: <p>If you experience a billing error or duplicate charge, contact us within 7 days of the charge. <Todo>Confirm final refund/dispute window and regional statutory exceptions before launch.</Todo></p> },
  { id: "contact", title: "Contact", body: <p>Billing questions: use the <a className="text-[var(--accent)] underline" href="/contact">contact page</a>. <Todo>Confirm the support inbox and business contact.</Todo></p> },
]}/>; }
