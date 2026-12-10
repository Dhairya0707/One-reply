import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

function createFakeToken(sub = "user_cache_1") {
  const payload = Buffer.from(JSON.stringify({ sub, email: "pro@onereply.app" })).toString("base64url");
  return `onereply_ext_${payload}.sig`;
}

test("GET_USAGE deduplicates concurrent requests, caches usage, and patches after generation", async () => {
  let listener;
  const store = {
    clerk_token: createFakeToken("user_pro_42"),
    user_email: "pro@onereply.app",
  };
  let usageFetchCount = 0;

  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: {
      local: {
        get: async (keys) => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        set: async (obj) => {
          Object.assign(store, obj);
        },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };

  const fetch = async (url) => {
    if (url.endsWith("/api/usage")) {
      usageFetchCount++;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          isGuest: false,
          plan: "pro",
          limit: 500,
          generationCount: 10,
          remaining: 490,
        }),
      };
    }
    if (url.endsWith("/api/generate")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          text: "Nice insight.",
          usage: { plan: "pro", limit: 500, generationCount: 11, remaining: 489 },
        }),
      };
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), {
    chrome,
    fetch,
    URL,
    AbortSignal,
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
  });

  const [res1, res2] = await Promise.all([
    new Promise((resolve) => listener({ type: "GET_USAGE" }, {}, resolve)),
    new Promise((resolve) => listener({ type: "GET_USAGE" }, {}, resolve)),
  ]);

  assert.equal(usageFetchCount, 1);
  assert.equal(res1.success, true);
  assert.equal(res2.success, true);
  assert.equal(store.cachedUsage.accountId, "user_pro_42");
  assert.equal(store.cachedUsage.usage.plan, "pro");
  assert.equal(store.cachedUsage.usage.remaining, 490);

  await new Promise((resolve) => listener({ type: "GENERATE_REPLY", post: "Hello" }, {}, resolve));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(store.cachedUsage.usage.remaining, 489);
  assert.equal(store.cachedUsage.usage.generationCount, 11);
});

test("GET_USAGE clears cachedUsage and marks authError on 401", async () => {
  let listener;
  const store = {
    clerk_token: createFakeToken("user_expired_1"),
    cachedUsage: { accountId: "user_expired_1", usage: { plan: "pro", remaining: 500 }, updatedAt: Date.now() },
  };

  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: {
      local: {
        get: async (keys) => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        set: async (obj) => {
          Object.assign(store, obj);
        },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };

  const fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: "Session expired" }),
  });

  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), {
    chrome,
    fetch,
    URL,
    AbortSignal,
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
  });

  const res = await new Promise((resolve) => listener({ type: "GET_USAGE" }, {}, resolve));
  assert.equal(res.authError, true);
  assert.equal(store.clerk_token, undefined);
  assert.equal(store.cachedUsage, undefined);
});

test("GENERATE_REPLY and ENHANCE_DRAFT skip API calls when cached quota is 0 before resetAt", async () => {
  let listener;
  const futureReset = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const store = {
    clerk_token: createFakeToken("user_limit_1"),
    cachedUsage: {
      accountId: "user_limit_1",
      usage: { plan: "free", limit: 20, generationCount: 20, remaining: 0, resetAt: futureReset },
      updatedAt: Date.now(),
    },
  };
  let fetchCalls = 0;

  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: {
      local: {
        get: async (keys) => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        set: async (obj) => { Object.assign(store, obj); },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };

  const fetch = async () => {
    fetchCalls++;
    throw new Error("Should not call API when limit is 0");
  };

  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), {
    chrome,
    fetch,
    URL,
    AbortSignal,
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
  });

  const genRes = await new Promise((resolve) => listener({ type: "GENERATE_REPLY", post: "Hello" }, {}, resolve));
  assert.match(genRes.error, /Daily generation allowance reached/);
  assert.equal(fetchCalls, 0);

  const enhanceRes = await new Promise((resolve) =>
    listener({ type: "ENHANCE_DRAFT", draft: "Hi", action: "shorter", requestId: "req_1" }, {}, resolve)
  );
  assert.equal(enhanceRes.status, 429);
  assert.match(enhanceRes.error, /Daily AI action allowance reached/);
  assert.equal(fetchCalls, 0);
});

test("429 from API marks cachedUsage remaining=0 and blocks subsequent calls", async () => {
  let listener;
  const futureReset = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const store = {
    clerk_token: createFakeToken("user_limit_2"),
    cachedUsage: {
      accountId: "user_limit_2",
      usage: { plan: "free", limit: 20, generationCount: 19, remaining: 1, resetAt: futureReset },
      updatedAt: Date.now(),
    },
  };
  let fetchCalls = 0;

  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: {
      local: {
        get: async (keys) => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        set: async (obj) => { Object.assign(store, obj); },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };

  const fetch = async () => {
    fetchCalls++;
    return {
      ok: false,
      status: 429,
      json: async () => ({ error: "Daily generation allowance reached.", resetAt: futureReset }),
    };
  };

  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), {
    chrome,
    fetch,
    URL,
    AbortSignal,
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
  });

  const firstRes = await new Promise((resolve) => listener({ type: "GENERATE_REPLY", post: "Hello" }, {}, resolve));
  assert.match(firstRes.error, /Daily generation allowance reached/);
  assert.equal(fetchCalls, 1);
  assert.equal(store.cachedUsage.usage.remaining, 0);

  const secondRes = await new Promise((resolve) => listener({ type: "GENERATE_REPLY", post: "Hello again" }, {}, resolve));
  assert.match(secondRes.error, /Daily generation allowance reached/);
  assert.equal(fetchCalls, 1);
});

test("ENHANCE_DRAFT forwards a custom instruction to /api/enhance", async () => {
  let listener;
  const store = { clerk_token: createFakeToken("user_custom_1") };
  const chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onMessage: { addListener(fn) { listener = fn; } },
      sendMessage: async () => {},
    },
    storage: {
      local: {
        get: async (keys) => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        set: async (obj) => { Object.assign(store, obj); },
        remove: async (keys) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
  };
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    return {
      ok: true,
      status: 200,
      json: async () => ({ text: "Steered draft.", outputId: "out_1", usage: { plan: "free", remaining: 19 } }),
    };
  };

  vm.runInNewContext(await readFile(new URL("../service-worker.js", import.meta.url), "utf8"), {
    chrome,
    fetch,
    URL,
    AbortSignal,
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
  });

  const res = await new Promise((resolve) =>
    listener({ type: "ENHANCE_DRAFT", draft: "My draft", action: "custom", instruction: "add emoji", post: "A post", requestId: "req_custom" }, {}, resolve)
  );
  assert.equal(res.text, "Steered draft.");
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/api\/enhance$/);
  assert.equal(calls[0].body.action, "custom");
  assert.equal(calls[0].body.instruction, "add emoji");
  assert.equal(calls[0].body.draft, "My draft");

  // Preset actions carry no instruction field.
  await new Promise((resolve) =>
    listener({ type: "ENHANCE_DRAFT", draft: "My draft", action: "shorter", requestId: "req_shorter" }, {}, resolve)
  );
  assert.equal(calls.at(-1).body.action, "shorter");
  assert.equal(calls.at(-1).body.instruction, undefined);
});
