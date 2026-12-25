// node --env-file=.dev.vars scripts/benchmark-media.mjs [rounds]
// Synthetic fixtures only. Calls are billable. No retries or production traffic.
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { callGemini } from "../src/providers/gemini.ts";
import { callNvidia } from "../src/providers/nvidia.ts";

const rounds = Number(process.argv[2] ?? 1);
if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) throw new Error("Choose 1–10 rounds");
const { GEMINI_API_KEY, NVIDIA_API_KEY } = process.env;
const active = new Set();
if (GEMINI_API_KEY) active.add("gemini");
if (NVIDIA_API_KEY) active.add("nvidia");
if (!active.size) throw new Error("No provider keys configured");
const fixtures = {
  text: { post:"Cut deploy time from 15 minutes to 90 seconds. Mention the new time in seconds.", check:/90|ninety/i },
  image: { post:"Trying a new background. Mention its exact color.", check:/green/i },
  video: { post:"Testing a transition. Mention both colors in order.", check:/red.*blue/i },
  url: { post:"A walk outside. Mention one visible object.", imageUrl:"https://assets.ngc.nvidia.com/products/api-catalog/phi-3-5-vision/example1b.jpg" }
};
for (const video of [false,true]) {
  const bytes = execFileSync("ffmpeg", ["-loglevel","error","-f","lavfi","-i",
    video ? "color=red:s=320x240:d=2[a];color=blue:s=320x240:d=2[b];[a][b]concat=n=2:v=1:a=0" : "color=green:s=320x240",
    ...(video ? ["-c:v","libx264","-movflags","frag_keyframe+empty_moov","-f","mp4"] : ["-frames:v","1","-c:v","png","-f","image2pipe"]), "pipe:1"]);
  const url = "data:" + (video ? "video/mp4" : "image/png") + ";base64," + bytes.toString("base64");
  if (video) fixtures.video.videoUrl = url;
  else fixtures.image.imageUrl = url;
}
const rows = [];
async function probe(provider, kind) {
  const { post, imageUrl, videoUrl, check } = fixtures[kind];
  const prompt = "Write one casual X reply under 180 characters. Return only REPLY: followed by the draft. Post: " + post;
  const start = performance.now();
  const row = { at:new Date().toISOString(), provider, kind };
  try {
    const result = provider === "gemini"
      ? await callGemini(GEMINI_API_KEY, prompt, imageUrl ? [imageUrl] : [], videoUrl ?? null, AbortSignal.timeout(20000))
      : await callNvidia(NVIDIA_API_KEY, { prompt, imageUrl, videoUrl, retries:0, maxTokens:2048, reasoningBudget:512, timeoutMs:20000 });
    row.reply = result.text.slice(0,220);
    row.status = !/^REPLY: .{1,180}$/u.test(result.text) ? "format" : check && !check.test(result.text) ? "content" : "ok";
  } catch (e) {
    row.status = /content safety screening is temporarily unavailable/i.test(e.message) ? "screening_503"
      : e.status ? "HTTP_"+e.status : e.finishReason ?? e.cause?.code ?? e.name;
    if ([401,403,404,429].includes(e.status)) active.delete(provider);
  }
  row.ms = Math.round(performance.now()-start);
  rows.push(row);
  console.log(JSON.stringify(row));
}
for (let i=0; i<rounds*4 && active.size; i++) {
  const start = performance.now();
  await Promise.all([...active].map(provider=>probe(provider,Object.keys(fixtures)[i%4])));
  if (active.size && i+1<rounds*4) await sleep(Math.max(0,13000-(performance.now()-start)));
}
for (const provider of new Set(rows.map(r=>r.provider))) {
  for (const kind of [...Object.keys(fixtures),"all"]) {
    const sample = rows.filter(r=>r.provider===provider && (kind==="all" || r.kind===kind));
    const times = sample.filter(r=>r.status==="ok").map(r=>r.ms).sort((a,b)=>a-b);
    const percentile = p=>times[Math.ceil(times.length*p)-1] ?? null;
    console.log(JSON.stringify({provider,kind,total:sample.length,ok:times.length,within8s:times.filter(t=>t<=8000).length,medianMs:percentile(.5),p95Ms:percentile(.95)}));
  }
}
