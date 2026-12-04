const origin = (process.env.SEO_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const queue = [new URL("/", origin)];
const visited = new Set();
const failures = [];

while (queue.length && visited.size < 300) {
  const page = queue.shift();
  if (visited.has(page.href)) continue;
  visited.add(page.href);
  let response;
  try { response = await fetch(page); } catch (error) {
    failures.push(`${page.href}: ${error.message}`);
    continue;
  }
  if (!response.ok) {
    failures.push(`${page.href}: HTTP ${response.status}`);
    continue;
  }
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) continue;
  const html = await response.text();
  for (const match of html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    try {
      const target = new URL(match[1], page);
      if (target.origin === origin && !target.hash && !target.pathname.startsWith("/_next/")) queue.push(target);
    } catch { /* Ignore non-URL attributes. */ }
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Link check passed: crawled ${visited.size} same-origin pages.`);
}
