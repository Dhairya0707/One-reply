import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/about",
  "About | OneReply",
  "How OneReply helps you draft replies on X in your own voice while keeping you in control."
);

export default function AboutPage() {
  return (
    <InfoPage
      title="About OneReply"
      accentWord="OneReply"
      breadcrumb="About"
      intro="OneReply helps you shape a reply in your own voice, right beside the post on X, then leaves the final edit and posting decision to you."
    >
      <section className="space-y-3">
        <h2>Built for the moment you have a thought</h2>
        <p>
          Open a post on X, add a rough take if you have one, and OneReply drafts a reply in the Chrome side panel or directly inside the reply composer. It reads the open post and nearby thread context so you do not have to copy and paste between tabs.
        </p>
        <p>
          You can adjust tone and length, refine the wording with one click, and decide whether to insert or post. OneReply never posts on your behalf.
        </p>
      </section>

      <section className="space-y-3 border-t border-[#eaf0f5] pt-8">
        <h2>Your voice, not a template</h2>
        <p>
          Voice Studio is included in every plan, including Free. Scan a set of your own posts and replies, review the generated writing profile, and edit anything that feels off. Every draft also runs through a deterministic anti-AI linter to strip filler phrases before you see it.
        </p>
      </section>

      <section className="space-y-3 border-t border-[#eaf0f5] pt-8">
        <h2>Simple plans</h2>
        <p>
          Start on Free with 20 replies per UTC day, Chrome side panel and inline reply tools, and your personal Voice Studio profile. Upgrade to Creator ($4.99/month) for 500 replies per UTC day, image and screenshot context, and priority support.
        </p>
        <p>
          See full details on the <Link href="/#pricing">pricing section</Link> or review our{" "}
          <Link href="/privacy">privacy notice</Link>.
        </p>
      </section>

      <section className="subpage-card-tinted text-[14.5px] text-[#465d70]">
        OneReply is an independent product and is not affiliated with X Corp.
      </section>
    </InfoPage>
  );
}
