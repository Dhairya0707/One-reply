import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WhyOneReplySection } from "@/components/WhyOneReplySection";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/vs/chatgpt", "OneReply vs ChatGPT | OneReply", "See how OneReply drafts replies from X context in a browser side panel.");
export default function ComparisonPage() { return <div className="relative z-10 min-h-screen flex flex-col"><Navbar/><main className="flex-1 pt-20"><header className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-12"><h1 className="text-title text-4xl text-[var(--fg)]">OneReply vs ChatGPT</h1><p className="mt-3 max-w-2xl text-[var(--muted-foreground)]">OneReply keeps drafting beside the open X post, using available thread context and your saved preferences.</p></header><WhyOneReplySection/></main><Footer/></div>; }
