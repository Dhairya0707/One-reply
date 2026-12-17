import { siteMetadata } from "@/lib/site-metadata";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata = siteMetadata("/privacy", "Privacy | OneReply", "Privacy notice describing how OneReply collects, uses, and protects your data.");

export default function PrivacyPage() {
  const sections = [
    {
      id: "collected",
      title: "Data collected",
      body: (
        <>
          <p>When you use the extension on an open X or Twitter page, it reads the active post’s text, author and handle, URL, link or card details, image alt text and image URL, quoted or parent context, and up to five thread replies. If you start a Voice Studio scan on your profile, it reads your own posts and replies for samples (the interface caps these at 40 posts and 50 replies). You may also enter a rough thought, draft, previous drafts, writing samples, and custom instructions.</p>
          <p>Account data includes your Clerk user identifier and email, preferences such as tone, length, and whether automatic drafting is enabled, a saved voice profile and custom guidance, and daily generation and refinement counts. The extension stores its session token, settings, and Voice Studio samples in Chrome local storage.</p>
          <p>If you rate a reply, we store the rating with its output identifier and any reasons or comment you choose to add. Reply Memory stores writing preferences you add and preferences learned from repeated style ratings after you enable it.</p>
        </>
      ),
    },
    {
      id: "use",
      title: "How we use data",
      body: <p>Post context and your input are used to generate or refine a reply. Writing samples are analyzed to create a voice profile. Preferences and profile information support syncing between the dashboard and extension. Usage counts enforce configured daily limits. We use aggregated reply ratings to assess drafting quality. Reply Memory applies relevant writing preferences when you enable it. You review and post replies to X yourself.</p>,
    },
    {
      id: "processors",
      title: "Third-party processors",
      body: (
        <>
          <p>Clerk handles authentication. Cloudflare Workers runs the API and Cloudflare D1 stores account records, preferences, voice profiles, and usage counters. Generation and refinement text, post context, and an optional image URL are sent from the API to Groq; NVIDIA may receive those inputs as a fallback. When Reply Memory is enabled, those providers may receive relevant saved writing preferences as part of a drafting request. Voice Studio sends samples and notes to NVIDIA to synthesize a profile. If you choose to include Reply Memory in that run, NVIDIA also receives your enabled preferences. The saved profile may reflect those preferences until you edit or rebuild it. Fontshare delivers the website fonts and receives ordinary browser request metadata. X/Twitter and its media host provide the page and public media displayed in your browser.</p>
          <p>OneReply does not sell your personal data and does not use your prompts, writing samples, or generated replies to train our own models. Dodo Payments handles checkout, subscriptions, invoices, and billing management. OneReply stores customer identifiers, subscription status and dates, checkout attempts, and verified webhook payloads to operate billing; card details are entered directly with the payment provider. Optional Umami analytics records configured page visits and allowlisted product events while excluding authentication and admin pages and omitting query strings from page URLs. Langfuse provides operational monitoring and debugging. Traces may include prompts, post and media context, generated replies, account and session identifiers, feedback comments, provider and model details, timing, and token counts. Langfuse processes and retains these traces under its service terms.</p>
        </>
      ),
    },
    {
      id: "retention",
      title: "Retention",
      body: <p>API routes do not store generated prompts, post text, or drafts in D1. Saved voice profiles, guidance, preferences, account identifiers, and usage counts remain in D1 until you delete your account. Chrome local storage retains extension settings and voice samples on your device until you clear them or remove the extension. We remove optional feedback comments 90 days after the last update to that rating. Ratings and reasons remain until you remove the rating or the associated usage record is deleted. Third-party infrastructure and AI providers retain operational logs according to their respective service policies.</p>,
    },
    {
      id: "delete-export",
      title: "Deletion and export",
      body: (
        <>
          <p>You can export your OneReply database records, preferences, saved voice profile, reply feedback, Reply Memory, and usage history as JSON from the Dashboard at any time. Account deletion immediately revokes OneReply access and initiates a cleanup workflow that cancels associated subscriptions, removes saved preferences, voice profiles, Reply Memory, feedback, and usage records, and deletes your Clerk identity. If a connected extension receives the dashboard’s clear request, it clears local storage; otherwise you can clear OneReply data from Chrome separately.</p>
          <p>In extension account settings, you can edit or remove saved writing preferences, clear Reply Memory, or turn it off to pause both learning and personalization. You can remove ratings on individual outputs.</p>
          <p>If provider cleanup fails or a checkout is unresolved, the deletion request remains queued for automatic retry. A minimal deleted-account record is retained solely to prevent late webhook events from restoring access, and billing/webhook records may be retained as required for tax, accounting, and fraud-prevention compliance.</p>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: <p>Account and drafting API routes require authenticated sessions, validate request payloads, and communicate over HTTPS/TLS. We apply access controls and least-privilege principles across our infrastructure, though no method of electronic transmission or storage is completely immune to risk.</p>,
    },
    {
      id: "children",
      title: "Children",
      body: <p>OneReply is not intended for children under 13 years of age (or the applicable minimum age in your jurisdiction), and we do not knowingly collect personal information from children.</p>,
    },
    {
      id: "changes",
      title: "Changes",
      body: <p>We may update this privacy notice as the product evolves. The “Last updated” date at the top of this page reflects the most recent revision, and material changes will be communicated through the website or your account email.</p>,
    },
    {
      id: "contact",
      title: "Contact",
      body: <p>If you have questions about this privacy notice or your data, please reach out via our <a className="text-[var(--accent)] underline" href="/contact">contact page</a>.</p>,
    },
    {
      id: "limited-use",
      title: "Chrome Web Store Limited Use",
      body: (
        <>
          <p>“The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.”</p>
          <p>OneReply does not sell user data or use it for advertising. We transfer user data to service providers only as needed to provide the reply-drafting purpose described above.</p>
        </>
      ),
    },
  ];
  return <LegalLayout title="Privacy notice" description="How OneReply collects, uses, and protects your data across the web app and browser extension." sections={sections} />;
}
