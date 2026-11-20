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
    __GROQ_API_KEY__: JSON.stringify(env.GROQ_API_KEY || env.GROQ_KEY || ""),
    __GROQ_MODEL__: JSON.stringify(env.GROQ_MODEL || "qwen/qwen3.8-27b"),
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
const activeProvider = (env.GROQ_API_KEY || env.GROQ_KEY)
  ? `GROQ (${env.GROQ_MODEL || "qwen/qwen3.8-27b"})`
  : env.NVIDIA_API_KEY
    ? `NVIDIA (${env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"})`
    : "No API Key configured";

console.log(`Built successfully with active provider: ${activeProvider}.`);
