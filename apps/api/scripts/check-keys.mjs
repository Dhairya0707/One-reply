// Run from apps/api with node scripts/check-keys.mjs. One live call per key/model.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { groqPool } from "../src/providers/groq.ts";
import { callGemini, geminiModel } from "../src/providers/gemini.ts";

const env = parseEnv(readFileSync(new URL("../.dev.vars", import.meta.url), "utf8"));
const keys = [env.GROQ_API_KEYS, env.GROQ_API_KEY].filter(Boolean).join(",")
  .split(",").map(k => k.trim()).filter(Boolean);
const prompt = "Reply with just the word OK.";
async function check(label, call) {
  const start = performance.now();
  try {
    const result = await call(AbortSignal.timeout(15000));
    if (!result.text.trim()) throw new Error();
    console.log(label, "OK", Math.round(performance.now() - start), "ms");
  } catch (error) {
    console.log(label, error.status ? "HTTP " + error.status : error.name === "TimeoutError" ? "Timeout" : "No usable reply");
    process.exitCode = 1;
  }
}
if (keys.length > 5 || new Set(keys).size !== keys.length) {
  throw new Error("Use up to five distinct Groq keys.");
}
if (!keys.length) console.log("Groq missing");
for (const [i,key] of keys.entries()) {
  groqPool.initialize(key);
  for (const model of [env.GROQ_MODEL || "qwen/qwen3.8-27b", "openai/gpt-oss-120b"]) {
    await check("Groq #" + (i+1) + " " + model, signal =>
      groqPool.call({prompt, signal, maxAttempts:1, maxTokens:256, reasoningEffort:"low"}, model));
  }
}
if (env.GEMINI_API_KEY) {
  await check(geminiModel, signal => callGemini(env.GEMINI_API_KEY, prompt, [], null, signal));
} else console.log("Gemini missing");
if (!keys.length || !env.GEMINI_API_KEY) process.exitCode = 1;
