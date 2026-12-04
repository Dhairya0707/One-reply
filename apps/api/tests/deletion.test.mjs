import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SqliteD1 } from './helpers/sqlite-d1.mjs';
import { requestAccountDeletion, processAccountDeletion } from '../src/services/deletion.ts';
import { resolveEntitlements } from '../src/services/entitlements.ts';
test('deletion revokes access before a provider outage and persists a retry',async()=>{
 const db=new SqliteD1();
 try {
  await db.prepare("INSERT INTO users(id,email,plan) VALUES('user_delete','private@example.com','pro')").run();
  const env={DB:db,ENVIRONMENT:'production'};
  await requestAccountDeletion(env,'user_delete');
  await requestAccountDeletion(env,'user_delete');
  const user=await db.prepare('SELECT * FROM users').first();
  assert.equal(user.status,'deleted'); assert.equal(user.email,null); assert.ok(user.ext_token_min_iat>0);
  const entitlements=await resolveEntitlements(db,'user_delete',Date.now(),env);
  assert.equal(entitlements.limits.generation.effectiveLimit,0);
  await processAccountDeletion(env,'user_delete');
  const job=await db.prepare('SELECT * FROM account_deletions').first();
  assert.equal(job.status,'pending'); assert.equal(job.attempts,1); assert.ok(job.next_attempt_at>0);
 } finally {db.close();}
});
test('billing references survive deletion request without foreign-key failure',async()=>{
 const db=new SqliteD1();
 try {
  await db.prepare("INSERT INTO users(id) VALUES('user_delete')").run();
  await db.prepare("INSERT INTO billing_customers(user_id,environment,business_id,customer_id) VALUES('user_delete','test_mode','business','customer')").run();
  await requestAccountDeletion({DB:db},'user_delete');
  assert.equal((await db.prepare('SELECT status FROM users').first()).status,'deleted');
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM billing_customers').first()).n,1);
 } finally {db.close();}
});
