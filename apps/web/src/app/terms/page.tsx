import { siteMetadata } from "@/lib/site-metadata";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata = siteMetadata(
  "/terms",
  "Terms of service | OneReply",
  "Terms governing your use of the OneReply web app and Chrome extension."
);

export default function TermsPage() {
  const sections = [
    {
      id: "use",
      title: "Acceptable use",
      body: (
        <p>
          Use OneReply lawfully and in line with the rules that apply to your X account. Do not use it for spam, mass replying, harassment, or automated posting. OneReply drafts and inserts text; you are responsible for reviewing every draft and deciding whether to publish it.
        </p>
      ),
    },
    {
      id: "plans",
      title: "Plans and limits",
      body: (
        <>
          <p>
            Daily limits reset at midnight UTC. Revisions and Voice Studio updates are included in every plan.
          </p>
          <div className="subpage-table-wrap mt-4">
            <table className="subpage-table">
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col">Price</th>
                  <th scope="col">Daily replies</th>
                  <th scope="col">Included</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold text-[#112739]">Free</td>
                  <td className="tabular-nums">$0 / month</td>
                  <td className="tabular-nums">20 replies, 100 refinements, 5 voice scans / UTC day</td>
                  <td>Chrome side panel, inline reply tools, personal Voice Studio profile, text posts &amp; thread context</td>
                </tr>
                <tr>
                  <td className="font-semibold text-[#112739]">Creator</td>
                  <td className="tabular-nums">$4.99 / month</td>
                  <td className="tabular-nums">500 replies, 2,500 refinements, 25 voice scans / UTC day</td>
                  <td>Image &amp; screenshot context (video soon), full Voice Studio &amp; high-volume refinements, priority support &amp; early feature access</td>
                </tr>
                <tr>
                  <td className="font-semibold text-[#112739]">Legend</td>
                  <td>Coming soon</td>
                  <td>Higher limits</td>
                  <td>Planned future tier with multiple voice profiles, advanced personalization, and flagship model access</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4">
            Plan allowances and features may be updated with advance notice.
          </p>
        </>
      ),
    },
    {
      id: "output",
      title: "AI output",
      body: (
        <p>
          Generated text may be inaccurate, incomplete, inappropriate, or similar to other output. Review it and verify any claims before use. You remain responsible for content you post.
        </p>
      ),
    },
    {
      id: "billing",
      title: "Billing and cancellation",
      body: (
        <p>
          Paid subscriptions (Creator at $4.99/month, billed monthly) are processed by Dodo Payments, which handles applicable taxes and invoicing. You can manage or cancel your subscription anytime from the Billing Portal in your Dashboard. Cancellations stop future renewals and keep Creator access active through the end of the current paid billing period. See our{" "}
          <a href="/refund">cancellation and refund policy</a> for details.
        </p>
      ),
    },
    {
      id: "termination",
      title: "Suspension and termination",
      body: (
        <p>
          You may close your account at any time from the Dashboard. We may suspend or terminate access if you violate these terms, abuse the service, or engage in fraudulent or unlawful activity.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Disclaimers and liability",
      body: (
        <p>
          OneReply is provided on an “as is” and “as available” basis without warranties of any kind, express or implied. To the maximum extent permitted by law, OneReply is not liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits, data, or goodwill arising from your use of the service.
        </p>
      ),
    },
    {
      id: "law",
      title: "Governing law",
      body: (
        <p>
          These terms are governed by applicable law without regard to conflict-of-law principles, except where mandatory consumer protection laws in your jurisdiction apply.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact",
      body: (
        <p>
          Questions about these terms? Reach out through our{" "}
          <a href="/contact">contact page</a>.
        </p>
      ),
    },
  ];

  return (
    <LegalLayout
      title="Terms of service"
      accentWord="service"
      description="Terms governing your use of the OneReply web app and Chrome extension."
      sections={sections}
    />
  );
}
