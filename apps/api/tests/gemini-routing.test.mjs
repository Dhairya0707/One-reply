import { test } from "node:test";
import assert from "node:assert/strict";
import { executeGeneration } from "../src/services/ai.ts";

const env = { GEMINI_API_KEY:"test", GROQ_API_KEY:"groq", NVIDIA_API_KEY:"legacy" };
const base = { prompt:"Reply to the release notes.", maxLen:160 };
const imageUrl = "https://pbs.twimg.com/media/example.jpg";
const videoUrl = "https://video.twimg.com/example.mp4";
const groq = () => Response.json({ choices:[{message:{content:"REPLY: I liked the release notes."}}] });
const gemini = () => Response.json({ candidates:[{finishReason:"STOP",content:{parts:[{text:"REPLY: The new controls look familiar."}]}}],usageMetadata:{totalTokenCount:42} });

test("four unique Groq keys rotate immediately and respect Retry-After across requests", async t => {
  let now = Date.now();
  t.mock.method(Date,"now",()=>now);
  const keys = [];
  t.mock.method(globalThis,"fetch",async (_,init)=>{
    keys.push(init.headers.Authorization);
    return keys.length <= 3 ? new Response("",{status:429,headers:{"retry-after":"60"}}) : groq();
  });
  const pool = {GROQ_API_KEYS:"a,b,b,c,d",GEMINI_API_KEY:"test"};
  for (const delta of [0,21000,40000]) {
    now += delta;
    assert.equal((await executeGeneration(pool,base)).provider,"groq");
  }
  assert.deepEqual(keys,["a","b","c","d","d","a"].map(k=>"Bearer "+k));
});

test("text-only prompts with voice and thread context stay on Groq first", async t => {
  t.mock.method(globalThis, "fetch", async url => {
    assert.match(url, /api\.groq\.com/);
    return groq();
  });
  const result = await executeGeneration(env, { ...base, prompt: "a".repeat(12000) });
  assert.equal(result.provider, "groq");
});

test("image, native video and large prompts choose Gemini", async t=>{
  const parts = [];
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    assert.match(url,/gemini-3.5-flash-lite:generateContent/);
    parts.push(JSON.parse(init.body).contents[0].parts);
    return gemini();
  });
  for (const extra of [{imageUrl},{videoUrl,imageUrl},{prompt:"a".repeat(24001)}]) {
    const result = await executeGeneration(env,{...base,...extra});
    assert.equal(result.provider,"gemini");
    assert.equal(result.usage.total_tokens,42);
  }
  assert.equal(parts[0][0].fileData.fileUri,imageUrl);
  assert.equal(parts[1][0].fileData.fileUri,videoUrl);
  assert.equal(parts[1].length,2);
  assert.equal(parts[2].length,1);
});

test("two transient retries then Groq sees only written context", async t=>{
  const calls = [];
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    calls.push(init.body);
    return url.includes("googleapis") ? new Response("",{status:503}) : groq();
  });
  const result = await executeGeneration(env,{...base,videoUrl,imageUrl});
  assert.deepEqual(result.attempts.map(a=>a.provider),["gemini","gemini","gemini","groq"]);
  assert.equal(result.fallbackUsed,true);
  assert.match(calls[3],/release notes.*Media unavailable/);
  assert.doesNotMatch(calls[3],/twimg|image_url|video_url/);
});

test("permanent errors skip retries and missing assets skip Gemini",async t=>{
  t.mock.method(globalThis,"fetch",async url=>url.includes("googleapis") ? new Response("",{status:400}) : groq());
  const image = await executeGeneration(env,{...base,imageUrl});
  assert.deepEqual(image.attempts.map(a=>a.provider),["gemini","groq"]);
  const missing = await executeGeneration(env,{...base,hasVideo:true});
  assert.deepEqual(missing.attempts.map(a=>a.provider),["groq"]);
  await assert.rejects(executeGeneration(env,{...base,imageUrl,lacksTextContext:true}),/empty/);
});

test("client cancellation stops the retry chain",async t=>{
  const controller = new AbortController();
  const mock = t.mock.method(globalThis,"fetch",async ()=>{
    controller.abort();
    return new Response("",{status:503});
  });
  await assert.rejects(executeGeneration(env,{...base,imageUrl,signal:controller.signal}));
  assert.equal(mock.mock.callCount(),1);
});

test("exhausted text models fall through to Gemini without hitting NVIDIA",async t=>{
  const calls = [];
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    const body = JSON.parse(init.body);
    calls.push(body.model ?? "gemini");
    return url.includes("googleapis") ? gemini() : new Response("",{status:429});
  });
  const result = await executeGeneration({...env,GROQ_API_KEY:"separate"},base);
  assert.equal(result.provider,"gemini");
  assert.deepEqual(calls,["qwen/qwen3.8-27b","openai/gpt-oss-120b","gemini"]);
});

test("Gemini screening and output limits remain distinguishable from capacity errors", async t => {
  const responses = [
    { promptFeedback: { blockReason: "SAFETY" } },
    { candidates: [{ finishReason: "MAX_TOKENS" }] },
  ];
  t.mock.method(globalThis, "fetch", async url =>
    url.includes("googleapis") ? Response.json(responses.shift()) : groq());
  for (const reason of ["SAFETY", "MAX_TOKENS"]) {
    const result = await executeGeneration(env, { ...base, imageUrl });
    assert.deepEqual(result.attempts.map(a => a.provider), ["gemini", "groq"]);
    assert.equal(result.attempts[0].errorMessage, "Gemini returned no complete draft: " + reason);
  }
});
