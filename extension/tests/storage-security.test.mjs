import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../service-worker.js", import.meta.url), "utf8");
const dashboard = { url: "https://onereply.cc.cd/dashboard", frameId: 0 };
function worker(store, fail = false) {
  let listener;
  const events = [];
  const local = {
    async setAccessLevel({ accessLevel }) {
      events.push(accessLevel);
      if (fail) throw new Error("unavailable");
    },
    async get() { return { ...store }; },
    async set(data) { events.push("write"); Object.assign(store, data); },
    async remove(keys) { for (const key of keys) delete store[key]; },
    clear(done) { for (const key of Object.keys(store)) delete store[key]; done(); },
  };
  const chrome = {
    storage: { local },
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      getURL: path => "chrome-extension://fixture/" + path,
    },
  };
  const fetch = async () => ({ ok: true, json: async () => ({ plan: "free" }) });
  const context = vm.createContext({ chrome, fetch, URL, atob, __WEB_APP_ORIGIN__: "https://onereply.cc.cd" });
  vm.runInContext(source, context);
  return {
    ready: vm.runInContext("storageReady", context),
    events,
    send: (message, sender = dashboard) => new Promise(resolve => listener(message, sender, resolve)),
  };
}

test("restricts storage before migration and returns only two preference flags", async () => {
  const store = { authToken: "old", token: "older", oneReplyShowInline: false, oneReplyDials: { features: { context: false } } };
  const w = worker(store);
  assert.equal(await w.ready, true);
  assert.deepEqual(w.events, ["TRUSTED_CONTEXTS", "write"]);
  assert.equal(store.clerk_token, "old");
  assert.ok(!("token" in store || "authToken" in store));
  const result = await w.send({ type: "GET_CONTENT_SETTINGS" });
  assert.deepEqual({ ...result }, { showInline: false, contextAware: false });
  await w.send({ type: "CLEAR_ONEREPLY_LOCAL_DATA" });
  assert.deepEqual(store, {});
});

test("only the top-level dashboard can sync credentials, and storage must be secure", async () => {
  const store = {};
  const w = worker(store);
  const sync = { type: "SYNC_CLERK_TOKEN", token: "fixture" };
  for (const sender of [{ ...dashboard, frameId: 1 }, { url: "https://x.com/", frameId: 0 }]) {
    assert.equal((await w.send(sync, sender)).success, false);
    assert.equal((await w.send({ type: "SAVE_MANUAL_TOKEN" }, sender)).success, false);
  }
  assert.equal((await worker(store, true).send(sync)).success, false);
  assert.deepEqual(store, {});
  assert.equal((await w.send(sync)).success, true);
  assert.equal(store.clerk_token, "fixture");
  assert.ok(!("authToken" in store));
});

test("logout during legacy migration leaves no credentials", async () => {
  const store = { token: "legacy" };
  const w = worker(store);
  const result = await w.send({ type: "CLEAR_ONEREPLY_LOCAL_DATA" });
  await w.ready;
  assert.equal(result.success, true);
  assert.deepEqual(store, {});
});
