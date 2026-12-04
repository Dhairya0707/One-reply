import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SqliteD1 } from './helpers/sqlite-d1.mjs';
import { resolveEntitlements } from '../src/services/entitlements.ts';
const env={ENVIRONMENT:'production',DODO_PAYMENTS_ENVIRONMENT:'test_mode',DODO_BUSINESS_ID:'business',DODO_CREATOR_PRODUCT_ID:'product'};
test('production subscription database failure returns unavailable, not Free',async()=>{
 const db=new SqliteD1();
 try {
  await db.prepare("INSERT INTO users(id) VALUES('user_entitlement')").run();
  db.sqlite.exec('DROP TABLE subscriptions');
  await assert.rejects(resolveEntitlements(db,'user_entitlement',Date.now(),env),e=>e.status===503);
 } finally {db.close();}
});
test('subscription expiry compares instants including same-day ISO dates',async()=>{
 const db=new SqliteD1();
 try {
  await db.prepare("INSERT INTO users(id) VALUES('user_entitlement')").run();
  await db.prepare(`INSERT INTO subscriptions(environment,business_id,subscription_id,user_id,customer_id,product_id,status,current_period_end)
   VALUES('test_mode','business','subscription','user_entitlement','customer','product','active','2026-12-04T08:00:00Z')`).run();
  assert.equal((await resolveEntitlements(db,'user_entitlement',Date.parse('2026-12-04T07:59:59Z'),env)).effectivePlan,'pro');
  assert.equal((await resolveEntitlements(db,'user_entitlement',Date.parse('2026-12-04T08:00:01Z'),env)).effectivePlan,'free');
 } finally {db.close();}
});
test('production grant-table failure cannot silently drop manual access',async()=>{
 const db=new SqliteD1();
 try {
  await db.prepare("INSERT INTO users(id) VALUES('user_entitlement')").run();
  db.sqlite.exec('DROP TABLE user_access_grants');
  await assert.rejects(resolveEntitlements(db,'user_entitlement',Date.now(),{ENVIRONMENT:'production'}),e=>e.status===503);
 } finally {db.close();}
});
