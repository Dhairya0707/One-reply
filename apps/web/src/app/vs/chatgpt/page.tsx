import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IconBrandChrome } from "@tabler/icons-react";
import { DaylightShell } from "@/components/DaylightShell";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/vs/chatgpt",
  "OneReply vs ChatGPT: compare reply workflows | OneReply",
  "Compare OneReply and ChatGPT for drafting replies on X, from conversation context and editing to privacy and posting."
);

const ROWS = [
  {
    aspect: "Where you work",
    onereply: "Chrome side panel and inline tools right beside the X post.",
    chatgpt: "Separate tab or app; you copy and paste posts and replies back and forth.",
  },
  {
    aspect: "Thread context",
    onereply: "Reads the open post, quoted post, and nearby thread replies automatically.",
    chatgpt: "Depends on what you paste or upload into the prompt.",
  },
  {
    aspect: "Voice consistency",
    onereply: "Personal Voice Studio profile built from your own X posts and replies, included on Free.",
    chatgpt: "Custom instructions or manual style reminders per conversation.",
  },
  {
    aspect: "Best suited to",
    onereply: "Drafting and refining replies on X quickly without leaving the feed.",
    chatgpt: "General research, long-form writing, coding, and brainstorming across many tasks.",
  },
  {
    aspect: "Final decision",
    onereply: "You review, edit, and choose whether to insert and post.",
    chatgpt: "You review, copy, paste, and post.",
  },
] as const;

export default function ComparisonPage() {
  return (
    <DaylightShell showFooterCta={true}>
      <div className="subpage-wrap">
        <div className="max-w-[820px]">
          <header className="subpage-header">
            <nav aria-label="Breadcrumb" className="subpage-breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#112739] font-medium">Compare</span>
            </nav>

            <h1>
              OneReply vs <em>ChatGPT</em> for X replies
            </h1>
            <p className="subpage-lead">
              OneReply keeps reply drafting beside your X conversation. ChatGPT is a general assistant for writing and research across many tasks. The right choice depends on how often you reply on X.
            </p>
            <p className="subpage-meta">
              OneReply publishes this comparison. Features and pricing can change; check current details before deciding.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/#demo" className="ink-btn">
                <IconBrandChrome size={18} aria-hidden />
                <span>Try the live example</span>
              </Link>
              <Link
                href="/blog/onereply-vs-chatgpt-twitter-replies"
                className="paper-btn"
              >
                <span>Read the full guide</span>
                <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </header>

          <section className="mt-10 space-y-6 subpage-prose">
            <h2>Side-by-side workflow comparison</h2>
            <div className="subpage-table-wrap">
              <table className="subpage-table">
                <thead>
                  <tr>
                    <th scope="col">Consideration</th>
                    <th scope="col">OneReply</th>
                    <th scope="col">ChatGPT</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => (
                    <tr key={row.aspect}>
                      <td className="font-semibold text-[#112739]">
                        {row.aspect}
                      </td>
                      <td>{row.onereply}</td>
                      <td>{row.chatgpt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2>How to test both yourself</h2>
            <p>
              Pick one public post on X and write down the point you want to make. Draft a reply in both tools, then compare how much context you had to paste, whether your actual point survived the draft, and how much editing it took before you felt good posting it.
            </p>
            <p className="text-[14.5px] text-[#465d70]">
              Both tools can produce drafts that need corrections. Always verify facts and edit for the conversation before posting.
            </p>
          </section>
        </div>
      </div>
    </DaylightShell>
  );
}
