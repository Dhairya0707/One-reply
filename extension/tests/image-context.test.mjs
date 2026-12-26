import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { replyContextPayload } from "../core/post-context.js";

test("generation and refinement forward the selected image to the API", async () => {
  let listener;
  let request;
  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: { local: { get: async () => ({}) } },
  };
  const fetch = async (url, options) => {
    request = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ text: "A reply" }) };
  };
  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), { chrome, fetch, URL, AbortSignal });
  for (const type of ["GENERATE_REPLY", "REFINE_REPLY"]) {
    const imageUrl = "https://pbs.twimg.com/media/example.jpg";
    await new Promise((resolve) => listener({ type, post: "Where?", imageUrl, hasImage: true, imageAlt: "Deployment choices" }, {}, resolve));
    assert.equal(request.body.imageUrl, imageUrl);
    assert.equal(request.body.hasImage, true);
    assert.equal(request.body.imageAlt, "Deployment choices");
  }
});

test("video post metadata, transcript, and multi-image context flow through payload and service worker", async () => {
  const payload = replyContextPayload({
    id: "2131975538143298013",
    url: "https://x.com/payalpixel/status/2131975538143298013",
    postTimestamp: "2026-12-13T04:52:33.000Z",
    text: "[Media Post: Video]",
    hasVideo: true,
    videoPoster: "https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg",
    images: ["https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg", "https://pbs.twimg.com/media/extra.jpg"],
    videoDurationSec: 7.7,
    videoTranscript: "Manager ki burai karni hai!",
    videoUrl: "https://video.twimg.com/tweet_video/demo.mp4",
  });

  assert.equal(payload.postId, "2131975538143298013");
  assert.equal(payload.postUrl, "https://x.com/payalpixel/status/2131975538143298013");
  assert.equal(payload.postTimestamp, "2026-12-13T04:52:33.000Z");
  assert.equal(payload.imageUrl, "https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg");
  assert.deepEqual(payload.imageUrls, [
    "https://pbs.twimg.com/ext_tw_video_thumb/poster.jpg",
    "https://pbs.twimg.com/media/extra.jpg",
  ]);
  assert.equal(payload.videoDurationSec, 7.7);
  assert.equal(payload.videoTranscript, "Manager ki burai karni hai!");
  assert.equal(payload.videoUrl, "https://video.twimg.com/tweet_video/demo.mp4");

  let listener;
  let request;
  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: { local: { get: async () => ({}) } },
  };
  const fetch = async (url, options) => {
    request = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ text: "A reply" }) };
  };
  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), { chrome, fetch, URL, AbortSignal });

  await new Promise((resolve) => listener({ type: "GENERATE_REPLY", ...payload, liveWeb: true }, {}, resolve));
  assert.equal(request.body.postId, "2131975538143298013");
  assert.equal(request.body.postUrl, "https://x.com/payalpixel/status/2131975538143298013");
  assert.equal(request.body.postTimestamp, "2026-12-13T04:52:33.000Z");
  assert.equal(request.body.liveWeb, true);
  assert.equal(request.body.videoTranscript, "Manager ki burai karni hai!");
  assert.equal(request.body.videoUrl, "https://video.twimg.com/tweet_video/demo.mp4");
  assert.equal(request.body.imageUrls.length, 2);
});

test('inline generation honors sidepanel preferences and disabled thread context, edits forward no-change', async () => {
  let listener, payload;
  const oneReplyDials = { mode:'manual',style:'Sharp',tone:'Witty',length:'Medium',allowEmoji:false,contextAware:false,useMyVoice:false,humanTone:true };
  const chrome = {
    runtime:{ onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn;}},sendMessage:async()=>{} },
    storage:{local:{get:async()=>({oneReplyDials})}},
  };
  const fetch = async (url,options) => {
    payload = JSON.parse(options.body);
    return {ok:true,json:async()=>url.endsWith('/enhance') ? {noChange:true,message:'No changes.'} : {text:'Generated'}};
  };
  vm.runInNewContext(await readFile(new URL('../service-worker.js',import.meta.url),'utf8'),{chrome,fetch,URL,AbortSignal});
  const send = msg=>new Promise(resolve=>listener(msg,{},resolve));
  await send({type:'GENERATE_REPLY',inline:true,take:'ask a follow-up',post:'A post',quoteContext:'A quote',threadComments:[{text:'comment'}]});
  for(const [key,value] of Object.entries(oneReplyDials)) assert.equal(payload[key],value);
  assert.deepEqual(payload.threadComments,[]);
  assert.equal(payload.quoteContext,'A quote');
  assert.equal(payload.takeIsInstruction,true);
  assert.equal(payload.take,'ask a follow-up');
  await send({type:'GENERATE_REPLY',post:'A post',tone:'Bold'});
  assert.equal(payload.mode,'auto');
  assert.equal(payload.tone,'Bold');
  assert.equal(payload.takeIsInstruction,false);
  const response = await send({type:'ENHANCE_DRAFT',action:'polish',draft:'looks good',references:{parent:'parent'}});
  assert.equal(payload.references.parent,'parent');
  assert.equal(payload.action,'grammar');
  assert.equal(payload.inlineDraft,true);
  assert.equal(response.noChange,true);
  assert.equal(response.message,'No changes.');
});

test('inline REFINE_REPLY hydrates preferences, gates liveWeb, broadcasts usage, returns status, and supports CANCEL_INLINE_REQUEST', async () => {
  let listener;
  const sentMessages = [];
  const oneReplyDials = {
    mode: 'manual', length: 'Medium', allowEmoji: false, useMyVoice: true,
    humanTone: true, contextAware: false, liveWeb: true,
  };
  const cachedUsage = {
    accountId: 'guest',
    usage: { features: { liveWebSearch: false } },
    updatedAt: Date.now(),
  };
  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async (msg) => { sentMessages.push(msg); },
    },
    storage: { local: { get: async () => ({ oneReplyDials, cachedUsage }), set: async () => {} } },
  };

  let lastPayload;
  let lastSignal;
  let failStatus = 0;
  let holdAbortable = false;
  const fetch = async (_url, options) => {
    lastPayload = JSON.parse(options.body);
    lastSignal = options.signal;
    if (holdAbortable) {
      return new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(new Error('Aborted')));
      });
    }
    if (failStatus) {
      return { ok: false, status: failStatus, json: async () => ({ error: 'Limit hit' }) };
    }
    return { ok: true, status: 200, json: async () => ({ text: 'Refined inline', outputId: 'ref_1', usage: { remaining: 99 } }) };
  };

  vm.runInNewContext(await readFile(new URL('../service-worker.js', import.meta.url), 'utf8'), {
    chrome, fetch, URL, AbortSignal, AbortController, setTimeout, clearTimeout,
  });

  const send = (msg) => new Promise((resolve) => listener(msg, {}, resolve));
  const okRes = await send({
    type: 'REFINE_REPLY',
    inline: true,
    action: 'custom',
    draft: 'Initial draft',
    take: 'make it punchier',
    post: 'Launch post',
    threadComments: [{ handle: '@a', text: 'comment' }],
    requestId: 'ref_inline_1',
  });
  assert.equal(okRes.text, 'Refined inline');
  assert.equal(lastPayload.length, 'Medium');
  assert.equal(lastPayload.allowEmoji, false);
  assert.equal(lastPayload.liveWeb, false); // gated by cachedUsage.features.liveWebSearch === false
  assert.deepEqual(lastPayload.threadComments, []); // stripped because contextAware === false
  assert.ok(sentMessages.some((m) => m.type === 'ONEREPLY_USAGE_CHANGED'));

  // Preserves HTTP status on 429
  failStatus = 429;
  const limitRes = await send({ type: 'REFINE_REPLY', inline: true, action: 'custom', draft: 'Hi', take: 'shorter', requestId: 'ref_inline_2' });
  assert.equal(limitRes.status, 429);
  failStatus = 0;

  // Supports CANCEL_INLINE_REQUEST via AbortController
  holdAbortable = true;
  const pending = send({ type: 'ENHANCE_DRAFT', draft: 'Hello', action: 'witty', requestId: 'enh_cancel_1' });
  await new Promise((r) => setTimeout(r, 10));
  const cancelRes = await send({ type: 'CANCEL_INLINE_REQUEST', requestId: 'enh_cancel_1' });
  assert.equal(cancelRes.cancelled, true);
  assert.equal(lastSignal.aborted, true);
  const abortedResult = await pending;
  assert.equal(abortedResult.cancelled, true);
});
