# Production readiness — December 4, 2026

Status: release candidate work is in progress. This is local evidence, not production approval.

## Dashboard deployment rule

The live Pages dashboard and the installed Chrome extension must use the **same API origin**. As of December 11, 2026, both use `https://onereply-api-test.dhairyadarji7867.workers.dev`. Do not switch only the dashboard to `onereply-api`: that API currently does not allow the Pages origin, and the extension rejects session sync when API origins differ. The result is an offline API banner, repeated extension sync errors, and account data appearing missing because the two APIs use different databases.

Before every Pages deployment, check the extension's built `API_BASE_URL`, the dashboard build's `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_URL`, and the target API's CORS response for `https://onereply.pages.dev`. Deploy to a preview first; verify `/dashboard`, its JavaScript and CSS assets, sign-in, and a signed-in API request before publishing to production. A successful HTML response alone is insufficient. Moving both surfaces to the production API requires updating and reloading the extension, allowing the Pages origin on that API, and deciding how existing test database records will be handled.
Owner correction: `DODO_BILLING_ENABLED=true` remains in production and test Worker config at the owner’s request. Production checkout also requires `DODO_CHECKOUT_APPROVED=true` and complete Dodo credentials/catalog settings; production config keeps that separate approval flag false. Auto-start drafting is an intentional product feature and remains implemented across extension, dashboard, API preferences, and D1. Central allowance controls remain deferred.

## Phase 1 baseline

| Check | Initial result | Current evidence |
| --- | --- | --- |
| API tests | 18/21 passed | 38/38 pass, including SQLite migration/claim checks |
| API type check | Pass | `npm --prefix apps/api run typecheck` passes |
| Web type check | Pass | `./node_modules/.bin/tsc --noEmit --incremental false` passes |
| Extension tests/build | Pass | 47/47 tests; build succeeds targeting localhost, not a store-ready release |
| Web production build | Previously blocked | `NEXT_DIST_DIR=.next-readiness npm run build` passes on Next 16.5 webpack build |
| API dependency audit | 9 advisories in initial report | Post-upgrade audit could not reach npm (`ENOTFOUND registry.npmjs.org`); current advisory status unverified |
| Web dependency audit | 3 advisories in initial report | Dependencies upgraded; fresh advisory status still needs a successful network audit |
| Tracked secret scan | Two potential NVIDIA key occurrences in docs | Redacted; current scan checks 264 tracked files with no findings. Rotation and Git-history remediation remain required |

Run `python3 scripts/check-secrets.py`; output contains locations and credential kinds only. This pattern scan does not prove absence of every possible credential or inspect Git history.
SQLite tests enforce actual constraints and transactions; Cloudflare D1 runtime acceptance remains a separate gate.

## Prioritized implementation checklist

- [x] Reproduce initial failures and record dependency/credential findings.
- [x] Replace API/auth SQL mocks and restore existing suite without bypassing quota enforcement.
- [ ] P0: rotate exposed credentials privately; verify replacement secrets and history handling.
- [x] P0: atomic quota admission and idempotent settlement, including interruption/retry tests (SQLite; D1 runtime still pending).
- [x] P0: fail closed on production entitlement database errors; no silent paid/free fallback (SQLite tests).
- [x] P0: durable account deletion with billing cancellation, revocation, retry and tombstones (local tests; provider acceptance pending).
- [ ] P0: canonical subscription reconciliation, webhook processing leases, durable retries, stale checkout recovery. Leased inbox, exponential retry, scheduled drainer, and additive migration are implemented; provider reconciliation and checkout recovery remain open.
- [ ] P0: existing-data migration and Cloudflare D1 acceptance checks.
- [ ] P0: signed sandbox checkout, portal, cancellation, deletion and late-event acceptance.
- [x] P1: correct known public copy, privacy/data inventory, email-only contact and policy worksheet draft. Public pricing contains Free and Creator plus Legend marked "Coming soon" as a non-purchasable card, per the locked launch spec; unreviewed policy pages are noindex. Auto-start preference is retained as a supported feature. Business/legal facts and provider retention remain unresolved.
- [x] P1: theme-aware selection and actual Base UI transition states (code updated; manual browser/accessibility acceptance pending).
- [ ] P1: dependency upgrades, reproducible build, CI and safe configuration checks. Dependency updates/builds are in; CI and successful vulnerability audit remain.
- [ ] P1: environment validation, request limits, CSP and deployed log review. Body limits and per-IP rate-limiter code/config are in place; deploy and verify the binding, query-string redaction, and edge behavior.
- [ ] P1: staging uptime/billing alerts and backup/restore exercise.
- [ ] P1: extension packaging, browser acceptance and store disclosures.
- [ ] Final: business/policy approval, domain configuration and separately approved live activation.

## Reproduction

From the repository root: `npm --prefix apps/api test`, `npm --prefix apps/api run typecheck`, `npm --prefix extension test`, `npm --prefix extension run build`.
From apps/web: `./node_modules/.bin/tsc --noEmit --incremental false` and `NEXT_DIST_DIR=.next-readiness npm run build`.
From each package: `npm audit --json`; a network/audit error is not a clean audit. Last API audit attempt failed at npm DNS resolution (`ENOTFOUND`).

## 2026-12-04 continuation evidence

- `npm --prefix apps/api test`: 38/38 passing; `npm --prefix apps/api run typecheck`: passing.
- The additive migration `0005_webhook_recovery.sql` upgrades existing inbox rows without modifying the already-deployed billing migration. SQLite verifies old rows remain intact and only one concurrent claim succeeds.
- Failed/received/expired-processing Dodo inbox rows are selected by the scheduled five-minute drainer. A queue binding is used when configured; otherwise the durable D1 inbox is processed directly. Projection leases last two minutes; retry delay grows exponentially up to 15 minutes.
- `npm --prefix extension test`: 47/47 passing; extension build passes for localhost.
- Web type check, Next production build, and metadata check pass. Secret scan found no patterns among 264 tracked files.
- Not verified: deployed migration state, Cloudflare D1/Queue behavior, Dodo sandbox purchase/portal/refund/cancellation, provider dashboards, alerts/backups, live auth/origins, legal approval, production secrets, or domain.
- Read-only provider evidence is in [provider settings audit](provider-settings-audit.md). Connected Cloudflare and Clerk settings were inspected; no provider configuration was changed. Production Cloudflare still has query redaction off and no rate-limit/Dodo binding, and the connected OneReply Clerk application has no production instance.
- UI follow-through: the Chrome Web Store install shows a pending state until a verified URL is configured; contact uses email links only when supplied; the unapproved blog placeholder has been removed and the empty blog page is not indexed; pre-review policy pages are noindex; pricing is scoped to Free and Creator, with Legend shown as a disabled "Coming soon" card and no checkout.
- Policy/provider follow-through: the provider settings audit records verified Cloudflare/Clerk observations and explicit unknowns for Groq, NVIDIA, Dodo, Fontshare, optional Umami, and Langfuse. No public provider documentation is treated as proof of OneReply account settings.
- Privacy hardening: production API error logs now omit raw error messages, which may contain provider/user text. Optional Langfuse traces are tested to exclude prompts, generated text, and account IDs.
- Billing release gate: the requested billing feature flag remains true, while production purchases require a separate explicit approval flag and complete provider configuration. The source config sets that approval flag false; sandbox config keeps it true for acceptance testing.
- Auto-start drafting: preference is stored in D1, synced to the extension, and only drafts automatically for a newly opened post when the user enables it. Migration `0006_auto_start_preference.sql` adds the column for existing databases.
- Remaining UI acceptance: keyboard navigation, reduced motion, mobile layouts, both themes, and screen-reader checks still need a focused browser pass.

Historical findings in CODE_REVIEW_REPORT.md and the November migration reports must be revalidated before treating them as current. Dodo deployment notes are historical external evidence until provider state is inspected again.
