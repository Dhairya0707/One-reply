import { LegalLayout, Todo } from "@/components/LegalLayout";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/refund", "Cancellation and refunds | OneReply", "Draft cancellation and refund information for OneReply.");
export default function RefundPage() { return <LegalLayout title="Cancellation and refund policy" description="Draft based on the current application. No payment processor, checkout, or cancellation flow was found in the product code." sections={[
  { id: "cancellation", title: "Cancellation", body: <p>There is no active subscription cancellation process documented by the application. <Todo>Confirm whether paid plans are currently sold and identify the billing provider and cancellation steps.</Todo></p> },
  { id: "refunds", title: "Refunds", body: <p>Refund eligibility, timelines, and how to request a refund cannot be stated accurately until billing terms are confirmed. <Todo>Add approved refund terms before offering payment.</Todo></p> },
  { id: "contact", title: "Contact", body: <p>Billing questions: use the <a className="text-[var(--accent)] underline" href="/contact">contact page</a>. <Todo>Confirm the support inbox and business contact.</Todo></p> },
]}/>; }
