import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/about", "About | OneReply", "Why an indie builder is making OneReply.");
export default function AboutPage() { return <InfoPage eyebrow="A small independent project" title="About OneReply" intro="OneReply is built by an indie maker in India for people who want a useful first draft without handing over the final word." ><p>The extension reads context from the open X page, helps shape a reply, and leaves the decision to you. It is an independent project and is not affiliated with X Corp.</p><p><strong>TODO:</strong> add the maker’s approved short personal story and business identity.</p></InfoPage>; }
