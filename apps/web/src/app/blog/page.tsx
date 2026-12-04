import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";
export const metadata = siteMetadata("/blog", "Writing notes | OneReply", "Articles and notes from OneReply.");
export default function BlogIndex() { return <InfoPage title="Writing notes" intro="Short notes about writing replies and building OneReply." ><p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--muted-foreground)]">No articles have been published yet. New writing will appear here after review.</p></InfoPage>; }
