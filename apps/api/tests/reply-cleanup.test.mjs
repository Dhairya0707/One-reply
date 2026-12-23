import test from "node:test";
import assert from "node:assert/strict";
import { lintReply, calculateNovelty } from "../src/services/ai.ts";

for (const text of ["Which features do you use?", "These features saved me time.", "I shipped 2–3 features a week.", "Try git log --oneline", "https://example.org/v1.2", "मैंने इसे बनाया"]) {
  test("preserve " + text, () => assert.equal(lintReply(text), text));
}
test("exact repetitions across scripts", () => {
  for (const text of ["Same here", "यह अच्छा है", "I use Postgres daily"])
    assert.equal(calculateNovelty(text, ["different", text]), 0);
});

import { executeGeneration } from "../src/services/ai.ts";
import { assembleReplyPrompt } from "../src/engine.ts";
import { rankReplyMemory } from "../src/services/reply-memory.ts";

test("question tactics answer first without contradictory tone instructions", () => {
  for (const tactic of ["question", "curiosity"]) {
    const { prompt } = assembleReplyPrompt({post: "How do you handle retries?", tactic});
    assert.match(prompt, /Answer first/);
    assert.doesNotMatch(prompt, /zero counter-questions/i);
  }
});
test("memory ranks matching Hindi text first", () => {
  assert.deepEqual(rankReplyMemory(["other", "कैलेंडर"], "एक कैलेंडर"), ["कैलेंडर", "other"]);
});
test("emoji modifiers and joins disappear with disabled emoji", () => {
  assert.equal(lintReply("Done 👩🏽‍💻", 280, "", false), "Done");
});
test("provider preserves multiline replies and limits optional duplicate repair", async t => {
  const first = "Postgres saved me twice.\nBoth times during deploys.";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const content = "REPLY: " + (calls.length === 3 ? "Two deploys rescued by Postgres." : first);
    return Response.json({choices: [{message: {content}}]});
  });
  const env = {GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock"};
  const options = {prompt: "Write a reply", maxLen: 280, previousDrafts: [first], regenerate: true};
  assert.equal((await executeGeneration(env, options)).text, first);
  assert.equal(calls.length, 1);
  const repaired = await executeGeneration({...env, REPLY_REPAIR_ENABLED: "true"}, options);
  assert.equal(repaired.text, "Two deploys rescued by Postgres.");
  assert.equal(repaired.attempts.length, 2);
  assert.equal(calls.length, 3);
});

import { replyQualityFlags } from "../src/services/ai.ts";
test("flag suspect output before truncation without rewriting a question", () => {
  assert.deepEqual(replyQualityFlags(" ", {maxLen: 10}), ["blank"]);
  assert.deepEqual(replyQualityFlags("VIBE: curious", {maxLen: 5}), ["metadata", "over_limit"]);
  assert.deepEqual(replyQualityFlags("Why?", {maxLen: 10, isPostQuestion: true}), ["possible_counter_question"]);
  assert.deepEqual(replyQualityFlags("Why?", {maxLen: 10, isPostQuestion: true, allowQuestion: true}), []);
});

test("discard a provider's character-count note while retaining both reply lines", async t => {
  const reply = "Offline mode will help on flights.\nEspecially on overnight trips.";
  t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{message:{content: 'REPLY: ' + reply + '\n\nCheck character count for REPLY: "Offline mode..."'}}],
  }));
  const result = await executeGeneration({GROQ_API_KEY:"gsk_mock"}, {prompt:"Write", maxLen:280});
  assert.equal(result.text, reply);
  assert.ok(result.qualityFlags.includes("metadata"));
});

test("preserve indexed expressions and complete emoji at length boundaries", () => {
  assert.equal(lintReply("Try items[0]"), "Try items[0]");
  assert.equal(lintReply("abc👩🏽‍💻tail", 6), "abc");
  assert.equal(lintReply("abc👩🏽‍💻tail", 10), "abc👩🏽‍💻");
});

test("invalid tagged output uses one fallback and never returns the model header", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({choices: [{message: {content: "INTENT: Answer\nREPLY: "}}]});
  });
  await assert.rejects(executeGeneration(
    { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock", REPLY_REPAIR_ENABLED: "true" },
    { prompt:"Write", maxLen:280, regenerate:true, previousDrafts:["Previous"] }
  ), /draft came back empty/);
  assert.equal(calls, 2);
});

test("a failed optional repair keeps the original and does not trigger a third call", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (calls > 1) return new Response("Unavailable", {status:400});
    return Response.json({choices: [{message: {content: 'REPLY: "Same here"'}}]});
  });
  const result = await executeGeneration(
    { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock", REPLY_REPAIR_ENABLED: "true" },
    { prompt:"Write", maxLen:280, regenerate:true, previousDrafts:["Same here"] }
  );
  assert.equal(calls, 2);
  assert.equal(result.text, "Same here");
  assert.equal(result.attempts[1].outcome, "failed");
});

test("video fallback explicitly limits claims to available evidence", async t => {
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    assert.match(init.body, /No video is available/);
    return Response.json({choices: [{message: {content: "REPLY: What happened?"}}]});
  });
  await executeGeneration({ GROQ_API_KEY: "gsk_mock" }, {
    prompt:"Watch the clip", hasVideo:true, maxLen:280,
  });
});

test("replyQualityFlags detects trailing-emoji counter-questions, dropped takes, exclusivity, comment bleed, and script mismatch", () => {
  assert.ok(replyQualityFlags("बताओ क्या बना? 😊", {
    maxLen: 140,
    isPostQuestion: true,
    allowQuestion: false,
  }).includes("possible_counter_question"));

  assert.ok(replyQualityFlags("आज कुछ नया बना, बताओ क्या बना? 😊", {
    maxLen: 140,
    post: "आज क्या बनाया?",
    userTake: "एक छोटा कैलेंडर",
    isPostQuestion: true,
  }).includes("dropped_take"));

  assert.deepEqual(replyQualityFlags("आज एक छोटा कैलेंडर बनाया।", {
    maxLen: 140,
    post: "आज क्या बनाया?",
    userTake: "एक छोटा कैलेंडर",
    isPostQuestion: true,
  }), []);

  assert.ok(replyQualityFlags("I only use saved searches.", {
    maxLen: 140,
    userTake: "I use saved searches",
  }).includes("unsolicited_exclusivity"));

  assert.equal(replyQualityFlags("Not only saved searches, alerts help too.", {
    maxLen: 140,
    userTake: "I use saved searches",
  }).includes("unsolicited_exclusivity"), false);

  assert.ok(replyQualityFlags("No, it costs $30 so not free.", {
    maxLen: 140,
    post: "Is the beta free?",
    threadComments: [{ handle: "other", text: "It costs $30" }],
    sourceContext: "Is the beta free?",
  }).includes("unverified_comment_claim"));

  assert.ok(replyQualityFlags("I built a small calendar today.", {
    maxLen: 140,
    post: "आज क्या बनाया?",
    userTake: "एक छोटा कैलेंडर",
  }).includes("language_mismatch"));
});

test("targeted repair fixes semantic quality flags only when REPLY_REPAIR_ENABLED is true", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    const content = calls === 1 || calls === 2
      ? "REPLY: No, it costs $30 so not free."
      : "REPLY: The post doesn't mention pricing yet.";
    return Response.json({ choices: [{ message: { content } }] });
  });
  const env = { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock" };
  const options = {
    prompt: "Is the beta free?",
    post: "Is the beta free?",
    threadComments: [{ handle: "other", text: "It costs $30" }],
    sourceContext: "Is the beta free?",
    maxLen: 140,
  };
  const unRepaired = await executeGeneration(env, options);
  assert.equal(calls, 1);
  assert.ok(unRepaired.qualityFlags.includes("unverified_comment_claim"));

  const repaired = await executeGeneration({ ...env, REPLY_REPAIR_ENABLED: "true" }, options);
  assert.equal(calls, 3);
  assert.equal(repaired.text, "The post doesn't mention pricing yet.");
  assert.equal(repaired.attempts.length, 2);
});

test("mixed signals leave the response open and preserve explicit direction", () => {
  const post = "We just launched and our login broke 😭😭";
  const { prompt } = assembleReplyPrompt({ post, hasVideo: true, take: "Offer to help debug" });
  assert.ok(prompt.includes(post));
  assert.match(prompt, /USER INPUT: Offer to help debug/);
  assert.doesNotMatch(prompt, /POST GOAL|CADENCE RULE/);
});

test("an author label is not an image caption and genuine captions stay visible", () => {
  const image = { hasImage: true, postAuthor: "Alex", imageAlt: "Handwritten note" };
  const { prompt } = assembleReplyPrompt({ ...image, post: "Alex" });
  assert.match(prompt, /Media Post: no caption/);
  assert.match(prompt, /Handwritten note/);
  const caption = "What did I miss here?";
  assert.ok(assembleReplyPrompt({ ...image, post: caption }).prompt.includes(caption));
});

import { cleanDraft, editProblem } from '../src/services/draft-edit.ts';

test('shared prose cleanup keeps literal commands, code, links and ranges', () => {
  const input = "works — try git log --oneline\n2–3 runs -- see https://x.com/a--b and \`a—b\`";
  const expected = "works, try git log --oneline\n2–3 runs, see https://x.com/a--b and \`a—b\`";
  assert.equal(lintReply(input),expected);
  assert.equal(cleanDraft(input),expected);
});

test('small edits can pass, lost details and cosmetic changes cannot satisfy quick tiles', () => {
  assert.equal(editProblem({action:"polish",draft:"we dont agree"},"we agree"),"wording");
  assert.equal(editProblem({action:"grammar",draft:"i dont"},"i don't"),null);
  assert.equal(editProblem({action:"witty",draft:"i dont"},"i don't!"),"unchanged");
  assert.equal(editProblem({action:"shorter",draft:"use git log --oneline today"},"use git log"),"details");
  assert.equal(editProblem({action:"longer",draft:"मैं ठीक हूँ"},"मैं ठीक हूँ और सब अच्छा है"),null);
});

test('light edits reject unrelated sentences across scripts, while preserving small corrections', () => {
  for (const [draft,corrected,unrelated] of [
    ['mañana tenemos reunion','mañana tenemos reunión','¿qué tal el viaje?'],
    ['오늘은 집에서 조용히 일하고 싶어요','오늘은 집에서 조용히 일하고 싶어요.','좋은 날씨네요!'],
    ['明天我打算坐火车去看望朋友','明天我打算坐火车去看望朋友。','欢迎光临我们的餐厅！'],
    ['we dont ship until friday',"we don't ship until friday",'you should get started now'],
  ]) {
    for (const action of ['grammar','polish']) {
      assert.equal(editProblem({draft,action},corrected),null);
      assert.ok(editProblem({draft,action},unrelated));
    }
  }
  assert.equal(editProblem({action:'longer',draft:'ships in 3 days'},'the whole package ships in 30 days'),'details');
});
