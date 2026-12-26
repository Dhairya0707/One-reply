import { LegalLayout } from "@/components/LegalLayout";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/refund",
  "Cancellation and refunds | OneReply",
  "Cancellation and refund policy for OneReply Creator subscriptions."
);

export default function RefundPage() {
  return (
    <LegalLayout
      title="Cancellation and refunds"
      accentWord="refunds"
      description="Subscription cancellation and refund terms for OneReply Creator ($4.99/month via Dodo Payments)."
      sections={[
        {
          id: "cancellation",
          title: "Cancellation",
          body: (
            <p>
              You can cancel your Creator subscription anytime from the Billing Portal in your OneReply Dashboard. Cancellation stops future renewals and keeps your Creator access active until the end of the current paid billing period.
            </p>
          ),
        },
        {
          id: "refunds",
          title: "Refunds",
          body: (
            <p>
              If you run into a billing error, duplicate charge, or technical issue that prevents you from using Creator, contact us within 7 days of the charge and we will review your request promptly. Statutory consumer rights in your jurisdiction remain unaffected.
            </p>
          ),
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              For billing questions or refund requests, reach out through our{" "}
              <a href="/contact">contact page</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
