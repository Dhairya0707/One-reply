import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/help",
  "Help center | OneReply",
  "Install, set up Voice Studio, and troubleshoot the OneReply Chrome extension."
);

export default function HelpPage() {
  return (
    <InfoPage
      title="Help center"
      accentWord="center"
      breadcrumb="Help"
      intro="Install the Chrome extension, set up Voice Studio, and fix common issues."
    >
      <section className="space-y-3 border-b border-[#eaf0f5] pb-8">
        <h2>Install OneReply</h2>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>
            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Add OneReply from the Chrome Web Store
            </a>
            .
          </li>
          <li>
            Open a post on x.com or twitter.com, then click the OneReply toolbar icon to open the side panel. The side panel is built for desktop Chrome.
          </li>
          <li>
            Sign in on the OneReply website and open your{" "}
            <Link href="/dashboard">Dashboard</Link> once while the extension is installed. The dashboard pairs your session with the side panel automatically.
          </li>
          <li>
            Review the draft, adjust it if needed, and choose whether to insert it into the reply composer. OneReply never posts for you.
          </li>
        </ol>
      </section>

      <section className="space-y-3 border-b border-[#eaf0f5] pb-8">
        <h2>Draft when you open a post</h2>
        <p>
          In the side panel settings or your Dashboard reply settings, turn on{" "}
          <strong>Draft when I open a post</strong> to start a draft automatically when you open a new X post. This is off by default. OneReply only prepares the draft; you still decide whether to insert or post it.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#eaf0f5] pb-8">
        <h2>Set up Voice Studio</h2>
        <p>
          A personal Voice Studio profile is included in both Free and Creator plans.
        </p>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>
            Open the OneReply side panel and select <strong>Voice</strong>.
          </li>
          <li>
            Open your own X profile on the <strong>Posts</strong> tab and choose{" "}
            <strong>Scan posts</strong> (up to 40 posts).
          </li>
          <li>
            Switch to your <strong>Replies</strong> tab and choose{" "}
            <strong>Scan replies</strong> (up to 50 replies).
          </li>
          <li>
            Remove any individual sample you do not want included, or use{" "}
            <strong>Clear</strong> to reset a track.
          </li>
          <li>
            Choose <strong>Synthesize voice profile</strong>. Your profile is saved in Chrome local storage and synced to your OneReply account when signed in.
          </li>
          <li>
            Edit the profile and add up to 400 characters of custom writing notes in the panel or in your Dashboard.
          </li>
        </ol>
        <p>
          Clearing scanned samples does not delete a profile already saved to your account. Remove a saved profile from the Dashboard or use account deletion. See the{" "}
          <Link href="/privacy">privacy notice</Link> for storage details.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#eaf0f5] pb-8">
        <h2>Keyboard shortcuts</h2>
        <div className="subpage-table-wrap">
          <table className="subpage-table">
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Mac</th>
                <th scope="col">Windows / Linux</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Insert draft into X reply composer</td>
                <td><kbd>⌘ Enter</kbd></td>
                <td><kbd>Ctrl Enter</kbd></td>
              </tr>
              <tr>
                <td>Undo draft revision</td>
                <td><kbd>⌘ Z</kbd></td>
                <td><kbd>Ctrl Z</kbd></td>
              </tr>
              <tr>
                <td>Redo draft revision</td>
                <td><kbd>⇧⌘ Z</kbd></td>
                <td><kbd>Ctrl Y</kbd></td>
              </tr>
              <tr>
                <td>Apply angle / add line in take field</td>
                <td><kbd>Enter</kbd> / <kbd>⇧ Enter</kbd></td>
                <td><kbd>Enter</kbd> / <kbd>⇧ Enter</kbd></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3 border-b border-[#eaf0f5] pb-8">
        <h2>Troubleshooting</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>If a post is not detected, reload the X tab and open a single post page.</li>
          <li>If drafting fails, check your connection and sign-in state, then try again.</li>
          <li>If the side panel looks stale, close and reopen it.</li>
          <li>If account sync fails, open your Dashboard and sign in again.</li>
        </ul>
      </section>

      <p>
        Still stuck? Send a note through the{" "}
        <Link href="/contact">contact page</Link>.
      </p>
    </InfoPage>
  );
}
