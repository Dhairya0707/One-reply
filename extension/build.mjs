import { readFile, writeFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

const env = Object.fromEntries(
  (await readFile(new URL(".env", import.meta.url), "utf8").catch(() => ""))
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return index < 0
        ? [line.trim(), ""]
        : [
            line.slice(0, index).trim(),
            line
              .slice(index + 1)
              .trim()
              .replace(/^['"]|['"]$/g, ""),
          ];
    }),
);
await mkdir("dist", { recursive: true });
const apiTarget = env.API_BASE_URL || "http://localhost:8787";
const webTarget = env.WEB_APP_URL || "http://localhost:3000";
const apiOriginPattern = `${new URL(apiTarget).origin}/*`;
const webOriginPattern = `${new URL(webTarget).origin}/*`;
const webOrigin = new URL(webTarget).origin;
const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
manifest.host_permissions = [
  "https://x.com/*",
  "https://twitter.com/*",
  "https://*.twimg.com/*",
  apiOriginPattern,
  webOriginPattern,
];
manifest.content_scripts[0].matches = [
  "https://x.com/*",
  "https://twitter.com/*",
  webOriginPattern,
];
await writeFile("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
const panelHtml = await readFile("sidepanel.html", "utf8");
await writeFile(
  "sidepanel.html",
  panelHtml.replace(
    /(<meta name="onereply-web-app-url" content=")[^"]*(")/,
    `$1${webTarget}$2`,
  ),
);
await build({
  entryPoints: ["service-worker.js"],
  bundle: true,
  format: "esm",
  outfile: "dist/service-worker.js",
  define: {
    __API_BASE_URL__: JSON.stringify(apiTarget),
    __WEB_APP_ORIGIN__: JSON.stringify(webOrigin),
  },
});
await build({
  entryPoints: ["content.js"],
  bundle: true,
  format: "iife",
  outfile: "dist/content.js",
});
console.log(`Built successfully targeting backend API: ${apiTarget}.`);
