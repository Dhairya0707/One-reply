import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SqliteD1 } from './helpers/sqlite-d1.mjs';
import { reserveQuota, settleQuotaSuccess, releaseQuotaFailure } from '../src/services/accounting.ts';

const input = { requestId:'request-1',userId:'user_quota',operation:'generation',dateUtc:'2026-12-04',policyVersion:1,effectiveLimit:1 };
async function database() {
  const db = new SqliteD1();
  await db.prepare('INSERT INTO users(id) VALUES(?)').bind(input.userId).run();
  return db;
}
test('admission enforces the final slot and duplicate IDs do not reserve twice',async()=>{
  const db=await database();
  try {
    assert.equal((await reserveQuota(db,input)).admitted,true);
    assert.equal((await reserveQuota(db,input)).duplicate,true);
    assert.equal((await reserveQuota(db,{...input,requestId:'request-2'})).admitted,false);
    assert.equal((await db.prepare('SELECT generation_reserved FROM daily_usage').first()).generation_reserved,1);
  } finally { db.close(); }
});
test('success, retry and subsequent failure charge exactly once',async()=>{
  const db=await database();
  try {
    await reserveQuota(db,input);
    for(let i=0;i<2;i++) await settleQuotaSuccess(db,input.requestId,input.userId,input.operation,input.dateUtc);
    await releaseQuotaFailure(db,input.requestId,input.userId,input.operation,input.dateUtc,'late_failure');
    const row=await db.prepare('SELECT generation_count,generation_reserved FROM daily_usage').first();
    assert.equal(row.generation_count,1); assert.equal(row.generation_reserved,0);
  } finally { db.close(); }
});
test('failure is idempotent and incorrect ownership cannot settle another request',async()=>{
  const db=await database();
  try {
    await reserveQuota(db,input);
    await settleQuotaSuccess(db,input.requestId,'user_other',input.operation,input.dateUtc);
    assert.equal((await db.prepare('SELECT status FROM usage_requests').first()).status,'reserved');
    for(let i=0;i<2;i++) await releaseQuotaFailure(db,input.requestId,input.userId,input.operation,input.dateUtc,'provider_failed');
    const row=await db.prepare('SELECT generation_count,generation_reserved FROM daily_usage').first();
    assert.equal(row.generation_count,0); assert.equal(row.generation_reserved,0);
    assert.equal((await reserveQuota(db,{...input,requestId:'replacement'})).admitted,true);
  } finally { db.close(); }
});
test('interruption inside admission rolls back reservation and request together',async()=>{
  const db=await database();
  try {
    db.sqlite.exec("CREATE TRIGGER interrupt_admission BEFORE INSERT ON usage_requests BEGIN SELECT RAISE(ABORT,'injected failure'); END");
    await assert.rejects(reserveQuota(db,input),/injected failure/);
    assert.equal(await db.prepare('SELECT * FROM daily_usage').first(),null);
    assert.equal(await db.prepare('SELECT * FROM usage_requests').first(),null);
  } finally { db.close(); }
});
