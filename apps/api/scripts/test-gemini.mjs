// Run from apps/api with node --env-file=.dev.vars scripts/test-gemini.mjs
import { execFileSync } from "node:child_process";
const key = process.env.GEMINI_API_KEY;
if (!key) throw new Error("Set GEMINI_API_KEY");
import { callGemini } from "../src/providers/gemini.ts";
const prompt = "Write one casual X reply under 180 characters. Return only REPLY: followed by your draft. ";
for (const kind of ["text", "image", "video"]) {
  const text = prompt + (kind === "text" ? "Post: Finally cut our deploy time from 15 minutes to 90 seconds." :
    "Post: Trying a new background. Mention the exact color" + (kind === "video" ? " change in order." : "."));
  let media = null;
  if (kind !== "text") {
    const video = kind === "video";
    const data = execFileSync("ffmpeg", ["-loglevel","error","-f","lavfi","-i",
      video ? "color=red:s=320x240:d=2[a];color=blue:s=320x240:d=2[b];[a][b]concat=n=2:v=1:a=0" : "color=green:s=320x240",
      ...(video ? ["-c:v","libx264","-movflags","frag_keyframe+empty_moov","-f","mp4"] : ["-frames:v","1","-c:v","png","-f","image2pipe"]), "pipe:1"]);
    media = "data:" + (video ? "video/mp4" : "image/png") + ";base64," + data.toString("base64");
  }
  const start = performance.now();
  try {
    const { text: reply } = await callGemini(key, text, kind === "image" ? [media] : [],
      kind === "video" ? media : null, AbortSignal.timeout(20000));
    console.log(kind, Math.round(performance.now()-start), "ms", reply);
    if (!/^REPLY: .{1,180}$/u.test(reply) || (kind === "image" && !/green/i.test(reply)) ||
        (kind === "video" && !/red.*blue/i.test(reply))) process.exitCode = 1;
  } catch (error) {
    console.error(kind, error.message);
    process.exitCode = 1;
    if ([401,403,404,429].includes(error.status)) break;
  }
}
