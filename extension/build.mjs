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
    __NVIDIA_API_KEY__: JSON.stringify(env.NVIDIA_API_KEY || ""),
    __NVIDIA_MODEL__: JSON.stringify(
      env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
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
  env.NVIDIA_API_KEY
    ? `Built with NVIDIA_MODEL=${env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"}.`
    : "Built without an API key. Add NVIDIA_API_KEY to .env and rebuild.",
);
