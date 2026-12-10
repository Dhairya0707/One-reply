import DodoPayments from "dodopayments";
import { createClerkClient } from "@clerk/backend";
import type { Bindings } from "../types";

/** Persist revocation before touching providers. A deleted user row is a tombstone. */
export async function requestAccountDeletion(env: Bindings, userId: string) {
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO account_deletions(user_id) VALUES(?)`).bind(userId),
    env.DB.prepare(`UPDATE users SET status='deleted',deleted_at=COALESCE(deleted_at,unixepoch()),
      ext_token_min_iat=unixepoch()+1,email=NULL,updated_at=unixepoch() WHERE id=?`).bind(userId),
  ]);
}

export async function processAccountDeletion(env: Bindings, userId: string) {
  const db=env.DB;
  const lease=await db.prepare(`UPDATE account_deletions SET lease_until=unixepoch()+120,attempts=attempts+1
    WHERE user_id=? AND status='pending' AND lease_until < unixepoch()`).bind(userId).run();
  if (!lease.meta?.changes) return;
  try {
    const customers=await db.prepare(`SELECT environment,business_id,customer_id FROM billing_customers WHERE user_id=?`)
      .bind(userId).all<{environment:"test_mode"|"live_mode";business_id:string;customer_id:string}>();
    for (const customer of customers.results) {
      if (!env.DODO_PAYMENTS_API_KEY || customer.environment!==env.DODO_PAYMENTS_ENVIRONMENT || customer.business_id!==env.DODO_BUSINESS_ID || !env.DODO_BRAND_ID || !env.DODO_CREATOR_PRODUCT_ID) {
        throw new Error("billing_cleanup_configuration");
      }
      const client=new DodoPayments({bearerToken:env.DODO_PAYMENTS_API_KEY,environment:customer.environment,timeout:15000,maxRetries:0});
      for await (const subscription of client.subscriptions.list({customer_id:customer.customer_id,brand_id:env.DODO_BRAND_ID,product_id:env.DODO_CREATOR_PRODUCT_ID})) {
        if (!["cancelled","expired","failed"].includes(subscription.status)) {
          await client.subscriptions.update(subscription.subscription_id,{status:"cancelled"});
        }
      }
    }
    // Unknown/pending checkouts may still produce a late subscription: keep the job pending.
    const unresolved=await db.prepare(`SELECT id FROM checkout_attempts WHERE user_id=? AND status IN ('creating','pending','unknown') LIMIT 1`).bind(userId).first();
    if (unresolved) throw new Error("checkout_cleanup_pending");
    if (!env.CLERK_SECRET_KEY) throw new Error("identity_cleanup_configuration");
    try { await createClerkClient({secretKey:env.CLERK_SECRET_KEY}).users.deleteUser(userId); }
    catch (error) { if ((error as {status?:number}).status!==404) throw error; }
    await db.batch([
      db.prepare(`DELETE FROM user_preferences WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM reply_memory_note_jobs WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM reply_memory_note_evidence WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM reply_memory_removals WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM reply_memory_preferences WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM reply_memory_settings WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM voice_profiles WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM daily_usage WHERE user_id=?`).bind(userId),
      db.prepare(`DELETE FROM usage_requests WHERE user_id=?`).bind(userId),
      db.prepare(`UPDATE account_deletions SET status='completed',completed_at=unixepoch(),lease_until=0,last_error=NULL WHERE user_id=?`).bind(userId),
    ]);
  } catch {
    await db.prepare(`UPDATE account_deletions SET lease_until=0,next_attempt_at=unixepoch()+300,last_error='provider_cleanup_pending' WHERE user_id=?`).bind(userId).run();
  }
}
