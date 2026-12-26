import { InfoPage } from "@/components/InfoPage";
import { siteMetadata } from "@/lib/site-metadata";

export const metadata = siteMetadata(
  "/changelog",
  "Changelog | OneReply",
  "OneReply product updates, as they ship."
);

const ENTRIES = [
  {
    date: "2026-12-26",
    label: "December 26, 2026",
    title: "Daylight website, dashboard, and plan updates",
    items: [
      "Redesigned the public site and signed-in dashboard around a calmer, flatter light workspace.",
      "Included personal Voice Studio profiles and inline reply tools in the Free plan (20 replies per UTC day).",
      "Updated Creator ($4.99/month) with 500 replies per UTC day, image and screenshot context, and priority support.",
      "Unified legal, help, contact, and comparison pages under the same layout and typography.",
    ],
  },
  {
    date: "2026-11-30",
    label: "November 30, 2026",
    title: "Interactive reply demo and FAQ",
    items: [
      "Added a live thread example on the homepage showing how a rough take carries into a draft.",
      "Refined comparison copy, pricing presentation, FAQ, and footer navigation.",
    ],
  },
  {
    date: "2026-11-20",
    label: "November 20, 2026",
    title: "Cloud API and account sync",
    items: [
      "Moved generation requests to the Cloudflare Workers API.",
      "Added account, reply preference, and Voice Studio profile sync between the web dashboard and Chrome extension.",
    ],
  },
] as const;

export default function ChangelogPage() {
  return (
    <InfoPage
      title="Product changelog"
      accentWord="changelog"
      breadcrumb="Changelog"
      intro="Product updates across the Chrome extension, web dashboard, and API."
    >
      <div className="space-y-8">
        {ENTRIES.map((entry) => (
          <article
            key={entry.date}
            className="border-b border-[#eaf0f5] pb-8 last:border-b-0 last:pb-0"
          >
            <time
              dateTime={entry.date}
              className="font-mono text-[13px] font-medium text-[#1657a5]"
            >
              {entry.label}
            </time>
            <h2 className="mt-2">{entry.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {entry.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </InfoPage>
  );
}
