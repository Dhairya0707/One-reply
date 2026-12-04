# Dodo Payments integration design

Date: December 3, 2026. Status: test implementation in progress; production selling is disabled and not approved.

This is the payment-specific companion to [admin and billing foundation](admin-panel-and-billing-foundation.md). Recommendations below are OneReply design decisions unless explicitly attributed to provider documentation. Dashboard setup reported by the owner: OneReply brand and Creator product created; environment, draft/published state, brand ID and product ID still need verification. Website and policies are not live. No secrets belong in this document.

### Test deployment checkpoint (December 3, 2026)

- Test webhook URL: `https://onereply-api-test.dhairyadarji7867.workers.dev/api/webhooks/dodo`
- Test Worker health URL: `https://onereply-api-test.dhairyadarji7867.workers.dev/health`
- Isolated test D1: `onereply-test` (`c9aaeeb4-350b-4e1a-a426-4c5a5dcacf1c`). It was created empty and initialized from `apps/api/src/database/schema.sql`; production D1 was not touched.
- Test queues: `onereply-billing-events-test` and `onereply-billing-events-test-dlq`. Cloudflare accepted queue creation with 60-second retention; attempts to set longer retention were rejected. Treat this queue setup as short-lived testing only until retention is resolved.
- Current test Worker deployment: `69123013-b952-4a05-84bd-431768f550e3`; `DODO_BILLING_ENABLED=true` in the isolated test config. The web dev server points at this test API Worker; the browser must never call the webhook URL directly.
- Root-cause evidence: the test D1 inbox contained `subscription.active`, `subscription.updated`, and `subscription.renewed`; all exhausted seven queue attempts and no subscription was projected. Their signed payloads matched the configured business, brand, product, and existing Clerk user, but the checkout attempt ID was absent from this Worker’s D1. Five later attempts in this D1 are `unknown` with no session or checkout URL.
- The webhook projector now supports a verified Dodo event whose checkout attempt was created in a separate D1: it requires a verified signature, exact business/brand/product scope, server-authored OneReply user metadata, an existing non-deleted Clerk user, and rejects conflicts if an attempt row exists. The projector also marks a matching local attempt succeeded. A regression test covers the separate-D1 case.
- The test Worker currently lacks the `DODO_PAYMENTS_WEBHOOK_KEY` secret (its configured secret names are only `CLERK_SECRET_KEY` and `DODO_PAYMENTS_API_KEY`). A dummy unsigned POST returns HTTP 503 (`Webhook is not configured`). A Dodo signing key was exposed in a screenshot and must be rotated before configuring the replacement as a Cloudflare Secret. After that, replay the three failed subscription events from Dodo; verify their inbox rows reach `processed`, one active subscription appears in `onereply-test`, and the dashboard shows Creator with Manage billing.
- Checkout safeguards now scope active-subscription checks by environment/business/product, block new checkout while an attempt is unresolved, reuse the frontend idempotency key across retries, and poll billing after Dodo returns to the dashboard. Do not retry checkout while the existing Dodo subscription is being reconciled.
- Verification completed: API TypeScript check and focused Dodo billing suite pass (5/5); web TypeScript check passes. The live test Worker health endpoint returns HTTP 200. Signed webhook delivery and subscription projection remain unverified until the rotated webhook secret is installed and Dodo events are replayed.
- For Dodo test mode, register the URL above and subscribe to the subscription lifecycle events listed in section 12. After Dodo reveals its signing secret, set that Worker secret without putting it in this document or chat, then send a signed test delivery. The event inbox is durable in D1 before queue dispatch; subscription projection is handled by the queue consumer.
- The current API key, Clerk test credentials, test checkout, portal, customer mapping, and signed subscription event have not been remotely exercised. Do not treat the deployment as end-to-end billing acceptance.
- Webhook behavior is based on Dodo's current [delivery and signature guidance](https://docs.dodopayments.com/developer-resources/webhooks) and [subscription payload reference](https://docs.dodopayments.com/developer-resources/webhooks/intents/subscription).

## 1. Ownership and invariants

| System | Owns | Must not own |
| --- | --- | --- |
| Clerk | Identity, authentication, verified email, user lifecycle | Paid-plan truth or payment processing |
| Dodo | Customers, checkout, payments, subscription lifecycle, billing documents and portal | OneReply admin permissions or manual usage overrides |
| D1 | Identity-to-customer mapping, durable event inbox, subscription projection, effective access, audit and recovery jobs | Card details or unverified browser payment claims |
| Web and extension | Display server-resolved access and billing state | Granting paid access from redirects, local storage, email, metadata, or token plan claims |

Use one direction per concern: Clerk identity → D1; Dodo billing → D1; D1 → entitlement resolver → clients. Do not build circular plan synchronization through Clerk metadata. Any later Clerk metadata mirror is display-only, rebuildable and never read for authorization.

Preserve manual grants, custom limits, suspension and audit independently of subscription updates. Billing access changes never reset today's usage counters. All timestamps are UTC; money uses integer minor units and an explicit currency. Creator is public name; internal `pro` remains compatible. Free has no Dodo subscription.

## 2. Current code findings and prerequisites

- `apps/api/src/services/entitlements.ts` resolves base plan from `users.plan`; the `subscription` access-source type exists but no subscription query implements it. Table-query catches currently allow defaults: production billing/entitlement failures must be explicit unavailable states, not paid access or silent Free fallback.
- `apps/api/migrations/0002_entitlements_accounting_admin.sql` already defines `webhook_events`, but lacks environment/business scope, recoverable processing payload, leases and retry scheduling. Extend it; do not create a second competing inbox. Next migration number is 0003 if no intervening migration lands.
- `apps/api/src/routes/me.ts` deletes user data before deleting Clerk identity. Replace with a recoverable deletion workflow before enabling billing. Existing RESTRICT references also need an explicit retention/anonymization strategy.
- `apps/api/src/middleware/auth.ts` accepts extension tokens and simulated JWTs in development/test. Billing endpoints require a separate strict Clerk-session verifier with authorized-party checks: no guests, extension tokens, or structural JWT fallback, including sandbox billing. Extension token `iat` typing and legacy revocation behavior need correction before deletion is reliable.
- `apps/api/src/routes/me.ts` returns legacy plan; migrate account, usage, dashboard and extension to the same resolver.
- `dodopayments` ^2.63.1 and Dodo binding names exist; no billing handlers are mounted in `apps/api/src/index.ts`. Clerk backend is ^1.24.2: confirm the current verification helper is supported, and deliberately upgrade if needed.
- `apps/api/wrangler.json` points at a production D1 database, with no explicit staging separation or billing schedule. Provision a separate sandbox Worker/D1/Clerk instance and Dodo test configuration before integration testing.
- Policy routes `/terms`, `/privacy`, `/refund` contain drafts. Finalize actual service, renewals, cancellation, refunds, data processing and retention disclosures before live checkout.

## 3. Verified provider contracts

Dodo checkout uses `POST /checkouts` and `product_cart` with `product_id` and quantity. The inspected schema does not require a separate price ID. Remove `DODO_CREATOR_PRODUCT_PRICE_ID` if no actual API use is found; earlier setup advice requesting both IDs was unnecessary. The server selects the monthly Creator product and quantity 1. [Checkout reference](https://docs.dodopayments.com/api-reference/checkout-sessions/create).

Portal creation is `POST /customers/{customer_id}/customer-portal/session`, returning a link; `return_url` and `send_email` are supported. Use a fresh session per intentional click, `send_email=false`, and a server-selected return URL. The API is customer-scoped; do not assume a new brand isolates all portal data. [Portal reference](https://docs.dodopayments.com/api-reference/customers/create-customer-portal-session).

Verify Dodo's raw body with the SDK `webhooks.unwrap`, including `webhook-id`, `webhook-signature`, and `webhook-timestamp`; retain timestamp/replay validation. Dodo acknowledges 2xx and retries failures; use its header event ID for durable deduplication. [Webhook reference](https://docs.dodopayments.com/developer-resources/webhooks).

Dodo has active, renewed, updated, past_due, on_hold, paused, unpaused, plan_changed, cancelled, failed, expired and payment-method-update subscription events. `past_due` includes a grace window; subscription webhook payloads expose `past_due_ends_at`. [Event guide](https://docs.dodopayments.com/developer-resources/webhooks/intents/webhook-events-guide), [subscription payloads](https://docs.dodopayments.com/developer-resources/webhooks/intents/subscription).

Scheduled cancellation uses `cancel_at_next_billing_date`; the docs distinguish it from immediate cancellation. Do not use the removed `pause` field; use supported status transitions only if pause becomes a product feature. [Update subscription](https://docs.dodopayments.com/api-reference/subscriptions/patch-subscriptions). Subscription detail supplies billing dates and status; a future billing date alone is not proof of paid access. [Retrieve subscription](https://docs.dodopayments.com/api-reference/subscriptions/get-subscriptions).

Clerk webhooks are eventually consistent and can arrive out of order. Use verified `user.created`, `user.updated`, `user.deleted`; retrieve current identity when ordering matters. Use `verifyWebhook` from `@clerk/backend/webhooks` when supported by the chosen SDK; preserve raw body and `svix-*` headers. Primary email is selected by `primary_email_address_id`, not the first array element. [Sync guide](https://clerk.com/docs/guides/development/webhooks/syncing), [verification helper](https://clerk.com/docs/reference/backend/verify-webhook), [ordering guidance](https://clerk.com/docs/guides/development/webhooks/overview).

## 4. Data model

All provider identifiers and uniqueness constraints include provider environment and configured business/instance. Separate databases are the first boundary; scoped keys are defense in depth.

| Record | Fields and constraints to add |
| --- | --- |
| billing_customers | user ID, environment, business ID, Dodo customer ID, creation operation ID, sync state; unique user/environment/business and provider customer/environment/business |
| billing_products | internal plan, product/brand IDs, environment/business, expected currency/interval/amount, sellable flag, catalog version; retain mappings for retired products |
| billing_operations | ID, user, operation kind, request key, input fingerprint, provider result references, pending/unknown/succeeded/failed, lease/generation, next attempt, sanitized failure; unique scoped request key |
| checkout_attempts | operation/user/customer/product, provider session ID, creation and expiry, pending/complete/failed/expired/unknown, subscription reference; one checkout creation lock per user |
| subscriptions | provider subscription/customer/product/brand IDs, mapped user, raw and normalized status, cancellation flag, billing dates, paid-through evidence, grace deadline/evidence, latest sync time, revision; unique scoped subscription ID |
| billing_payments | provider payment ID, subscription/service period, amount/currency, success state, refunds total and dispute references; unique scoped payment ID |
| billing_adjustments | refund/dispute IDs and current state, affected payment/period, access decision and audit reference; avoid a historical refund revoking unrelated future paid periods |
| webhook_events (extend) | source/environment/business or instance, delivery ID, resource ID/type, event time, verified allowlisted payload, status, attempts, next attempt, lease expiry/token, receipt/process times, sanitized error; scoped uniqueness |
| account_lifecycle_jobs | user ID, deletion stages, billing stop confirmation, content purge and Clerk deletion progress, retries, retention/tombstone references |

Persist enough verified data to recover processing after acknowledgement. Default to a schema-validated allowlist rather than storing full webhook bodies with billing addresses. Bounded payload size (initial 256 KiB, verify against real fixtures), access restrictions and a proposed 30-day processed-inbox retention; unresolved events retained until resolved. Financial/audit retention and eventual anonymization need an explicit policy before launch.

D1 conditional writes and `batch()` implement locks, revision checks and atomic projection/inbox changes. Network calls stay outside batches. A read followed by an unconditional write is not concurrency control. [D1 transactions](https://developers.cloudflare.com/d1/worker-api/d1-database/).

## 5. Checkout flow and duplicate prevention

1. Strictly authenticate Clerk session, check account lifecycle and local DB availability; obtain verified primary email from Clerk only when needed for customer setup. Rate limit by user and IP.
2. Read catalog mapping and canonical existing subscriptions when state is stale. Active, grace, scheduled-cancel and unresolved billing attempts block a second purchase; show Manage billing or pending recovery instead. A complimentary user sees existing grant and may buy only through an explicit purchase action with clear billing disclosure.
3. Atomically acquire a per-user checkout lease and write the operation before external calls. Reuse a known pending session; do not accept user-supplied customer/product/price/user IDs or arbitrary return URLs.
4. Create a dedicated OneReply customer, persist its immutable mapping, and attach that customer to checkout. Never auto-link by email, including across the owner's other Dodo products. Add only opaque internal correlation IDs as server-authored metadata.
5. Create hosted checkout for the configured product. Store provider session ID and expiry. Use documented provider idempotency only after verifying support for each endpoint; an arbitrary header is not a guarantee. On a timeout after possible creation, mark unknown and reconcile by provider references/metadata before any new creation. Unknown results block replacement checkout until resolved or supported expiry is confirmed.
6. Return checkout link with no-store cache headers. A stale/abandoned session must be expired or demonstrably unpayable before replacement; do not assume the database lock prevents payment through two previously issued links.
7. Return page polls the authenticated attempt status for a bounded time (initial 60 seconds). Show pending if slow and allow later recovery. URL query parameters and checkout success UI never directly activate access. A server-side retrieval can feed the same projection worker used by webhooks.
8. If a real duplicate subscription still occurs through dashboard/manual changes or an old link, flag it, block new purchases and arrange audited cancellation/refund handling. Never silently stack allowances or charge twice deliberately.

Provider outage: preserve last valid, bounded access; return retryable billing errors. Do not extend paid access indefinitely or downgrade merely because a network call failed.

## 6. Portal and billing UI

`POST /api/billing/portal` resolves customer from the authenticated mapping, checks lifecycle and ownership, and issues a fresh provider link. Never take a customer ID from the browser. Do not log, persist as a permanent setting, or send portal URLs to analytics. Add `Cache-Control: no-store` and a restrictive referrer policy. If credentials can be cookies, enforce CSRF/Origin checks on mutations.

Verify in sandbox that a OneReply customer cannot see ShipID/WorldBid billing or another user's subscriptions. The portal reference offers no brand filter: dedicated customer records must actually stay distinct. If Dodo merges customers or exposes cross-product data, resolve with provider support or use a separate Dodo business before launch.

Dashboard billing must show subscription state, effective access separately (including owner grants), actual amount/currency/tax context, renewal or end date, last sync time and actions. Test invoice access, payment-method update, scheduled cancellation, cancellation reversal if supported, and return navigation in the real portal. Do not promise unavailable portal features; provide a supported API-backed action or support path if absent. Allow billing management for suspended paying accounts via strict identity auth even when generation is blocked; current shared middleware denies suspension too early.

After portal return, request a bounded canonical refresh through the billing sync worker. Show Updating until confirmed. Free/no-customer accounts see an upgrade action; missing customer for an existing payer is a repair state, not a new checkout. Renewal failure shows a deadline and payment recovery action. Cancellation screens distinguish ending renewal from losing current access. Launch supports one monthly plan; no annual switch, proration, seats, credits or pause controls in OneReply UI.

## 7. Durable webhook processing and reconciliation

Ingress: separate `/api/webhooks/dodo` and `/api/webhooks/clerk`, outside user-session auth; enforce POST, size/time limits, verify exact raw bytes with separate secrets, then validate schema and configured business/instance. Invalid signature → 401; oversized → 413; D1 insert failure → 503. Verified unrelated products in the same business are recorded as ignored and acknowledged. Unsupported event types are recorded and acknowledged without access mutation.

Only return 2xx after durable inbox insertion succeeds (or an existing durable duplicate is found). A duplicate received/failed row is still work for the processor, not evidence processing succeeded. Queue messages may accelerate processing; the D1 inbox and scheduled sweep guarantee recovery when enqueue fails. Never acknowledge and rely only on `waitUntil()` for business work. [Workers background-work guidance](https://developers.cloudflare.com/workers/best-practices/).

Processor: claim a bounded lease with a fencing token; serialize canonical reads per subscription. Fetch latest Dodo resource, validate customer/product/environment bindings, compute projection, commit projection and inbox outcome atomically under the matching lease/revision. A stale worker cannot overwrite a newer worker. Event time/delivery order is diagnostic, not a reliable provider version. Maintain a dirty-generation counter so an event arriving during a fetch triggers another canonical fetch before considering the resource caught up.

Grace deadlines need special care: check whether canonical retrieval includes the webhook's grace field. If not, apply a verified deadline only when it matches the current past_due episode/billing period; never allow an old episode to extend a new one. Missing/ambiguous deadline means pending reconciliation with bounded access from existing evidence; alert rather than invent a deadline.

Transient API/429/5xx failures: exponential backoff with jitter (initial 1m, 5m, 30m, 2h, 6h), obey Retry-After, track attempts. After a proposed 24h threshold, dead-letter for admin review and alert; retain recoverable event. Permanent ownership or catalog mismatch is quarantined. Manual replay uses the original verified record and same idempotent processor.

Proposed schedule: every 5m claim pending inbox and operations, recover expired leases, refresh subscriptions near paid/grace boundaries and unknown checkout results; nightly paginated inventory scan of all OneReply Dodo subscriptions/customers to discover missed events. Use persisted cursors, bounded batches and API-rate budgets. Confirm Worker scheduled handler and scheduler bindings in deployment. Reconcile even after provider retry windows close.

Subscribe to all documented subscription lifecycle events, payment succeeded/failed/processing/cancelled, refund succeeded/failed and dispute lifecycle events. Map financial events to their own records and trigger subscription reconciliation; a generic payment success is not unconditional Creator access. Add new event types through versioned handlers, never blanket plan updates.

## 8. Access and financial policy

These are proposed launch policies; owner decisions and sandbox proof are required for rows marked open.

| Provider condition | Recommended OneReply behavior |
| --- | --- |
| pending/failed first purchase | Free base access; checkout/payment recovery UI |
| active with validated period/evidence | Creator through confirmed entitlement end; refresh at boundary |
| renewed | Extend verified period once; daily usage remains unchanged |
| cancellation scheduled | Creator through confirmed period end; show date and no next renewal |
| past_due | Honor provider grace only through verified deadline; show recovery action; open: confirm business grace configuration |
| on_hold/expired/immediately cancelled | Remove subscription-derived access at effective boundary; preserve independent grants |
| paused | Reconcile current paid-period semantics before choosing entitlement end; pause is not offered by launch UI |
| recovered/unpaused | Recompute from current canonical state and evidence, clear obsolete grace condition |
| failed payment for unrelated/old period | Record it; do not revoke a newer valid paid period |
| full refund of current service period | Open: recommended revoke that period's paid entitlement and separately stop future renewal when refund intent requires it |
| partial/older-period refund | Open: retain current access unless an explicit audited decision says otherwise |
| dispute opened/lost/won | Open: recommended billing-derived hold on opened/lost; restore only after won/withdrawn and fresh eligibility check; decide whether abuse suspension also overrides gifts |
| unknown provider status/product | Quarantine, alert, no new paid grant; preserve only existing bounded eligibility |
| suspended/deletion pending | Product use blocked; billing recovery/cancellation remains possible |

Provider billing dates, paid periods, grace and end dates are stored separately. A refund does not automatically mean cancellation of future renewal. Cancellation is not a refund. A subscription ending is not grounds to erase admin grants. Retired product mappings remain valid for existing subscribers. Preserve existing `users.plan=pro` users via an explicit legacy access record during migration; once migrated, do not leave that column as a perpetual paid fallback.

## 9. Clerk synchronization and deletion

First authenticated request may provision D1 before Clerk webhook arrival. Use strict subject-based upsert that never overwrites billing, grants or status. Clerk created/updated events trigger current-user retrieval and update identity fields only. Dodo billing contact changes do not overwrite Clerk identity. A verified Clerk primary-email change may schedule a Dodo contact update for the mapped customer; it never reassigns billing ownership, and retries must use the current Clerk value.

Deleted identities get a minimal tombstone checked before any upsert or token minting. A delayed created/updated webhook or old extension token cannot recreate them. Separate Clerk instance IDs prevent test/prod collisions. Never merge two accounts because they share an email; account transfer needs a future explicit owner-approved workflow.

Deletion workflow: record request and revoke product/extension access → freeze new checkout → reconcile in-flight checkout and all subscriptions → stop future charges and confirm with Dodo → purge/anonymize product data per retention policy → delete Clerk identity → retain minimal billing/audit/tombstone and mark complete. Retry each stage independently. Recheck late-created subscriptions from in-flight checkout; deletion cannot be considered financially settled while a payable checkout is unresolved. Prefer provider session expiry if supported; otherwise retain a watch/reconciliation obligation through verified expiry.

Clerk Dashboard/external deletion starts the same billing cleanup even though the identity is already gone. A late payment after deletion never restores the account: quarantine, stop renewal, and route refund decision to support. If Dodo is unavailable, show deletion pending; never report completed cancellation. Decide and disclose how paid time is treated when deletion is requested.

## 10. Proposed implementation boundaries

| Surface | Contract |
| --- | --- |
| POST /api/billing/checkout | strict session; Creator intent only; application idempotency key; owned attempt/link |
| GET /api/billing/checkout/:attemptId | strict session; ownership; pending/complete/failed/expired/unknown |
| GET /api/billing/subscription | effective access plus billing projection, dates and sync freshness |
| POST /api/billing/portal | strict session; server-owned customer; fresh no-store URL |
| POST /api/billing/refresh | rate-limited sync request, no browser assertion of paid state |
| POST /api/webhooks/dodo and /clerk | signed public ingress, separate durable namespaces |
| Admin billing reads | paid vs effective access, provider references, safe dashboard links, pending operations/events |
| Admin replay/reconcile | owner permission, reason, idempotent operation and durable audit |

Place provider calls in `services/billing/dodo.ts`, normalization/sync in `services/billing/sync.ts`, checkout operations in `services/billing/checkout.ts`, ingress in `routes/webhooks.ts`, session endpoints in `routes/billing.ts`, and recovery in a scheduled handler. Exact file split can follow implementation needs. Direct admin refunds/cancellations are deferred until operation tracking, audit, confirmation and reconciliation are complete.

## 11. Configuration and observability

Sandbox and production each need: explicit Dodo environment, expected business/OneReply brand ID, Creator product ID, API key, Dodo webhook key, Clerk instance configuration and webhook signing secret, site/return origin, billing enabled flag, and separate D1. Secret values go into Worker secrets and ignored local development files. Verify catalog price is 499 USD minor units monthly, no trial, quantity 1; changes require explicit catalog configuration. Draft test product may need activation in test mode for checkout; verify rather than assuming draft is payable.

Umami: allowlisted checkout intent, checkout redirect and portal-open events only, with plan/placement; successful revenue and subscriptions come from D1, not browser analytics. Never export customer IDs, emails, session URLs or keys. Workers: request correlation, event/operation IDs with restricted access, retry age, quarantine count, API latency and reconciliation lag; sanitize provider errors. Langfuse remains AI tracing only and receives no payment payloads. No telemetry failure may change billing/access results.

Initial alerts: inbox older than 10m, unknown checkout older than 15m, failed deletion billing stop, mismatch/duplicate subscription, dead letter, and missing successful nightly scan. Tune thresholds with real traffic. Admin should show sync freshness and retry outcomes rather than claiming healthy based only on HTTP 200 ingress.

## 12. Delivery order and acceptance gates

1. Verify sandbox brand/product and environment; test key privately configured. Confirm separate staging D1 and Clerk instance. Record nonsecret IDs in environment config.
2. Add migration and strict billing-session verifier; migrate legacy paid access deliberately; implement inbox and recoverable operations. Confirm SDK support and Workers runtime compatibility.
3. Implement signed Clerk sync, tombstones and deletion recovery; then Dodo ingress, canonical synchronization, access projection and scheduled reconciliation.
4. Implement customer mapping, checkout and return flow; then portal and dashboard billing. Integrate usage/account/extension reads with resolver. Keep purchase flag disabled outside staging.
5. Execute acceptance matrix below in sandbox, including crash/replay cases and real portal behavior. Resolve policy decisions in section 8.
6. Publish approved policies and website; verify Dodo business approval, live product/brand, webhook deliveries and scheduler health. Independently configure live credentials/IDs; never copy test customer mappings. Enable production purchase only after a reviewed rollout; rollback disables new checkout while keeping webhooks, cancellation, portal and reconciliation operational.

| Required scenario | Expected result |
| --- | --- |
| Purchase, webhook before/after redirect, abandoned tab | Exactly one subscription projection; eventual Creator without depending on redirect |
| Bad/stale signature, changed raw body, wrong environment/business | No inbox acceptance/access mutation |
| Duplicate deliveries, out-of-order events, simultaneous workers | No duplicate effects or stale overwrite |
| Crash before/after receipt, provider call, DB commit, queue send | Replay/reconciliation completes safely; no lost acknowledged work |
| Two tabs/double-click, timeout after remote checkout creation, old payable link | Reuse or unresolved state; duplicate protection and remediation verified |
| Checkout/portal for another user's ID; guest/extension/forged JWT | Rejected; no data or billing link exposure |
| Same email across two users and other merchant products | No ownership merge or cross-product portal exposure |
| Grace start/end/recovery, immediate vs scheduled cancellation | Access follows verified boundaries; grants and usage retained |
| Partial/full refund, old-period dispute, recovery event | Idempotent period-scoped decision; no unrelated access loss |
| Owner quota edit/grant during renewal/cancellation | Override and gift survive subscription projection |
| Email update, Clerk deletion, delayed create webhook, old extension token | Correct identity sync; no resurrection or orphaned renewal |
| Delete during checkout, Dodo outage during deletion | Pending workflow resumes; late payment cannot restore deleted access |
| Missed webhooks, 429, dead letter, retired product, unknown status | Reconciliation/alerts and bounded access; no indefinite grants |
| Portal updates/invoices/cancel/return; suspended payer | Real supported billing management remains accessible |
| D1 failure, UTC renewal boundary, checkout disabled rollback | Explicit retry state, correct access end, ongoing billing cleanup |

Use actual D1-compatible integration tests for constraints/leases/batches, signed provider fixtures for webhook handling, and real sandbox checkout/portal exercises. These tests are implementation acceptance requirements; this planning change does not run payment tests or make external account changes.
