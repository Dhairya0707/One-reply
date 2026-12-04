import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/help",
  "Help | OneReply",
  "Install and troubleshoot the OneReply Chrome extension."
);

const storeListing = process.env.NEXT_PUBLIC_CHROME_WEB_STORE_URL;
const validStoreListing = (() => {
  if (!storeListing) return null;
  try {
    const url = new URL(storeListing);
    return url.protocol === "https:" && ["chromewebstore.google.com", "chrome.google.com"].includes(url.hostname) ? url.toString() : null;
  } catch { return null; }
})();

export default function HelpPage() {
  return (
    <InfoPage
      title="OneReply help"
      intro="Install the Chrome extension, set up Voice Studio, and get back to drafting."
    >
      <section>
        <h2 className="text-heading text-lg text-[var(--fg)]">Install OneReply</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li>
            {validStoreListing ? (
              <a className="text-[var(--accent)] underline" href={validStoreListing}>Install OneReply from the Chrome Web Store</a>
            ) : (
              <span role="status">The Chrome Web Store listing is pending publication.</span>
            )}
          </li>
          <li>
            Open a post on x.com or twitter.com. Click the OneReply toolbar button
            to open the side panel. The content script runs on both domains; the
            panel is designed for desktop Chrome.
          </li>
          <li>
            Sign in on the OneReply website, then open the dashboard once while
            the extension is installed. The dashboard sends an extension session
            token to the panel.
          </li>
          <li>
            Review the draft, then choose whether to insert it into the reply
            composer. OneReply does not post for you.
          </li>
        </ol>
      </section>

      <section>
        <h2 className="text-heading text-lg text-[var(--fg)]">Automatic drafting</h2>
        <p className="mt-2">
          In the side panel account menu, turn on <strong>Auto-generate on open</strong>
          {" "}to start a draft when a newly opened X post is detected. It is off by
          default. OneReply only prepares the draft; you review and choose whether
          to insert or post it.
        </p>
      </section>

      <section>
        <h2 className="text-heading text-lg text-[var(--fg)]">Set up Voice Studio</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li>
            Open the OneReply side panel and choose <strong>Voice</strong>.
          </li>
          <li>
            Open your own X profile in the active tab, on the <strong>Posts</strong>{" "}
            tab, and choose <strong>Scan posts</strong> (up to 40 posts).
          </li>
          <li>
            Switch your profile to the <strong>Replies</strong> tab and choose{" "}
            <strong>Scan replies</strong> (up to 50 replies).
          </li>
          <li>
            Remove individual samples with each sample&apos;s remove control, or
            use <strong>Clear</strong> to remove all saved posts or all saved
            replies for that track.
          </li>
          <li>
            Choose <strong>Synthesize voice profile</strong>. This sends the
            selected samples to the OneReply API and its AI providers to produce
            a Markdown profile. The profile is saved in Chrome local storage and,
            when you are signed in, synced to your OneReply account.
          </li>
          <li>
            Edit the profile and add up to 400 characters of custom instructions
            in the panel, or edit the saved profile and guidance in the
            dashboard&apos;s Voice Studio.
          </li>
        </ol>
        <p className="mt-3">
          Clearing scanned samples does not delete a profile already saved to
          your account. Clear that profile in the dashboard or use the
          dashboard&apos;s account deletion control. See the{" "}
          <a className="text-[var(--accent)] underline" href="/privacy">
            privacy notice
          </a>{" "}
          for where samples and profiles are stored.
        </p>
      </section>

      <section>
        <h2 className="text-heading text-lg text-[var(--fg)]">Shortcuts</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>
            <kbd>⌘ Enter</kbd> on Mac or <kbd>Ctrl Enter</kbd> on Windows/Linux
            inserts the current draft into X&apos;s reply composer.
          </li>
          <li>
            <kbd>⌘ Z</kbd> / <kbd>Ctrl Z</kbd> undoes a draft revision;{" "}
            <kbd>⇧⌘ Z</kbd> or <kbd>Ctrl Y</kbd> redoes it.
          </li>
          <li>
            In the optional angle field, <kbd>Enter</kbd> applies the angle and{" "}
            <kbd>⇧ Enter</kbd> adds a line.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-heading text-lg text-[var(--fg)]">Troubleshooting</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>If a post is not detected, reload the X tab and open a single post page.</li>
          <li>If drafting fails, check your connection and sign-in state, then try again.</li>
          <li>If the side panel is stale, close and reopen it.</li>
          <li>If account sync fails, open the dashboard and sign in again.</li>
        </ul>
      </section>

      <p>
        Report a bug or send feedback from the{" "}
        <a className="text-[var(--accent)] underline" href="/contact">
          contact page
        </a>
        .
      </p>
    </InfoPage>
  );
}
