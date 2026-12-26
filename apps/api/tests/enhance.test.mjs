import { test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.ts';
import { SqliteD1 } from './helpers/sqlite-d1.mjs';

function token(user) {
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return `${enc({alg:'RS256',typ:'JWT'})}.${enc({sub:user,exp:now+3600,nbf:now-1,iss:'https://clerk.onereply.app'})}.mock_signature`;
}
const request = (user, key, draft = 'A draft?') => ({ method:'POST', headers:{ Authorization:`Bearer ${token(user)}`, 'Content-Type':'application/json', 'Idempotency-Key':key }, body:JSON.stringify({draft,action:'grammar'}) });

test('enhancement uses the generation allowance, protects retries, and keeps other meters separate', async () => {
  const db = new SqliteD1();
  const env = { DB:db, ENVIRONMENT:'test', GROQ_API_KEY:'gsk_mock_enhance', ENHANCEMENT_GROQ_MODEL:'openai/gpt-oss-20b' };
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ choices:[{message:{content:'A draft?\nSecond line.'}}], usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15} }), {status:200,headers:{'Content-Type':'application/json'}});
  try {
    const res = await app.request('/api/enhance', request('enhance_user','enhance-1'), env);
    assert.equal(res.status,200);
    assert.equal((await res.json()).text,'A draft?\nSecond line.');
    assert.equal((await app.request('/api/enhance',request('enhance_user','enhance-1'),env)).status,409);
    const row = await db.prepare('SELECT generation_count, refine_count, voice_analysis_count FROM daily_usage WHERE user_id=?').bind('enhance_user').first();
    assert.deepEqual([row.generation_count,row.refine_count,row.voice_analysis_count],[1,0,0]);
    await db.prepare('UPDATE daily_usage SET generation_count=20 WHERE user_id=?').bind('enhance_user').run();
    assert.equal((await app.request('/api/enhance',request('enhance_user','enhance-2'),env)).status,429);
  } finally { globalThis.fetch = oldFetch; db.close(); }
});

test('enhancement rejects empty drafts without reserving quota', async () => {
  const db = new SqliteD1();
  try {
    const res = await app.request('/api/enhance',request('empty_user','empty-1','  '),{DB:db,ENVIRONMENT:'test'});
    assert.equal(res.status,400);
    assert.equal(await db.prepare('SELECT * FROM daily_usage WHERE user_id=?').bind('empty_user').first(),null);
  } finally { db.close(); }
});

test('custom enhancement follows the typed instruction and uses the generation allowance', async () => {
  const db = new SqliteD1();
  const env = { DB:db, ENVIRONMENT:'test', GROQ_API_KEY:'gsk_mock_enhance', ENHANCEMENT_GROQ_MODEL:'openai/gpt-oss-20b' };
  const prompts = [];
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => { prompts.push(JSON.stringify(JSON.parse(options.body).messages)); return new Response(JSON.stringify({ choices:[{message:{content:'Enhanced draft.'}}], usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15} }), {status:200,headers:{'Content-Type':'application/json'}}); };
  const customRequest = (body, key) => ({ method:'POST', headers:{ Authorization:`Bearer ${token('custom_user')}`, 'Content-Type':'application/json', 'Idempotency-Key':key }, body:JSON.stringify(body) });
  try {
    const res = await app.request('/api/enhance', customRequest({draft:'Existing draft', action:'custom', instruction:'add an emoji', post:'A post'}, 'custom-1'), env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).text, 'Enhanced draft.');
    assert.match(prompts.at(-1), /add an emoji/);
    assert.match(prompts.at(-1), /change only what it asks for/);
    const row = await db.prepare('SELECT generation_count, refine_count FROM daily_usage WHERE user_id=?').bind('custom_user').first();
    assert.deepEqual([row.generation_count, row.refine_count], [1, 0]);

    // Missing instruction for custom edits is rejected before any quota reservation.
    const missing = await app.request('/api/enhance', customRequest({draft:'Existing draft', action:'custom'}, 'custom-2'), env);
    assert.equal(missing.status, 400);
    const after = await db.prepare('SELECT generation_count FROM daily_usage WHERE user_id=?').bind('custom_user').first();
    assert.equal(after.generation_count, 1);
  } finally { globalThis.fetch = oldFetch; db.close(); }
});

test('provider failure releases the shared reservation without charging', async () => {
  const db = new SqliteD1();
  try {
    const env = { DB:db, ENVIRONMENT:'test', ENHANCEMENT_GROQ_MODEL:'openai/gpt-oss-20b' };
    const res = await app.request('/api/enhance',request('failure_user','failure-1'),env);
    assert.equal(res.status,503);
    assert.equal((await res.json()).code, "DRAFT_UNAVAILABLE");
    const row = await db.prepare('SELECT generation_count, generation_reserved FROM daily_usage WHERE user_id=?').bind('failure_user').first();
    assert.equal(row.generation_count,0);
    assert.equal(row.generation_reserved,0);
  } finally { db.close(); }
});

test('Add humor can continue the original format while ordinary edits keep their scope', async t => {
  const env = { ENVIRONMENT: 'test', GROQ_API_KEY: 'gsk_mock_refine' };
  let prompt;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    prompt = JSON.stringify(JSON.parse(options.body).messages);
    const content = prompt.includes('tiny original comeback') ? '[[hex:Hi]]' : 'Hello';
    return Response.json({ choices: [{ message: { content } }] });
  });
  for (const [action, expected] of [['witty', '48 69'], ['shorter', 'Hello']]) {
    const init = request('refine_user', 'refine-format-' + action);
    init.body = JSON.stringify({ draft: 'Hello there', post: '48 65 6c 6c 6f', action });
    const res = await app.request('/api/refine', init, env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).text, expected);
  }
});

test('side-panel custom refinement keeps requested emoji and every line of the edited draft', async () => {
  const draft = 'me in hometown:\nrent, 0\ncommute, 0\nfood, 0\nshopping, 0\ntotal, 0';
  const edited = 'me in my hometown 🏡\n\n🏠 Rent: ₹0\n🚌 Commute: ₹0\n🍽️ Food: ₹0\n🛍️ Shopping: ₹0\n\nTotal: ₹0 😭';
  const env = { ENVIRONMENT: 'test', GROQ_API_KEY: 'gsk_mock_refine' };
  const oldFetch = globalThis.fetch;
  let prompt = '';
  globalThis.fetch = async (_url, options) => {
    prompt = JSON.stringify(JSON.parse(options.body).messages);
    return Response.json({ choices: [{ message: { content: edited } }] });
  };

  try {
    const init = request('refine_user', 'refine-format', draft);
    init.body = JSON.stringify({
      draft, action: 'custom', take: 'use emoji and format it properly',
      post: 'Me trying to survive in Delhi', allowEmoji: false,
      parentContext: 'Earlier posts in order (oldest first):\n@a: It costs ₹64k in Delhi.',
      threadComments: [{ handle: '@b', text: 'Rent is the biggest expense.' }],
    });
    const res = await app.request('/api/refine', init, env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).text, edited);
    assert.match(prompt, /use emoji and format it properly/);
    assert.doesNotMatch(prompt, /Strictly zero emojis/);
    assert.match(prompt, /Earlier posts in order/);
    assert.match(prompt, /Rent is the biggest expense/);
  } finally {
    globalThis.fetch = oldFetch;
  }
});

test('side-panel steering replaces stronger claims from the existing draft', async () => {
  const env = { ENVIRONMENT: 'test', GROQ_API_KEY: 'gsk_mock_refine' };
  const oldFetch = globalThis.fetch;
  const edited = 'Claude is genuinely good. It’ll definitely help.';
  let prompt = '';
  globalThis.fetch = async (_url, options) => {
    prompt = JSON.stringify(JSON.parse(options.body).messages);
    return Response.json({ choices: [{ message: { content: edited } }] });
  };
  try {
    const init = request('refine_user', 'refine-new-point');
    init.body = JSON.stringify({
      draft: 'Claude is the only one that actually helps me ship stuff 💀',
      action: 'custom',
      take: 'he is actually so good and will definatliy help',
      post: 'Claude pulled up and ended the entire AI debate.',
    });
    const res = await app.request('/api/refine', init, env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).text, edited);
    assert.match(prompt, /he is actually so good and will definatliy help/);
    assert.match(prompt, /replace conflicting or stronger claims from the old draft/);
    assert.match(prompt, /Expected usefulness does not imply past or current use/);
  } finally { globalThis.fetch = oldFetch; }
});

test('Fix grammar preserves lowercase, code switching, line breaks and emoji', async t => {
  const draft = "i dont like social media na\nbut i wanna grow here ❤️‍🔥";
  const corrected = draft.replace("dont", "don't");
  const prompts = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    prompts.push(JSON.stringify(JSON.parse(init.body).messages));
    return Response.json({choices:[{message:{content:corrected}}]});
  });
  const res = await app.request('/api/enhance', request('lowercase','grammar-case',draft),
    {ENVIRONMENT:'test',GROQ_API_KEY:'gsk_mock',ENHANCEMENT_GROQ_MODEL:'openai/gpt-oss-20b'});
  assert.equal((await res.json()).text, corrected);
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /minimal changes/);
});

test('inline edits protect perspective, repair once, and charge only for a usable result', async t => {
  const db = new SqliteD1();
  t.after(() => db.close());
  const env = { DB:db, ENVIRONMENT:'test', GROQ_API_KEY:'gsk_mock', ENHANCEMENT_GROQ_MODEL:'openai/gpt-oss-20b' };
  const replies = [], prompts = [];
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    prompts.push(JSON.stringify(JSON.parse(init.body).messages));
    assert.ok(init.signal);
    return Response.json({ choices:[{message:{content:replies.shift()}}] });
  });
  async function edit(action, draft, outputs, fields = {}) {
    const req = request('edit_test',crypto.randomUUID());
    const params = action === 'polish' ? {action:'grammar',inlineDraft:true} : {action};
    req.body = JSON.stringify({...params,draft,...fields});
    replies.push(...outputs);
    const res = await app.request('/api/enhance',req,env);
    assert.equal(res.status,200);
    assert.equal(replies.length,0);
    return res.json();
  }
  function checkUsage(n) {
    const row = db.sqlite.prepare("SELECT generation_count, generation_reserved FROM daily_usage WHERE user_id='edit_test'").get();
    assert.deepEqual([row.generation_count,row.generation_reserved],[n,0]);
  }
  const original = 'I am a person who dont like using social media , but I cant be that person here na in order to grow';
  const advice = "you don't have to perform, just show up when it feels right.";
  const refined = "I don't like using social media, but I need to grow here.";
  const polished = await edit('polish', original, [advice,refined], {post:'Just be who you are',references:{quote:'Earlier comment'}});
  assert.equal(polished.text,refined);
  assert.match(prompts[0],/Earlier comment/);
  assert.match(prompts[1],/first-person perspective/);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM ai_attempts WHERE request_id=?').get(polished.outputId).n,2);
  checkUsage(1);
  const clean = "i don't like social media";
  const same = await edit('grammar',clean,["I don't like social media"]);
  assert.equal(same.noChange,true);
  assert.match(same.message,/No grammar/);
  assert.equal(prompts.length,3);
  assert.equal((await edit('polish',original,[advice,advice])).noChange,true);
  assert.equal((await edit('shorter',clean,[clean,clean+'!'])).noChange,true);
  assert.equal((await edit('longer',clean,[clean,'i dislike it'])).noChange,true);
  assert.equal((await edit('rephrase',clean,[clean+'!',clean+'.'])).noChange,true);
  checkUsage(1);
  const shorter = await edit('shorter',original,[original,refined]);
  assert.equal(shorter.text,refined);
  assert.match(prompts.at(-1),/25% shorter/);
  const longer = await edit('longer',refined,[original.replace('dont',"don't").replace('cant',"can't")]);
  assert.ok(longer.text.length > refined.length);
  assert.equal((await edit('grammar','i dont mind it na',["I don't mind it — na"])).text,"i don't mind it, na");
  checkUsage(4);
});

test('guided inline writing can ask the author a question while ordinary sidepanel answers stay answer-first', async t => {
  const env = { ENVIRONMENT:'test', GROQ_API_KEY:'gsk_mock', NVIDIA_API_KEY:'nvapi_mock', REPLY_REPAIR_ENABLED:'true' };
  const prompts = [];
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    prompts.push(JSON.stringify(JSON.parse(init.body).messages));
    const content = prompts.length === 1
      ? 'REPLY: Great question! Is there a team plan — and what does it cost?'
      : 'REPLY: I use the free plan.';
    return Response.json({choices:[{message:{content}}]});
  });
  const post = 'Which plan do you use?';
  const req = request('guided','inline-ask');
  req.body = JSON.stringify({
    post, take:'For this post, ask something about pricing', takeIsInstruction:true,
    tactic:'contrarian',quoteContext:'Plans for small teams',parentContext:'Launch notes',
    threadComments:[{handle:'@a',text:'The free plan is live.'}],
  });
  const response = await app.request('/api/generate',req,env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).text,'Is there a team plan, and what does it cost?');
  assert.equal(prompts.length,1);
  assert.match(prompts[0],/WRITING REQUEST/);
  assert.match(prompts[0],/ask it directly/);
  assert.match(prompts[0],/Plans for small teams/);
  assert.match(prompts[0],/Launch notes/);
  assert.match(prompts[0],/The free plan is live/);
  assert.match(prompts[0],/Never add em dashes/);
  assert.doesNotMatch(prompts[0],/ZERO counter-questions|Never deflect|TACTIC: Contrarian/);
  req.body = JSON.stringify({post,take:'I use the free plan.'});
  const panel = await app.request('/api/generate',req,env);
  assert.equal((await panel.json()).text,'I use the free plan.');
  assert.match(prompts[1],/Never deflect with a counter-question/);
  assert.doesNotMatch(prompts[1],/WRITING REQUEST/);
});

test("Enhance uses Qwen when GPT-OSS 20B is rate limited", async t => {
  const models = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    models.push(JSON.parse(init.body).model);
    return models.length === 1 ? new Response("", { status: 429 })
      : Response.json({ choices: [{ message: { content: "This is my draft." } }] });
  });
  const response = await app.request("/api/enhance", request("fallback_user", "fallback-1", "This is my draft"), {
    ENVIRONMENT: "test", GROQ_API_KEY: "mock_fallback", ENHANCEMENT_GROQ_MODEL: "openai/gpt-oss-20b",
  });
  assert.equal(response.status, 200);
  assert.deepEqual(models, ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"]);
  assert.equal((await response.json()).text, "This is my draft.");
});

test("Enhance enforces 280-char ceiling on standard drafts and forwards previousDrafts on retry", async t => {
  let sentPrompt = "";
  t.mock.method(globalThis, "fetch", async (_, init) => {
    sentPrompt = JSON.stringify(JSON.parse(init.body).messages);
    return Response.json({ choices: [{ message: { content: "Fresh punchy variation." } }] });
  });
  const init = request("retry_user", "retry-1", "Original short draft");
  init.body = JSON.stringify({
    draft: "Original short draft",
    action: "witty",
    previousDrafts: ["First witty take."],
  });
  const response = await app.request("/api/enhance", init, {
    ENVIRONMENT: "test", GROQ_API_KEY: "gsk_mock", ENHANCEMENT_GROQ_MODEL: "openai/gpt-oss-20b",
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).text, "Fresh punchy variation.");
  assert.match(sentPrompt, /under 280 characters/);
  assert.match(sentPrompt, /First witty take/);
});

test("Stripping banned handshake emoji removes its skin-tone modifier cleanly without leaving an orphan square", async t => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ message: { content: "google takes their time 🤝🏻" } }] })
  );
  const init = request("emoji_user", "emoji-1");
  init.body = JSON.stringify({ post: "Would you try Gemini Bots?", take: "say google is late but best" });
  const res = await app.request("/api/generate", init, { ENVIRONMENT: "test", GROQ_API_KEY: "gsk_mock" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).text, "google takes their time");
});

test("Refine retry avoids repeating previousDrafts and performs a diversity retry if verbatim duplicate occurs", async t => {
  const prompts = [];
  const outputs = ["Same refined take.", "Fresh refined angle."];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    prompts.push(JSON.stringify(JSON.parse(init.body).messages));
    return Response.json({ choices: [{ message: { content: outputs.shift() } }] });
  });
  const init = request("refine_retry_user", "refine-retry-1");
  init.body = JSON.stringify({
    draft: "Original draft",
    action: "custom",
    take: "punchier",
    post: "Shipping v2",
    previousDrafts: ["Original draft", "Same refined take."],
  });
  const res = await app.request("/api/refine", init, { ENVIRONMENT: "test", GROQ_API_KEY: "gsk_mock" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).text, "Fresh refined angle.");
  assert.equal(prompts.length, 2);
  assert.match(prompts[0], /AVOID REPEATING PREVIOUS VERSIONS/);
  assert.match(prompts[1], /repeated an earlier draft verbatim/);
});

test("Retries and tone pills instruct the model not to cling to the same emoji across trials", async t => {
  const prompts = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    prompts.push(JSON.stringify(JSON.parse(init.body).messages));
    return Response.json({ choices: [{ message: { content: "Google takes time but nails execution." } }] });
  });
  const env = { ENVIRONMENT: "test", GROQ_API_KEY: "gsk_mock", ENHANCEMENT_GROQ_MODEL: "openai/gpt-oss-20b" };

  // 1. /api/enhance tone pill on a draft ending with 💀
  const enhReq = request("emoji_stick_user", "emoji-stick-1");
  enhReq.body = JSON.stringify({ draft: "google may do it late but its always the best one 💀", action: "professional" });
  assert.equal((await app.request("/api/enhance", enhReq, env)).status, 200);
  assert.match(prompts[0], /Adapt or drop 💀/);

  // 2. /api/refine retry with repeated emoji in draft/previousDrafts
  const refReq = request("emoji_stick_user", "emoji-stick-2");
  refReq.body = JSON.stringify({
    draft: "google takes their time 💀",
    action: "shorter",
    post: "Would you try Gemini Bots?",
    previousDrafts: ["google takes their time 💀"],
  });
  assert.equal((await app.request("/api/refine", refReq, env)).status, 200);
  assert.match(prompts[1], /Do not blindly keep or repeat 💀/);

  // 3. /api/generate retry with repeated emoji in previousDrafts
  const genReq = request("emoji_stick_user", "emoji-stick-3");
  genReq.body = JSON.stringify({
    post: "Would you try Gemini Bots?",
    previousDrafts: ["definitely worth a try 👀"],
  });
  assert.equal((await app.request("/api/generate", genReq, env)).status, 200);
  assert.match(prompts[2], /Recent drafts already used 👀/);
});
