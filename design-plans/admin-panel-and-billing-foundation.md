# OneReply admin panel and billing foundation

Date: December 2, 2026. Status: proposed implementation plan based on the current working tree. Scope: owner operations, user access, usage accounting, Umami analytics, Cloudflare Workers observability, Langfuse AI tracing, and the foundation for payment integration.

OneReply can support flexible administration on the existing Next.js, Hono Workers, D1, and Clerk stack. Build a shared service for resolving each user's access and limits, then build the admin panel on top of it. Connect payments to the same service afterward. Payment state, complimentary access, and individual quota changes must remain separate so that a renewal or cancellation cannot silently remove an intentional admin override.

Use Umami for lightweight website analytics, native Cloudflare Workers logs/metrics/traces for backend observability, and Langfuse for AI observations and evaluation. Include their instrumentation boundaries in the foundation work. D1 remains authoritative for user access, usage, payments, and audit history; telemetry availability never decides those outcomes.

## Current architecture review

| Area | Present behavior | Required change |
| --- | --- | --- |
| Identity | Clerk verifies web sessions; API also accepts custom extension tokens | Separate strict admin authentication; sync identity lifecycle |
| Users | D1 `users` stores ID, email, `free` or `pro`, timestamps | Account status, last activity, admin membership, access sources |
| Usage | `daily_usage` records generations and refinements per user and UTC date | Reservations, request IDs, voice analysis, operational outcomes |
| Limits | Shared environment defaults: 20 Free generations/day, 500 Pro/day | Database plan policies and per-user overrides |
| Refinements | Daily limit is five times the generation allowance: 100 Free or 2,500 Pro | Explicit, independently editable refinement allowance |
| Voice analysis | Authenticated NVIDIA call with input caps | Daily allowance, burst control, usage accounting |
| User dashboard | Reads usage/preferences/voice; provides export and deletion | Show resolved limits and access sources; later add billing |
| Admin | No admin routes, permission model, or screens | Protected owner console and audited mutations |
| Billing | No integrated checkout, subscription store, or webhook handler | Provider adapter, verified events, reconciliation, customer portal |
| Analytics and observability | Wrangler enables Workers logs, invocation logs, and traces; no Umami or Langfuse integration found in the application source/dependencies | Add website analytics, structured backend instrumentation, and AI tracing with shared correlation |
| Content privacy | No D1 tables for posts, prompts, or generated replies | Keep operational analytics free of writing content |

Code anchors:

- `apps/api/src/database/schema.sql`: current four tables.
- `apps/api/src/middleware/auth.ts`: user upsert and database plan lookup on each authenticated request. Existing conflict handling preserves `users.plan`; it does not reset existing paid users to Free.
- `apps/api/src/routes/generate.ts`: quota read before inference, successful usage increment afterward.
- `apps/api/src/routes/refine.ts`: separate refinement count, derived allowance, same quota race.
- `apps/api/src/routes/voice.ts`: analysis route has no daily allowance.
- `apps/api/src/routes/usage.ts`: repeats the plan-to-limit calculation and returns today's counts.
- `apps/api/src/routes/auth.ts`: 90-day extension token issuance; an existing extension token can obtain another token.
- `apps/api/src/routes/me.ts`: exports current tables and deletes D1 records before deleting the Clerk identity.
- `apps/web/src/app/dashboard/page.tsx`: consumes API limits, but `limit || 20` would misrepresent an intentional zero limit.
- `extension/service-worker.js`: network failure fallback invents zero usage and a full 20/500 allowance from the token's old plan.
- `apps/api/tests/api.test.mjs`: SQL is mocked using substring matching. Its mock user upsert overwrites the plan with Free, unlike the real SQL, and does not validate transaction/concurrency behavior.
- `apps/api/wrangler.json`: logs and traces are enabled in repository configuration. Verify deployed collection and sampling separately; configuration alone does not establish useful application-level tracing.

Existing pricing decision in `docs/working/website.md`: Free and Creator at $4.99/month; monthly billing only; no launch trial or automatic introductory offer; Legend remains Coming Soon. Backend `pro` currently corresponds to the public Creator plan. Keep that mapping explicit and compatible until a deliberate migration.

## Gaps to close before paid launch

1. **Quota admission is not atomic.** Two requests can both see 19 of 20 used, both call AI, and both increment afterward. Atomic increments alone do not make quota enforcement atomic.
2. **Database failure behavior is unsuitable for access administration.** Auth catches database errors and falls back to Free; absent DB bindings allow generation without persisted quotas. Production access checks must return a retryable unavailable response when authoritative access/quota state cannot be checked. Never turn a lookup failure into permission to generate.
3. **Suspension and extension revocation do not exist.** Deleting a D1 user alone is insufficient: a still-valid extension token can recreate the row through auth upsert. Clerk deletion alone does not revoke the custom token. Add application-level status and token revocation checks before upsert and inference.
4. **Signup counts are incomplete.** D1 users appear when the API is used, so a D1 user list is currently a list of API users, not necessarily every Clerk signup. Add verified identity events and an initial reconciliation/backfill.
5. **Usage totals are not a cost ledger.** Failed calls, provider fallback attempts, voice analysis, tokens, and latency are not persisted. Historical cost cannot be reconstructed from generation counts.
6. **Feature packaging needs a decision.** Voice and refinement routes currently permit both plans; the pricing page lists them under Creator. Preserve current access during the foundation work, then explicitly decide whether any features become paid-only. Do not silently introduce gates.
7. **Client assumptions hide custom limits.** Replace falsy defaults so zero works. Refresh access from the API, retain a timestamped last-known snapshot offline, and show unknown/stale usage instead of a fabricated full balance.

## Access and limit resolution

Create one backend `resolveEntitlements(userId, now)` service used by generate, refine, voice analysis, usage, account responses, and admin previews. It returns the effective plan, access source, account status, feature permissions, per-operation limits, active overrides, next reset, and relevant expiry times.

Resolve in this order:

1. Deleted, suspended, or revoked access blocks applicable actions regardless of payment or grants.
2. Determine the base plan from the current subscription projection; before billing exists, use the preserved legacy `users.plan` mapping.
3. Apply an active complimentary plan grant. Default behavior grants at least that plan's access without downgrading an existing higher paid plan.
4. Load that plan's published quota policy.
5. Apply active per-user absolute limit overrides independently for generations, refinements, and voice analyses. A null override inherits the plan; zero disables that operation. MVP accepts bounded nonnegative integers and has no implicit unlimited value.
6. Add active, operation-specific bonus allowance for the current UTC date. The explicit suspension/operation-disable rule wins over bonuses; granting a bonus must not reactivate blocked access.

For each operation, available quota equals the effective daily allowance plus eligible bonus minus successful usage minus active reservations, clamped to zero. The API also reports successful usage and reservations separately.

Examples:

| Admin action | User outcome |
| --- | --- |
| Set a Free user's generation limit to 80/day | That user gets 80/day; other Free users stay at 20 |
| Grant Creator for seven days | Creator access until expiry, then recompute from their actual subscription/base plan |
| Give 30 extra generations today | Add 30 to today's allowance; original usage remains visible |
| Remove a custom limit | Inherit the current plan allowance immediately |
| Lower a limit below today's usage | Block additional requests until reset or another grant; preserve usage history |
| Suspend a paying user | Block product usage immediately; subscription cancellation is a distinct billing action |

Admin writes take effect on the next server access check without token replacement. Already admitted requests may finish; the interface should state that. Expiry is evaluated at request time, so access correctness does not depend on a scheduled cleanup job.

## Admin panel screens

Use `/admin` in the existing web app and `/api/admin/*` in the existing Worker. Reuse the existing UI components and tokens. No separate application or team tenancy system is necessary for a single founder administering individual users.

| Screen | Information and actions | Delivery |
| --- | --- | --- |
| Overview | Total synced accounts, active users, Free/Creator split, today's usage by operation, quota denials, failed requests | MVP; unavailable new metrics clearly labelled until tracking starts |
| Users | Search email or Clerk ID; filter plan, status, grant, signup date, last activity, quota reached; pagination | MVP |
| User detail | Identity, status, base subscription, effective access, override explanation, today's meters, daily history, notes, activity | MVP |
| Access controls | Edit each daily limit; grant/revoke complimentary Creator; add today's bonus; remove overrides; suspend/reactivate; revoke extension sessions | MVP |
| Plans and limits | View defaults; owner can publish new default quota policies with affected-user preview and version history | After individual controls, before broad pricing changes |
| Audit history | Actor, target, reason, before/after values, timestamp, request ID; filters and CSV export | MVP audit capture and view; export can follow |
| Billing | Provider customer/subscription references, subscription status, paid-through date, cancellation, payment failures, provider dashboard link | Payment phase |
| Operations | Provider failures, latency, fallback frequency, token counts, estimated cost, webhook failures and reconciliation state | Basic request metadata in foundation; expanded view later |
| Website analytics | Visits, referrers, landing/pricing engagement, signup and checkout funnel events; link to private Umami dashboard | Foundation instrumentation; dashboard link in MVP |
| AI diagnostics | Request-linked Langfuse traces, provider attempts, prompt versions, timing, usage, cost estimates, and evaluation results | Foundation instrumentation; private trace links in MVP |

User detail should show paid billing and effective access together, for example: “Free subscription · Creator access granted by owner until Dec 9 · generation limit 800/day from custom override.” This explains what the user has and why.

Every access form needs current values, new values, expiry where applicable, a required reason, an effective-access preview, and a clear save action. Show a conflict when another change has updated the record since it was loaded. Ordinary limit edits use a review within the form; suspension, global changes, and billing mutations get consequence-specific confirmation.

Admin support notes are separate from the user's writing profile. Routine admin views expose usage and account metadata. Do not add prompt/reply history, silent impersonation, or unrestricted voice-profile reading as part of this work.

## Data model proposal

Use reviewed SQL migrations alongside an updated canonical schema. Do not run a replacement schema against production.

| Table or extension | Main fields and responsibility |
| --- | --- |
| `users` additions | `status`, `last_seen_at`, `deleted_at`, extension-token revocation version/cutoff; retain the legacy plan during transition |
| `admin_memberships` | Clerk user ID, owner/support role, enabled state, version; only owner enabled initially |
| `plan_policies` | Version, internal plan key, public name, per-operation daily limits, feature policy, effective time, publisher |
| `user_access_grants` | User, complimentary plan, start/expiry, revocation state, creator, reason |
| `user_limit_overrides` | User, nullable operation limits, optional expiry, revision, actor, reason |
| `quota_adjustments` | User, operation, positive amount, UTC date, expiry, actor, reason, idempotency key; reversals preserve the original entry |
| `daily_usage` additions | Voice analysis count and active reservation counters; keep successful generation/refinement history |
| `usage_requests` | User, request ID, operation, admitted UTC date, policy version, reserved/succeeded/failed/expired state, timestamps, failure category, reservation expiry, backend trace ID and nullable Langfuse trace reference |
| `ai_attempts` | Request ID, provider/model, attempt outcome, latency, token counts if supplied, estimate and pricing version, prompt version, nullable AI observation reference; never request/response writing content |
| `admin_audit_log` | Actor, target reference, action, reason, structured allowlisted before/after values, request ID, timestamp |
| `admin_notes` | User, author, support note, timestamps; separate permission from public account data |
| `billing_customers` | User to provider/customer mapping with unique provider identifiers |
| `subscriptions` | Provider subscription ID, user, product mapping, normalized and raw status, period dates, cancellation state, last applied version/event |
| `webhook_events` | Provider/identity source and unique event ID, event type, processing state, attempts, timestamps, sanitized error; bounded retention |

Add indexes for status/plan/activity listings, user/date usage ranges, active grants, subscription identifiers, pending reservations, and event processing. Use stable cursor pagination; allowlist sort fields and parameterize filter values. Store timestamps consistently as UTC and return explicit timezone information to the UI.

Do not store payment card data. Do not cascade away financial records or audit history without an explicit retention design. Account export and deletion must cover the new user data, redact internal notes appropriately, and distinguish retained operational/financial records from deleted product content.

## Reliable usage accounting

Validate inputs, authenticate, and resolve current access before reserving quota. Atomically admit one request only when completed usage plus reservations is below the current effective allowance. Persist the request reservation and its counter update together. A duplicate request ID must not reserve quota or trigger inference twice.

After admission, execute AI outside the database transaction. On success, transition the reservation once and move its count to successful usage. On failure, release the reservation once and record the failure. Handle all providers and voice analysis through the same accounting interface. Record provider attempts separately because a fallback can incur additional cost while consuming one user operation.

Pin accounting to the UTC date selected at admission. A call starting before midnight and finishing afterward must settle against that original date; return the exact next midnight as `resetAt`. Client timeout alone does not prove server failure: retries query the request status and must not start a second inference while the first is running.

Use finite inference timeouts and reservation expiry longer than the allowed execution window. A bounded reconciliation job releases abandoned reservations. Late completion after expiry must not decrement another reservation or charge twice; use conditional state transitions and a documented late-result policy. Idempotent retries can return status when no response content is retained; they must not promise to reproduce a lost reply body.

D1 `batch()` commits statements together or rolls them back on failure, but a batch does not make an earlier independent quota read safe. Implement conditional admission in SQL and verify the actual statements with a local D1-compatible database and parallel requests. Keep inference outside the transaction. [Cloudflare D1 database API](https://developers.cloudflare.com/d1/worker-api/d1-database/)

## Analytics and observability architecture

### Responsibilities and authoritative data

| System | Questions it answers | Data boundary |
| --- | --- | --- |
| Umami | Where visitors arrive from, which pages they visit, whether pricing/signup/checkout journeys are used | Lightweight website pageviews and allowlisted events; anonymous by default |
| Cloudflare Workers observability | Which API requests fail or slow down, where time is spent, whether D1/provider calls or webhook processing are unhealthy | Native backend logs, metrics, and traces with sanitized application context |
| Langfuse | Which AI operation/model/prompt version was used, which attempts failed, how long inference took, token usage and quality signals | AI traces and observations; metadata only for production by default |
| D1 | What a user is allowed to do, how much quota was consumed, what was paid, what an admin changed | Durable business records; independent of telemetry export and sampling |

The admin panel combines D1 operational summaries with authenticated links to the specialist tools. Start with private dashboard links and per-request trace references rather than building three dashboard replicas. Missing or sampled traces show as unavailable, never as zero usage or a successful operation.

### Umami website analytics

Load the lightweight tracker once in the Next.js application using a configured website ID and tracker origin. Track public page navigation and selected dashboard product events; exclude `/admin`, token-transfer/auth callback URLs, user-specific path segments, query strings, fragments, and sensitive referrers before collection. Verify SPA navigation produces one pageview per intended route change, not duplicates.

Initial event vocabulary: `pricing_viewed`, `signup_clicked`, `onboarding_completed`, `extension_install_clicked`, `checkout_started`, and `billing_portal_opened`. Allowlist small properties such as placement, public plan name, and application release. A click to install is intent, not proof that the extension installed. Browser analytics are approximate and may be blocked; successful subscriptions and actual active accounts come from D1 and verified backend events. Label these sources separately in the admin overview.

Do not send email, Clerk IDs, tokens, writing samples, prompts, drafts, voice profiles, or arbitrary form values. Keep persistent user identification off by default; adding it later requires an explicit product/privacy decision. Do not insert a website tracker or remotely loaded tracking code into the Chrome extension. Extension operation counts already come from authenticated backend records.

Use separate production/staging website configurations, exclude development and founder test traffic, and keep event names/property keys versioned in a shared tracking specification. Analytics blocking or collector failure must leave navigation and product actions working. Umami hosting, domain, retention, and access are deployment choices; privacy disclosures must describe the actual configuration rather than promising absolute anonymity. [Umami tracker configuration](https://docs.umami.is/docs/tracker-configuration), [tracker functions](https://docs.umami.is/docs/tracker-functions)

### Native Workers backend observability

Keep Cloudflare's built-in logs, metrics, and traces as the backend observability destination. Add Hono instrumentation around authentication, entitlement resolution, quota reservation/settlement, D1 operations, AI dispatch, admin mutations, and webhook verification/processing. Use stable route templates rather than raw user-specific URLs as names. Distinguish expected 401/403/429 responses from unexpected server/provider failures.

Structured context includes a server-generated request ID, trace ID where available, operation, route template, HTTP status, elapsed time, environment, release, failure category, and relevant policy version. Scope pseudonymous account references to authenticated troubleshooting needs. Do not log full headers, request bodies, raw query strings, token-bearing URLs, voice text, prompts, replies, or raw provider error bodies. Sanitize existing error messages too; the current central handler logs `err.message`.

Use validated W3C trace context where supported, keep application request IDs separate from client-controlled headers, and attach the request ID to API responses so support can locate a failure. If a new response header must be read cross-origin, add it to CORS `exposeHeaders`. Deliberately configure log/trace sampling, retention, and budget by environment. Native head sampling cannot promise to retain every eventual error trace; critical accounting and admin audit records stay durable in D1. Use low-cardinality labels for aggregate metrics.

Initial operational views cover request volume, server error rate, latency percentiles, quota denials, D1 failures, provider timeouts/fallbacks, abandoned reservations, webhook processing failures, and reconciliation lag. Define alert thresholds after establishing normal traffic; confirm the selected Cloudflare plan and notification mechanisms support each alert before promising delivery. Do not add another backend telemetry vendor by default. [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/), [Workers traces and sampling](https://developers.cloudflare.com/workers/observability/traces/)

### Langfuse AI tracing and evaluation

Instrument reply generation, refinement, and voice analysis. Create a logical AI trace or AI span group for the admitted operation, with an observation for every actual provider attempt, including retries and fallback. Link it to the Workers request/trace and D1 request record. Record provider/model, operation, prompt-template version or hash, application release, attempt order, timing, outcome, token usage when supplied, and nullable estimated cost with its pricing version. Missing token/cost data must stay unknown rather than zero.

Place orchestration instrumentation in `apps/api/src/services/ai.ts`, provider-attempt instrumentation in the Groq/NVIDIA adapters, and equivalent operation instrumentation around the separate voice-analysis path. Capture allowlisted response usage fields before they are discarded. Record existing deterministic freshness/lint signals as named diagnostic scores; they are not validated measures of human writing quality. Add curated synthetic test cases and manual evaluations for comparing prompt/model versions later. Keep the locked prompt implementation in code initially; remote prompt management is a separate deliberate change.

Disable automatic input/output capture and apply export-time masking/allowlisting so production traces exclude post text, drafts, samples, voice profiles, custom guidance, full prompts, model reasoning, and replies. Error attributes need the same protection. Use synthetic content for traces that require readable inputs/outputs during development. Any future production content debugging must be an explicit, scoped support workflow with access and retention controls.

Use the currently supported Langfuse OpenTelemetry ingestion path and compatible SDK packages, verified in the deployed Workers runtime. Do not copy legacy ingestion/client snippets. Avoid installing a second competing global tracer provider or exporting every backend database/HTTP span into Langfuse. If native Workers and Langfuse instrumentation cannot share one trace ID safely, store explicit linked IDs instead and test the relationship.

End observations in `finally` paths and flush the actual tracing span processor/exporter using a bounded Worker `waitUntil` task. Do not assume flushing a Langfuse API client flushes OpenTelemetry spans. Export failure is best effort: it cannot fail a completed reply, prevent quota settlement, retry inference, or roll back an admin action. Expose sanitized exporter failures and keep buffering bounded; missing telemetry is possible and must not affect accounting. [Langfuse compatibility](https://langfuse.com/docs/compatibility), [batching and span flushing](https://langfuse.com/faq/all/sdk-flush-defaults), [data masking](https://langfuse.com/docs/observability/features/masking)

### Correlation and deployment

The diagnostic path is `D1 usage request → Workers request/trace → Langfuse AI observations`. Umami stays an aggregate website analytics layer rather than a cross-service user identity system. Keep request ID, idempotency key, backend trace ID, and Langfuse trace reference as distinct fields. Scope all links to configured environments/projects and enforce provider access; never publish shared admin dashboards or tracing credentials.

Add typed configuration and small analytics/telemetry adapters so disabled integrations remain safe no-ops. Keep Umami's public website ID/tracker origin separate from backend-only Langfuse/export credentials stored as Worker secrets. Keep production/staging data separate and include release identifiers. Verify current Wrangler/Workers compatibility before adding observability options because the repository uses an older Wrangler major and compatibility date. Decide hosting/region, retention, redaction rules, and deletion behavior for each destination before production collection; update the data-flow inventory and public disclosures alongside implementation.

Treat this instrumentation as Phase 1 work and expose basic diagnostic links in Phase 2. Phase 4 expands reporting and alerts; it does not defer the initial analytics or tracing integrations.

## Authentication and audit controls

Use a verified Clerk web session plus an enabled D1 admin membership for every admin read and mutation. Bootstrap the founder's Clerk ID through a controlled migration/configuration step. Users cannot grant themselves admin through profile metadata or a client-provided flag. Keep product plan and administrator role separate.

Admin endpoints must reject guests and OneReply extension tokens even if the subject belongs to the owner. Do not use the current dashboard pattern that exchanges a Clerk token for a long-lived extension token for admin requests. Strict admin verification must never use the development structural-JWT fallback. UI navigation visibility is only presentation; API checks are mandatory.

Initially the owner can perform all listed operations. Define permission boundaries now so future support staff can read account metadata and manage limited support grants without publishing plan defaults, changing admin membership, or issuing refunds. Adding staff UI is later work.

Write the access change and its audit entry in the same transaction. If the audit write fails, the change fails. Require reasons, validate bounds and expiry, use idempotency keys for additive grants, and use optimistic version checks to prevent lost updates. Record failed/denied admin actions as sanitized security events. Never put bearer tokens, provider keys, prompts, or payment secrets into audit values.

Add application-level extension token revocation. New tokens include a version or issuance timestamp checked against the authoritative user record. Legacy tokens require an explicit migration/cutoff policy. Suspension must be checked before any route can mint a replacement token. Deleted identities need a minimal revocation/tombstone mechanism so a valid old token cannot recreate the account.

Clerk user-created/updated/deleted webhooks should be verified, deduplicated, and protected against out-of-order events. Keep first authenticated provisioning for signup-to-webhook races, while preventing resurrection after deletion. Add an owner-triggered reconciliation/backfill so accounts that never called the API are still visible. [Clerk user synchronization guidance](https://clerk.com/docs/guides/development/webhooks/syncing)

## Payment integration

Detailed payment design: [Dodo Payments integration](dodo-payments-integration.md) (December 3, 2026), covering provider contracts, checkout, portal ownership, webhook recovery, Clerk sync, deletion, and launch acceptance gates.

Dodo Payments is the confirmed payment provider, as selected by the owner on December 2, 2026. Payment integration follows the shared entitlement service and minimum admin controls; it is not implemented yet. Build checkout, subscription synchronization, verified webhooks, and customer billing management against Dodo Payments. Keep a small billing adapter to separate Dodo integration details from entitlement resolution; verify current Dodo API and webhook semantics during implementation. Provider selection is settled.

1. Create checkout server-side for an authenticated user using a server-controlled product/price mapping. The browser's `plan=creator` parameter is intent only, never proof of purchase.
2. Map provider customers/subscriptions to the authenticated Clerk user. A checkout return URL does not activate paid access.
3. Verify webhook signatures against the raw request body, deduplicate event IDs, and update subscription state safely despite retries or event reordering. Where the provider has no reliable monotonic version, retrieve canonical subscription state for reconciliation.
4. Grant paid access only from authoritative payment/subscription state. Cancellation at period end preserves paid access through the valid paid-through time. Define payment-failure grace, refund, dispute, and immediate-cancellation behavior explicitly before launch.
5. Derive paid access from the subscription projection while retaining manual grants and individual limit overrides. Subscription events never overwrite those records.
6. Add customer portal access and show subscription state in both the user dashboard and admin console. Start admin billing with provider-dashboard links; add direct cancel/refund actions only with idempotency, permission checks, audit, and status reconciliation.
7. Reconcile missed events on a schedule and expose failed processing/retry status. Persist webhook receipt before acknowledging successful acceptance; recover interrupted processing.
8. Coordinate account deletion with active subscriptions so deletion cannot leave ongoing charges. Use an idempotent workflow with recoverable intermediate states across D1, Clerk, and the payment provider.

Keep $4.99/month as the existing launch decision, not proof of profitability. Before enabling payment, measure generation, refinement, voice analysis, and fallback costs at realistic usage. At the current Creator allowances, heavy refinement use could dominate cost; estimates need actual provider usage and current pricing.

## Proposed API boundaries

| Area | Endpoints |
| --- | --- |
| Admin read | `GET /api/admin/me`, `/overview`, `/users`, `/users/:id`, `/users/:id/usage`, `/audit` |
| User access | `PUT /api/admin/users/:id/limits`, `POST /api/admin/users/:id/grants`, `POST /api/admin/users/:id/grants/:grantId/revoke` |
| Support actions | `POST /api/admin/users/:id/quota-adjustments`, `/suspend`, `/reactivate`, `/revoke-extension-sessions`; notes scoped to the target user |
| Global policy | `GET /api/admin/plans`, `POST /api/admin/plans/:plan/policies` |
| Billing later | `POST /api/billing/checkout`, `/portal`; `GET /api/billing/subscription`; provider-specific webhook endpoint |
| Identity sync | Verified Clerk webhook endpoint and owner-only reconciliation trigger |

Paths in the table share `/api/admin` unless fully qualified. Use the currently allowed PUT/POST methods for mutations; adding PATCH would require updating the CORS method list. All collection endpoints are paginated. Existing `/api/usage` fields remain compatible while adding independent refinement/voice allowances, reservations, effective access source, and exact reset times.

## Implementation order and completion checks

### Phase 1 Shared access and accounting

Add migrations, seeded policies matching current behavior, entitlement resolution, independent limits, suspension/revocation, safe production failure handling, request reservations, voice accounting, and atomic audit capture. Add Umami website events, structured native Workers observability, and Langfuse metadata tracing with shared request references, masking, bounded export, and environment separation. Update extension/dashboard quota readers to handle zero, custom limits, and stale offline data. Keep existing users and usage intact.

Completion: one Free user can receive a custom limit without affecting peers; concurrent requests cannot exceed allowance; failed calls release reservations; zero limits work; expired grants stop applying; a suspended or revoked extension session cannot generate or renew itself; current routes agree on effective access. A synthetic website journey reaches Umami; a synthetic AI request can be followed through Workers and Langfuse, including retry/fallback attempts, without leaking its content. Telemetry outages leave business behavior intact.

### Phase 2 Owner console and identity synchronization

Add strict admin middleware, bootstrap the owner, implement users/detail/access/usage/audit screens, and sync/backfill Clerk identities. Include private Umami/Cloudflare/Langfuse dashboard links and per-request diagnostic references, with unavailable telemetry shown explicitly. Track last activity explicitly; current `updated_at` changes on each auth upsert and is unsuitable as a profile-edit timestamp. Define active users using a documented time window and activity event.

Completion: owner can find a user, inspect usage, change each quota, grant temporary Creator, add a dated bonus, revoke a grant, suspend/reactivate, and inspect the complete audit record. Ordinary users, guests, extension tokens, and forged tokens cannot call any admin endpoint. No admin list/detail route returns writing content.

### Phase 3 Payments and paid launch

Integrate Dodo Payments checkout, customer billing management, and verified webhook events; reconcile subscription state, coordinate deletion, and expose billing status. Validate access when a paid plan and manual grant overlap. Decide feature packaging and payment-failure/refund policies before switching on checkout.

Completion: sandbox purchase, duplicate/out-of-order events, cancellation, renewal failure, refund policy, missed-event recovery, account deletion, and manually granted access all behave as specified. No upgrade happens from a redirect alone.

### Phase 4 Broader operations

Add global policy publishing with preview, provider health/cost views, exports, alerts, and optional support roles. Batch user changes, direct refunds, advanced segmentation, and impersonation are outside the initial MVP.

## Verification and rollout

- Use resolver unit tests for policy precedence, null versus zero, UTC boundaries, expired grants, downgrade behavior, and independent operation limits.
- Use D1 integration tests for migrations, preserved Pro users, conditional reservations, duplicate request IDs, concurrent last-slot admission, reversal idempotency, and audit rollback. Substring-based SQL mocks are insufficient for these guarantees.
- Test strict admin authorization with signed valid sessions, missing memberships, disabled members, normal users, guests, extension tokens, malformed tokens, and target-ID manipulation.
- Test suspend/revoke/delete with pre-existing extension tokens and renewal attempts. Reconcile partial cross-service deletion failures.
- Verify Umami pageviews/events across SPA navigation, collector blocking, excluded admin/auth routes, and stripped sensitive URLs. Inspect actual outbound payloads for all three telemetry destinations using synthetic canary content and tokens; none may leak. Verify retry/fallback traces, exception paths, bounded exporter flush, environment isolation, nullable token/cost data, and clean operation during collector outages. Check SDK/Worker compatibility in staging, not only Node-based tests.
- Exercise user and admin screens with loading, errors, empty data, pagination, expired edits, conflicting updates, and zero quotas. Confirm web and extension show the same online usage state.
- Apply migrations in staging first; compare existing per-user counts and plan mapping before/after. Seed current 20/500 generation limits and 100/2,500 refinement limits. Choose and document voice-analysis quotas before enforcement; initially observe usage without an arbitrary new paid feature gate.
- Deploy backend compatibility before the admin UI and updated clients. Bootstrap only the intended owner. Test a controlled account before opening payments. Do not infer deployed state from repository configuration.

## Decisions before implementation

Use the existing launch pricing and single-owner setup as defaults. Confirm the initial voice-analysis allowance, whether Voice Studio/refinements stay available on Free, and the founder's production Clerk ID. Dodo Payments is confirmed; only its account/product configuration, sandbox validation, and production credentials remain to be configured. Umami, native Workers observability, and Langfuse are the selected telemetry tools; their hosting/projects, regions, retention, sampling/budgets, and production credentials remain deployment configuration decisions. Later payment-specific decisions include grace periods, refund/dispute access, and whether future plan-default changes apply to existing subscribers or a new policy cohort.

The first implementation slice should be Phase 1 plus the Phase 2 user list, user detail, access editor, and audit view. That provides practical founder control before checkout goes live.
