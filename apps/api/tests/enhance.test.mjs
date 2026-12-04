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
