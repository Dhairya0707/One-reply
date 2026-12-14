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
