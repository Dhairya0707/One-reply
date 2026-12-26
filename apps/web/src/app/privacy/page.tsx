import { siteMetadata } from "@/lib/site-metadata";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata = siteMetadata(
  "/privacy",
  "Privacy notice | OneReply",
  "How OneReply collects, uses, and protects your data across the web app and Chrome extension."
);

export default function PrivacyPage() {
  const sections = [
    {
      id: "collected",
      title: "Data collected",
      body: (
        <>
          <p>
            When you use the extension on an open X or Twitter page, it reads the active post’s text, author and handle, URL, link or card details, image alt text and image URL, quoted or parent context, and up to 5 thread replies. If you run a Voice Studio scan on your profile, it reads your own posts and replies for samples (the interface caps these at 40 posts and 50 replies). You may also enter a rough thought, draft, previous drafts, writing samples, and custom instructions.
          </p>
          <p>
            Account data includes your Clerk user identifier and email, preferences such as tone, length, and whether automatic drafting is enabled, a saved voice profile and custom guidance, and daily generation and refinement counts. The extension stores its session token, settings, and Voice Studio samples in Chrome local storage.
          </p>
          <p>
            If you rate a reply, we store the rating with its output identifier and any reasons or comment you choose to add. Reply Memory is paused. Previously saved writing preferences remain stored until removed.
          </p>
        </>
      ),
    },
    {
      id: "use",
      title: "How we use data",
      body: (
        <p>
          Post context and your input are used to generate or refine a reply. Writing samples are analyzed to create a voice profile. Preferences and profile information keep your dashboard and extension in sync. Usage counts enforce daily plan limits. We use aggregated reply ratings to assess drafting quality. While Reply Memory is paused, saved rules are not added to new prompts and ratings do not train new preferences. You review and post replies to X yourself.
        </p>
      ),
    },
    {
      id: "processors",
      title: "Third-party processors",
      body: (
        <>
          <p>
            Clerk handles authentication. Cloudflare Workers runs the API and Cloudflare D1 stores account records, preferences, voice profiles, and usage counters. Groq and Google Gemini process drafting requests, including post context, text, and optional images on supported plans. Voice Studio uses Gemini or Groq to analyze writing samples and notes. NVIDIA may process requests on deployments using the previous configuration. A saved voice profile may reflect earlier preferences until you edit or rebuild it. X/Twitter and its media host provide the page and public media displayed in your browser.
          </p>
          <p>
            OneReply does not sell your personal data and does not use your prompts, writing samples, or generated replies to train our own models. Dodo Payments handles checkout, subscriptions, invoices, and billing management. OneReply stores customer identifiers, subscription status and dates, checkout attempts, and verified webhook payloads to operate billing; card details are entered directly with the payment provider.
          </p>
          <p>
            Optional Umami analytics records configured page visits and allowlisted product events while excluding authentication and admin pages and omitting query strings from page URLs. Langfuse provides operational monitoring and debugging. Traces may include prompts, post and media context, generated replies, account and session identifiers, feedback comments, provider and model details, timing, and token counts. Langfuse processes and retains these traces under its service terms.
          </p>
        </>
      ),
    },
    {
      id: "retention",
      title: "Retention",
      body: (
        <p>
          API routes do not store generated prompts, post text, or drafts in D1. Saved voice profiles, guidance, preferences, account identifiers, and usage counts remain in D1 until you delete your account. Chrome local storage retains extension settings and voice samples on your device until you clear them or remove the extension. We remove optional feedback comments 90 days after the last update to that rating. Ratings and reasons remain until you remove the rating or the associated usage record is deleted. Third-party infrastructure and AI providers retain operational logs according to their service policies.
        </p>
      ),
    },
    {
      id: "delete-export",
      title: "Deletion and export",
      body: (
        <>
          <p>
            You can export your OneReply database records, preferences, saved voice profile, reply feedback, Reply Memory, and usage history as JSON from the Dashboard at any time. Account deletion immediately revokes OneReply access and starts a cleanup workflow that cancels associated subscriptions, removes saved preferences, voice profiles, Reply Memory, feedback, and usage records, and deletes your Clerk identity. If a connected extension receives the dashboard’s clear request, it clears local storage; otherwise you can clear OneReply data from Chrome separately.
          </p>
          <p>
            In extension account settings, you can edit or remove saved writing preferences, or clear Reply Memory. You can also remove ratings on individual outputs.
          </p>
          <p>
            If provider cleanup fails or a checkout is unresolved, the deletion request stays queued for automatic retry. A minimal deleted-account record is kept solely to prevent late webhook events from restoring access, and billing or webhook records may be retained as required for tax, accounting, and fraud-prevention compliance.
          </p>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: (
        <p>
          Account and drafting API routes require authenticated sessions, validate request payloads, and communicate over HTTPS/TLS. We apply access controls and least-privilege principles across our infrastructure, though no method of electronic transmission or storage is completely immune to risk. Read more on our{" "}
          <a href="/security">security page</a>.
        </p>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: (
        <p>
          OneReply is not intended for children under 13 years of age (or the applicable minimum age in your jurisdiction), and we do not knowingly collect personal information from children.
        </p>
      ),
    },
    {
      id: "changes",
      title: "Changes",
      body: (
        <p>
          We may update this privacy notice as the product changes. The “Last updated” date at the top of this page reflects the most recent revision, and material changes will be shared through the website or your account email.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact",
      body: (
        <p>
          If you have questions about this privacy notice or your data, reach out on our{" "}
          <a href="/contact">contact page</a>.
        </p>
      ),
    },
    {
      id: "limited-use",
      title: "Chrome Web Store Limited Use",
      body: (
        <>
          <p>
            “The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.”
          </p>
          <p>
            OneReply does not sell user data or use it for advertising. We transfer user data to service providers only as needed to provide the reply-drafting features described above.
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalLayout
      title="Privacy notice"
      accentWord="notice"
      description="How OneReply collects, uses, and protects your data across the web app and Chrome extension."
      sections={sections}
    />
  );
}
