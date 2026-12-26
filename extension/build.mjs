import { readFile, writeFile, mkdir, copyFile, mkdtemp, rename, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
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
const store = process.argv.includes("--store");
if (store) await mkdir("release", { recursive: true });
const root = store ? await mkdtemp("release/build-") : ".";
await mkdir(resolve(root, "dist"), { recursive: true });
const apiTarget = store ? "https://api.onereply.cc.cd" : env.API_BASE_URL || "http://localhost:8787";
const webTarget = store ? "https://onereply.cc.cd" : env.WEB_APP_URL || "http://localhost:3000";
const apiOriginPattern = `${new URL(apiTarget).origin}/*`;
const webOriginPattern = `${new URL(webTarget).origin}/*`;
const webOrigin = new URL(webTarget).origin;
const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
manifest.host_permissions = [
  "https://x.com/*",
  "https://twitter.com/*",
  apiOriginPattern,
  webOriginPattern,
];
manifest.content_scripts[0].matches = [
  "https://x.com/*",
  "https://twitter.com/*",
  webOriginPattern,
];
await writeFile(resolve(root, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
const panelHtml = await readFile("sidepanel.html", "utf8");
await writeFile(
  resolve(root, "sidepanel.html"),
  (store ? panelHtml.replace(/<link\b[^>]*href="https:\/\/[^>]+>/gi, "") : panelHtml).replace(
    /(<meta name="onereply-web-app-url" content=")[^"]*(")/,
    `$1${webTarget}$2`,
  ),
);
await build({
  entryPoints: ["service-worker.js"],
  bundle: true,
  format: "esm",
  outfile: resolve(root, "dist/service-worker.js"),
  minifySyntax: store,
  define: {
    __API_BASE_URL__: JSON.stringify(apiTarget),
    __WEB_APP_ORIGIN__: JSON.stringify(webOrigin),
  },
});
await build({
  entryPoints: ["content.js"],
  bundle: true,
  format: "iife",
  outfile: resolve(root, "dist/content.js"),
});
if (store) {
  await build({ entryPoints: ["sidepanel.js"], bundle: true, format: "esm", outfile: resolve(root, "sidepanel.js") });
  await mkdir(resolve(root, "icons"));
  await mkdir(resolve(root, "assets"), { recursive: true });
  for (const file of ["sidepanel.css", "icons/icon.svg", "assets/reply-sky.webp", ...Object.values(manifest.icons)]) {
    await copyFile(file, resolve(root, file));
  }
  const archive = resolve("release", `OneReply-${manifest.version}.zip`);
  execFileSync("zip", ["-Xqr", resolve(root + ".zip"), "."], { cwd: root });
  await rename(root + ".zip", archive);
  await rm(root, { recursive: true });
  console.log(archive);
}
console.log(`Built successfully targeting backend API: ${apiTarget}.`);
