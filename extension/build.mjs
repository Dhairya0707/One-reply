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
await build({
  entryPoints: ["service-worker.js"],
  bundle: true,
  format: "esm",
  outfile: "dist/service-worker.js",
  define: {
    __GEMINI_API_KEY__: JSON.stringify(env.GEMINI_API_KEY || ""),
    __GEMINI_PROFILE_MODEL__: JSON.stringify(
      env.GEMINI_PROFILE_MODEL || "gemini-3.6-flash",
    ),
    __GEMINI_REPLY_MODEL__: JSON.stringify(
      env.GEMINI_REPLY_MODEL || "gemini-3.5-flash-lite",
    ),
  },
});
await build({
  entryPoints: ["content.js"],
  bundle: true,
  format: "iife",
  outfile: "dist/content.js",
});
console.log(
  env.GEMINI_API_KEY
    ? `Built with GEMINI_PROFILE_MODEL=${env.GEMINI_PROFILE_MODEL || "gemini-3.6-flash"} and GEMINI_REPLY_MODEL=${env.GEMINI_REPLY_MODEL || "gemini-3.5-flash-lite"}.`
    : "Built without an API key. Add GEMINI_API_KEY to .env and rebuild.",
);
