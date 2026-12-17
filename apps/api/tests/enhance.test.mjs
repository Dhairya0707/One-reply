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
    assert.equal(res.status,502);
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
