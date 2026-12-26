import { getSiteUrl } from "@/lib/site-url";

export function GET() {
  const base = getSiteUrl();
  const summary = `# OneReply

OneReply is a Chrome extension that reads context from an open X post and helps draft a reply in a side panel, plus an inline reply toolbar inside X's reply composer. People review, edit, and decide whether to post drafts. OneReply never auto-posts.

## Plans
- Free ($0/month): 20 replies per UTC day, Chrome side panel and inline reply tools, personal Voice Studio profile, text posts and thread context.
- Creator ($4.99/month): 500 replies per UTC day, image and screenshot context (video soon), full Voice Studio and high-volume refinements, priority support and early feature access.
- Legend (Coming soon): Future high-volume plan with higher daily limits, multiple personal voice profiles, and flagship model access.

## Key pages
- Home: ${base}/
- Chrome Web Store: https://chromewebstore.google.com/detail/onereply/klanimijaaacdfjflcplimpjocldiaoo
- How OneReply Works (Visual Guide): ${base}/blog/how-to-use-onereply
- Complete Guide to OneReply: ${base}/blog/complete-guide-to-onereply
- Blog: ${base}/blog
- Help center: ${base}/help
- Privacy notice: ${base}/privacy
- Terms of service: ${base}/terms
- Cancellation and refunds: ${base}/refund
- Security: ${base}/security
- OneReply vs ChatGPT: ${base}/vs/chatgpt
- About: ${base}/about
- Changelog: ${base}/changelog
- Contact: ${base}/contact
`;
  return new Response(summary, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
