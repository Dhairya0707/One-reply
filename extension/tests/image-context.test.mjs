import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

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
