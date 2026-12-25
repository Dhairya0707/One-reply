import assert from "node:assert/strict";
import { test } from "node:test";
import { SqliteD1 } from "./helpers/sqlite-d1.mjs";
import { loadReplyMemory, formatReplyMemory } from "../src/services/reply-memory.ts";
import { replyMemoryLearningStatements } from "../src/services/reply-memory-learning.ts";

test("structured memory needs three distinct outputs and is retracted when support is removed", async () => {
  const db = new SqliteD1();
  try {
    db.sqlite.exec(`INSERT INTO users(id) VALUES ('owner'), ('other');
      INSERT INTO reply_memory_settings (user_id, enabled) VALUES ('owner', 1), ('other', 1);
      INSERT INTO usage_requests (request_id, user_id, operation, admitted_date_utc, status,
        reservation_expires_at, settled_at, output_feature)
      VALUES ('a','owner','generation','2026-12-01','succeeded',0,unixepoch()-86400,'generate'),
        ('b','owner','refine','2026-12-01','succeeded',0,unixepoch()-86400,'refine'),
        ('c','owner','generation','2026-12-02','succeeded',0,unixepoch(),'enhance');
      INSERT INTO reply_feedback (output_id, rating, reasons)
      VALUES ('a','down','["too_long"]'), ('b','down','["too_long"]');`);
    const process = (user, output) => db.batch(replyMemoryLearningStatements(db, user, output));
    await process("owner", "b");
    await process("owner", "b");
    assert.equal(await loadReplyMemory(db, "owner"), "");
    db.sqlite.exec(`INSERT INTO reply_feedback (output_id, rating, reasons) VALUES ('c','down','["too_long"]')`);
    await process("owner", "c");
    assert.match(await loadReplyMemory(db, "owner"), /Keep replies concise/);
    assert.equal(await loadReplyMemory(db, "other"), "");
    db.sqlite.exec(`DELETE FROM reply_feedback WHERE output_id = 'a'`);
    await process("other", "a");
    assert.match(await loadReplyMemory(db, "owner"), /Keep replies concise/);
    await process("owner", "a");
    assert.equal(await loadReplyMemory(db, "owner"), "");
    db.sqlite.exec(`UPDATE reply_memory_settings SET evidence_after = unixepoch() * 1000 WHERE user_id = 'owner';
      INSERT INTO reply_feedback (output_id, rating, reasons) VALUES ('a','down','["too_long"]');`);
    await process("owner", "a");
    assert.equal(await loadReplyMemory(db, "owner"), "");
  } finally {
    db.close();
  }
});

test("prompt memory prefers a preference that matches the post", () => {
  const block = formatReplyMemory([
    "Talk about cooking recipes every time",
    "Mention sourdough starters often",
    "Prefer breakfast metaphors",
    "Keep kubernetes replies concrete",
  ], "How do you deploy on kubernetes");
  assert.match(block, /kubernetes/);
  assert.ok(block.indexOf("kubernetes") < block.indexOf("cooking"));
  assert.doesNotMatch(block, /breakfast/);
});

test("prompt memory stays bounded and omits oversized entries", () => {
  const block = formatReplyMemory(["🎨".repeat(120), ...Array(15).fill("Concise")]);
  assert.ok(Buffer.byteLength(block) <= 200);
  assert.equal(block.match(/"Concise"/g).length, 6);
  assert.doesNotMatch(block, /🎨/u);
});

test("reporting separates eligible unrated outputs and comparison ratings", async () => {
  const { getReplyFeedbackReport } = await import("../src/services/reply-feedback-report.ts");
  const db = new SqliteD1();
  try {
    db.sqlite.exec(`INSERT INTO users(id) VALUES ('owner');
      INSERT INTO usage_requests (request_id, user_id, operation, admitted_date_utc, status,
        reservation_expires_at, settled_at, output_feature, memory_exposure)
      VALUES ('a','owner','generation','2026-12-01','succeeded',0,unixepoch(),'enhance','comparison'),
        ('b','owner','generation','2026-12-01','succeeded',0,unixepoch(),'generate','applied'),
        ('legacy','owner','generation','2026-12-01','succeeded',0,unixepoch(),NULL,NULL);
      INSERT INTO reply_feedback (output_id, rating, reasons, comment)
      VALUES ('a','down','["too_long"]','private comment');`);
    const report = await getReplyFeedbackReport(db, 0);
    assert.equal(report.outputs.length, 2);
    assert.equal(report.outputs.find(row => row.exposure === "comparison").rated, 1);
    assert.equal(report.outputs.find(row => row.exposure === "applied").rated, 0);
    assert.equal(report.reasons[0].reason, "too_long");
    assert.doesNotMatch(JSON.stringify(report), /private comment/);
  } finally {
    db.close();
  }
});

test("authenticated feedback is editable, isolated, and independent of Reps", async () => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  try {
    const request = featureRequest(app, db);
    db.sqlite.exec(`INSERT INTO users(id) VALUES ('owner');
      INSERT INTO usage_requests (request_id, user_id, operation, admitted_date_utc, status,
        reservation_expires_at, settled_at, output_feature)
      VALUES ('output','owner','generation','2026-12-01','succeeded',0,unixepoch(),'enhance');`);
    const path = "/api/reply-feedback/output";
    assert.equal((await request("other", path, "PUT", { rating: "up" })).status, 404);
    assert.equal((await request("other", path)).status, 404);
    assert.equal((await request("other", path, "DELETE")).status, 404);
    assert.equal((await request("owner", path, "PUT", { rating: "down", reasons: ["too_long", "too_long"], comment: "Concise please" })).status, 200);
    let vote = await (await request("owner", path)).json();
    assert.deepEqual(vote.feedback, { rating: "down", reasons: ["too_long"], comment: "Concise please" });
    assert.equal((await request("owner", path, "PUT", { rating: "up" })).status, 200);
    vote = await (await request("owner", path)).json();
    assert.deepEqual(vote.feedback, { rating: "up", reasons: [], comment: "" });
    assert.equal((await request("owner", path, "DELETE")).status, 200);
    assert.equal((await request("owner", path, "DELETE")).status, 200);
    assert.deepEqual(await (await request("owner", path)).json(), { feedback: null });
    assert.equal(db.sqlite.prepare("SELECT count(*) AS total FROM daily_usage").get().total, 0);
  } finally {
    db.close();
  }
});

test("memory settings default off, cap storage, and isolate edits", async () => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  try {
    const request = featureRequest(app, db);
    const path = "/api/reply-memory";
    assert.deepEqual(await (await request("owner", path)).json(), { enabled: false, learnFromNotes: false, preferences: [], suggestions: [], limit: 40 });
    assert.equal((await request("owner", path, "PUT", { enabled: true })).status, 200);
    const first = await (await request("owner", `${path}/preferences`, "POST", { preference: "First style" })).json();
    assert.ok(first.id);
    assert.equal((await request("other", `${path}/preferences/${first.id}`, "PUT", { preference: "Cross-account edit" })).status, 409);
    for (let index = 1; index < 40; index++) {
      assert.equal((await request("owner", `${path}/preferences`, "POST", { preference: `Preference ${index}` })).status, 201);
    }
    assert.equal((await request("owner", `${path}/preferences`, "POST", { preference: "One too many" })).status, 409);
    assert.equal((await request("owner", path, "PUT", { enabled: false })).status, 200);
    assert.equal(await loadReplyMemory(db, "owner"), "");
    assert.equal((await (await request("owner", path)).json()).preferences.length, 40);
    assert.equal((await request("owner", path, "DELETE")).status, 200);
    assert.equal((await (await request("owner", path)).json()).preferences.length, 0);
  } finally {
    db.close();
  }
});

function featureRequest(app, db, bindings = {}) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  return (user, path, method = "GET", body, { signal, requestId } = {}) => {
    const now = Math.floor(Date.now() / 1000);
    const token = `${encode({ alg: "RS256" })}.${encode({ sub: user, exp: now + 3600, nbf: now - 1, iss: "https://clerk.onereply.app" })}.mock_signature`;
    return app.request(path, {
      method,
      signal,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(requestId && { "Idempotency-Key": requestId }) },
      body: JSON.stringify(body),
    }, { DB: db, ENVIRONMENT: "test", REPLY_MEMORY_ENABLED: "true", ...bindings });
  };
}

test("Generate, Refine and Enhance apply enabled memory and return rateable outputs", async () => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  const originalFetch = globalThis.fetch;
  const prompts = [];
  globalThis.fetch = async (_url, options) => {
    prompts.push(JSON.stringify(JSON.parse(options.body).messages));
    return Response.json({
      choices: [{ message: { content: "A useful reply." } }],
      usage: { prompt_tokens: 20, completion_tokens: 5, total_tokens: 25 },
    });
  };
  try {
    const bindings = { GROQ_API_KEY: "mock_groq", ENHANCEMENT_GROQ_MODEL: "openai/gpt-oss-20b" };
    const request = featureRequest(app, db, bindings);
    const user = "memory_generation";
    await request(user, "/api/reply-memory", "PUT", { enabled: true });
    await request(user, "/api/reply-memory/preferences", "POST", { preference: "Favor understated wordplay." });
    const inputs = [
      ["generate", { post: "A post about writing", take: "Keep this professional" }],
      ["refine", { draft: "Existing draft", action: "punchier" }],
      ["enhance", { draft: "Existing draft", action: "professional" }],
    ];
    for (const [feature, input] of inputs) {
      const response = await request(user, `/api/${feature}`, "POST", input);
      assert.equal(response.status, 200, feature);
      const { outputId } = await response.json();
      assert.ok(outputId);
      assert.match(prompts.at(-1), /Favor understated wordplay/);
      assert.match(prompts.at(-1), /take priority/);
      const metadata = db.sqlite.prepare("SELECT output_feature, memory_exposure FROM usage_requests WHERE request_id = ?").get(outputId);
      assert.equal(metadata.output_feature, feature);
      assert.equal(metadata.memory_exposure, "applied");
      assert.equal((await request(user, `/api/reply-feedback/${outputId}`, "PUT", { rating: "up" })).status, 200);
    }
    assert.equal((await request(user, "/api/enhance", "POST", { draft: "Existing draft", action: "grammar" })).status, 200);
    assert.doesNotMatch(prompts.at(-1), /Favor understated wordplay/);

    // Regression: freeform angle input sends action "custom" (e.g. "add emoji").
    const customRefine = await request(user, "/api/refine", "POST", { draft: "Existing draft", action: "custom", take: "add emoji" });
    assert.equal(customRefine.status, 200, "custom refine accepted");
    assert.match(prompts.at(-1), /add emoji/);

    await request(user, "/api/reply-memory", "PUT", { enabled: false });
    assert.equal((await request(user, "/api/generate", "POST", inputs[0][1])).status, 200);
    assert.doesNotMatch(prompts.at(-1), /Favor understated wordplay/);

    await request(user, "/api/reply-memory", "PUT", { enabled: true });
    const { selectReplyMemory } = await import("../src/services/reply-memory.ts");
    const holdout = await selectReplyMemory(db, user, "50");
    const experimentalRequest = featureRequest(app, db, { ...bindings, REPLY_MEMORY_HOLDOUT_PERCENT: "50" });
    const experimental = await experimentalRequest(user, "/api/enhance", "POST", inputs[2][1]);
    assert.equal(experimental.status, 200);
    const { outputId } = await experimental.json();
    const exposure = db.sqlite.prepare("SELECT memory_exposure FROM usage_requests WHERE request_id = ?").get(outputId).memory_exposure;
    assert.equal(exposure, holdout.exposure);
    assert.equal(prompts.at(-1).includes("Favor understated wordplay"), exposure === "applied");
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});


test("adaptive note learning discovers, merges, stages manual conflicts, and retracts on note deletion", async () => {
  const { default: app } = await import("../src/index.ts");
  const { runAdaptiveMemory } = await import("../src/services/reply-memory-adaptive.ts");
  const db = new SqliteD1();
  const originalFetch = globalThis.fetch;
  const classifierPrompts = [];
  let classifierResponse = null;
  let invalidPrimary = false;

  globalThis.fetch = async (_url, options) => {
    if (invalidPrimary && String(_url).includes("nvidia.com")) {
      return Response.json({ choices: [{ message: { content: "{incomplete" } }] });
    }
    const body = JSON.parse(options.body);
    const content = body.messages[0].content;
    classifierPrompts.push(Array.isArray(content) ? content[0].text : content);
    return Response.json({
      choices: [{ message: { content: JSON.stringify(classifierResponse) } }],
    });
  };

  try {
    const bindings = { NVIDIA_API_KEY: "mock_nvidia", NVIDIA_MODEL: "mock-model", GROQ_API_KEY: "mock_groq" };
    const request = featureRequest(app, db, bindings);
    const user = "adaptive_owner";
    db.sqlite.exec(`INSERT INTO users(id) VALUES ('${user}'), ('adaptive_other');
      INSERT INTO usage_requests (request_id, user_id, operation, admitted_date_utc, status,
        reservation_expires_at, settled_at, output_feature)
      VALUES ('n1','${user}','generation','2026-12-08','succeeded',0,unixepoch()-100,'generate'),
        ('n2','${user}','refine','2026-12-09','succeeded',0,unixepoch()-50,'refine'),
        ('n3','${user}','generation','2026-12-09','succeeded',0,unixepoch()-20,'enhance');`);

    assert.equal((await request(user, "/api/reply-memory", "PUT", { enabled: true, learnFromNotes: true })).status, 200);
    const manualPref = await (await request(user, "/api/reply-memory/preferences", "POST", { preference: "Keep tone dry." })).json();

    await request(user, "/api/reply-feedback/n1", "PUT", {
      rating: "down",
      reasons: ["too_ai"],
      comment: "Don't start my replies with Absolutely.",
    });
    await request(user, "/api/reply-feedback/n2", "PUT", {
      rating: "down",
      reasons: ["generic"],
      comment: "Start directly with my opinion instead of praising the post.",
    });

    classifierResponse = {
      preferences: [{ preference: "Start directly with an opinion. Avoid generic agreement.", evidence: [1, 2] }],
      suggestions: [],
      merges: [],
      conflicts: [],
    };
    await runAdaptiveMemory({ DB: db, REPLY_MEMORY_ENABLED: "true", ...bindings });

    assert.equal(classifierPrompts.length, 1);
    assert.match(classifierPrompts[0], /"rating":"down"/);
    assert.match(classifierPrompts[0], /"too_ai"/);

    let dash = await (await request(user, "/api/reply-memory/dashboard")).json();
    assert.equal(dash.preferences.length, 2);
    const learned = dash.preferences.find(p => p.source === "learned");
    assert.equal(learned.preference, "Start directly with an opinion. Avoid generic agreement.");
    assert.equal(learned.supportingCount, 2);

    // Feedback history endpoint lists user's notes and isolates other users
    const history = await (await request(user, "/api/reply-feedback")).json();
    assert.equal(history.items.length, 2);
    assert.equal((await (await request("adaptive_other", "/api/reply-feedback")).json()).items.length, 0);

    // Third note triggers manual-merge suggestion + in-place learned merge without overwriting manual preference
    await request(user, "/api/reply-feedback/n3", "PUT", {
      rating: "up",
      comment: "Always keep tone witty and crisp.",
    });
    classifierResponse = {
      preferences: [],
      suggestions: [],
      merges: [
        { targetId: manualPref.id, preference: "Keep tone dry and witty.", evidence: [1], reasonSummary: "Adds wit from note" },
        { targetId: learned.id, preference: "Start directly with an opinion; skip praise.", evidence: [1], reasonSummary: "Tightened wording" },
      ],
      conflicts: [],
    };
    invalidPrimary = true;
    const analyzeRes = await request(user, "/api/reply-memory/analyze", "POST");
    assert.equal(analyzeRes.status, 200);
    const analyzeSummary = await analyzeRes.json();
    assert.equal(analyzeSummary.mergedCount, 1);
    assert.equal(analyzeSummary.suggestionCount, 1);

    dash = await (await request(user, "/api/reply-memory/dashboard")).json();
    assert.equal(dash.preferences.find(p => p.id === manualPref.id).preference, "Keep tone dry.");
    assert.equal(dash.preferences.find(p => p.id === learned.id).preference, "Start directly with an opinion; skip praise.");
    assert.equal(dash.suggestions.length, 1);
    assert.equal(dash.suggestions[0].operation, "merge");

    // Accepting the merge suggestion updates the manual rule
    assert.equal((await request(user, `/api/reply-memory/suggestions/${dash.suggestions[0].id}`, "POST")).status, 200);
    dash = await (await request(user, "/api/reply-memory/dashboard")).json();
    assert.equal(dash.suggestions.length, 0);
    assert.equal(dash.preferences.find(p => p.id === manualPref.id).preference, "Keep tone dry and witty.");

    // Deleting one supporting feedback note retracts the learned preference automatically
    assert.equal((await request(user, "/api/reply-feedback/n1", "DELETE")).status, 200);
    dash = await (await request(user, "/api/reply-memory/dashboard")).json();
    assert.equal(dash.preferences.some(p => p.id === learned.id), false);
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});

test("adaptive learning retries in 5 minutes on provider error instead of locking for 24h", async () => {
  const { runAdaptiveMemory } = await import("../src/services/reply-memory-adaptive.ts");
  const db = new SqliteD1();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("rate limited", { status: 429 });

  try {
    db.sqlite.exec(`INSERT INTO users(id) VALUES ('retry_user');
      INSERT INTO reply_memory_settings (user_id, enabled, learn_from_notes) VALUES ('retry_user', 1, 1);
      INSERT INTO usage_requests (request_id, user_id, operation, admitted_date_utc, status,
        reservation_expires_at, settled_at, output_feature)
      VALUES ('r1','retry_user','generation','2026-12-09','succeeded',0,unixepoch(),'generate');
      INSERT INTO reply_feedback (output_id, rating, reasons, comment)
      VALUES ('r1','down','[]','Always keep replies crisp.');`);

    await runAdaptiveMemory({ DB: db, REPLY_MEMORY_ENABLED: "true", NVIDIA_API_KEY: "mock_nvidia" });
    const job = db.sqlite.prepare("SELECT available_at, unixepoch() AS now FROM reply_memory_note_jobs WHERE user_id = 'retry_user'").get();
    assert.ok(job.available_at <= job.now + 360);
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});

test("duplicate repair settles one credit and rejects a replay", async t => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  t.after(() => db.close());
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{ message: { content: ++calls === 1 ? "Same reply" : "A different reply" } }],
  }));
  const request = featureRequest(app, db, {
    GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock", REPLY_REPAIR_ENABLED: "true",
  });
  const send = () => request("repair_owner", "/api/generate", "POST",
    { post: "What do you think?", previousDrafts: ["Same reply"] }, {requestId: "repair_once"});
  const result = await (await send()).json();
  assert.equal(result.text, "A different reply");
  assert.equal(result.outputId, "repair_once");
  assert.equal(result.attempts, undefined);
  assert.equal((await send()).status, 409);
  assert.equal(calls, 2);
  const usage = db.sqlite.prepare("SELECT generation_count, generation_reserved FROM daily_usage").get();
  assert.equal(usage.generation_count, 1);
  assert.equal(usage.generation_reserved, 0);
});

test("cancelled generation and refinement release their reservations", async t => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  t.after(() => db.close());
  const request = featureRequest(app, db, { GROQ_API_KEY: "gsk_mock" });
  let controller;
  t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return Response.json({choices:[{message:{content:"Late reply"}}]});
  });
  for (const feature of ["generate", "refine"]) {
    controller = new AbortController();
    const body = feature === "generate" ? {post:"Test post"} : {draft:"Test draft", action:"punchier"};
    const response = await request("cancel_owner", "/api/" + feature, "POST", body, {signal:controller.signal});
    assert.equal(response.status, 204);
  }
  const usage = db.sqlite.prepare("SELECT * FROM daily_usage").get();
  for (const key of ["generation_count","generation_reserved","refine_count","refine_reserved"])
    assert.equal(usage[key], 0);
});

test("rankReplyMemory breaks ties deterministically and conflicting switches stay independent", async () => {
  const { rankReplyMemory } = await import("../src/services/reply-memory.ts");
  const { assembleReplyPrompt } = await import("../src/engine.ts");
  assert.deepEqual(
    rankReplyMemory(["First generic rule", "Second generic rule", "Use concrete Kubernetes metrics"], "kubernetes latency"),
    ["Use concrete Kubernetes metrics", "First generic rule", "Second generic rule"],
  );
  const { prompt: withAll } = assembleReplyPrompt({
    post: "Any advice for a first launch?",
    take: "one line about talking to users",
    userProfile: "### Writing Voice\nPrefer detailed breakdowns.",
    userGuidance: "Mention developer tools.",
    useMyVoice: true,
    replyMemory: formatReplyMemory(["Give replies a little more detail."], "launch"),
  });
  assert.match(withAll, /USER INPUT: one line about talking to users/);
  assert.match(withAll, /USER VOICE PROFILE/);
  assert.match(withAll, /CUSTOM GUIDANCE: Mention developer tools/);
  assert.match(withAll, /Give replies a little more detail/);

  const { prompt: voiceOff } = assembleReplyPrompt({
    post: "Any advice for a first launch?",
    take: "one line about talking to users",
    userProfile: "### Writing Voice\nPrefer detailed breakdowns.",
    userGuidance: "Mention developer tools.",
    useMyVoice: false,
    replyMemory: formatReplyMemory(["Give replies a little more detail."], "launch"),
  });
  assert.doesNotMatch(voiceOff, /USER VOICE PROFILE|CUSTOM GUIDANCE/);
  assert.match(voiceOff, /Give replies a little more detail/);
});

test("image-only drafts require usable media and reject generic fallback questions without charging", async t => {
  const { default: app } = await import("../src/index.ts");
  const db = new SqliteD1();
  t.after(() => db.close());
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({choices:[{message:{content:"REPLY: Hey Alex, what's the story behind that? 🙌"}}]});
  });
  const request = featureRequest(app, db, { GROQ_API_KEY:"gsk_mock", NVIDIA_API_KEY:"nvapi_mock" });
  const input = {post:"Alex", postAuthor:"Alex", hasImage:true};
  const send = () => request("image_owner", "/api/generate", "POST", input);
  assert.equal((await send()).status, 422);
  assert.equal(calls, 0);
  input.imageUrl = "https://pbs.twimg.com/media/example.jpg";
  assert.equal((await send()).status, 422);
  assert.equal(calls, 2);
  const usage = db.sqlite.prepare("SELECT * FROM daily_usage").get();
  assert.equal(usage.generation_count + usage.generation_reserved, 0);
});
