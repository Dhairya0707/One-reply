const origin = (process.env.SEO_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const url = `${origin}/sitemap.xml`;
const response = await fetch(url);
if (!response.ok) throw new Error(`Sitemap returned ${response.status}: ${url}`);
const xml = await response.text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!urls.length) throw new Error("Sitemap contains no <loc> URLs.");
const invalid = urls.filter((value) => {
  try { return new URL(value).origin !== origin; } catch { return true; }
});
if (invalid.length) throw new Error(`Sitemap has invalid or off-origin URLs:\n${invalid.join("\n")}`);
console.log(`Sitemap check passed: ${urls.length} same-origin URLs at ${url}`);
