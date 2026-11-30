import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/blog", "Writing notes | OneReply", "Articles and notes from OneReply.");
export default function BlogIndex() { return <InfoPage title="Writing notes" intro="Short notes about writing replies and building OneReply." ><article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"><p className="text-xs uppercase tracking-wider text-[var(--accent)]">Draft stub · topic awaiting approval</p><h2 className="mt-2 text-heading text-xl text-[var(--fg)]"><Link href="/blog/draft-stub">A note from OneReply</Link></h2><p className="mt-2">No article has been approved for publication yet.</p></article></InfoPage>; }
