import { getSiteUrl } from "@/lib/site-url";
export function GET() {
  const base = getSiteUrl();
  const summary = `# OneReply\n\nOneReply is a Chrome extension that reads context from an open X post and helps draft a reply in a side panel, plus an inline Enhance My Draft bar inside X's reply composer. People review, edit, and decide whether to post drafts. OneReply never auto-posts.\n\n## Key pages\n- Home: ${base}/\n- Chrome Web Store: https://chromewebstore.google.com/detail/onereply/klanimijaaacdfjflcplimpjocldiaoo\n- How OneReply Works (Visual Guide): ${base}/blog/how-to-use-onereply\n- Complete Guide to OneReply: ${base}/blog/complete-guide-to-onereply\n- Blog: ${base}/blog\n- Help: ${base}/help\n- Privacy notice: ${base}/privacy\n- Terms: ${base}/terms\n- OneReply vs ChatGPT: ${base}/vs/chatgpt\n- About: ${base}/about\n\nProduct and policy details are subject to confirmation; legal pages are drafts.\n`;
  return new Response(summary, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
