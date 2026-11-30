export function GET() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const summary = `# OneReply\n\nOneReply is a Chrome extension that reads context from an open X post and helps draft a reply in a side panel. People review and decide whether to post drafts.\n\n## Key pages\n- Home: ${base}/\n- Help: ${base}/help\n- Privacy draft: ${base}/privacy\n- Terms draft: ${base}/terms\n- OneReply vs ChatGPT: ${base}/vs/chatgpt\n- About: ${base}/about\n\nProduct and policy details are subject to confirmation; legal pages are drafts.\n`;
  return new Response(summary, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
