import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/about", "About | OneReply", "How OneReply helps you draft replies while keeping you in control.");
export default function AboutPage() {
  return <InfoPage eyebrow="A drafting tool for X" title="About OneReply" intro="OneReply helps you shape a reply in your own voice, then leaves the final edit and posting decision to you.">
    <p>The Chrome side panel uses the open post and nearby thread context to create a first draft. You can adjust the tone, refine the wording, and choose whether to insert it into the reply composer.</p>
    <p>OneReply is an independent product and is not affiliated with X Corp.</p>
    <p>Operator and legal contact details will be published with the final policies before launch.</p>
  </InfoPage>;
}
