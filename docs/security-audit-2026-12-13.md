# OneReply security review · 13 December 2026

**Status — Cloudflare web and API fixes live. Extension release and signed-in checks remain open.**

Targeted review of the working tree at 5e5636a including pending edits. Scope covered Clerk session verification, extension credential storage and production dependency audits. No live testing, deployment inspection or full application review. Ratings reflect potential impact and prerequisites. No confirmed compromise.

## 1. Medium · Inconsistent Clerk origin checks

The general API (apps/api/src/middleware/auth.ts:174) and admin middleware (apps/api/src/middleware/adminAuth.ts:28–32) verify Clerk tokens without the origin allowlist used by billing (billingAuth.ts:15–20). A valid session issued through an unintended origin within the same Clerk instance could be accepted. This requires a valid token and does not grant an ordinary user admin privileges. The set of deployed origins was not verified.

Share an explicit production origin allowlist across web session verifiers. Fail closed if configuration is missing. Define how to handle missing azp claims and limit local origins to development. See [Clerk verification options](https://clerk.com/docs/reference/backend/verify-token).

**Acceptance test** — Using isolated signed fixtures in production mode, verify approved sessions succeed and unapproved origins fail across general, billing and admin routes. Check missing claims and config separately. Preserve admin role checks and separate extension authentication.

## 2. Medium · Content scripts have unnecessary access to long-lived tokens

apps/api/src/routes/auth.ts:32–49 issues 90-day extension credentials. extension/service-worker.js:392–393 and 849–862 persist tokens under multiple keys in local storage. No access restriction was found. [Chrome storage documentation](https://developer.chrome.com/docs/extensions/reference/api/storage) confirms that content scripts have access by default. A compromised extension content script could read a reusable credential. Ordinary page JavaScript does not gain direct access from this setting.

Restrict local storage to TRUSTED_CONTEXTS before storing credentials. Migrate preference readers such as extension/core/inline-buttons.js:112 to narrowly scoped worker messages. Consolidate token keys and clear legacy copies during migration and logout.

**Acceptance test** — In a disposable browser profile, verify content scripts cannot read tokens after sign-in or restart. Confirm inline settings and authenticated panel operations still work and logout clears every credential alias.

## 3. Low · Conflicting web dependency lockfiles

apps/web/package.json pins pnpm 11.29.0, Next 16.4.6 and next-mdx-remote 6.0.0. The tracked npm lock instead records Next 15.5.29 and next-mdx-remote 5.0.0. npm audit reported two high and one moderate entries in that tree, including [GHSA-g4xw-jxrg-5f6m](https://github.com/advisories/GHSA-g4xw-jxrg-5f6m). The declared pnpm tree returned zero. This is a build and audit consistency risk. The npm results do not establish production exposure.

Confirm deployment uses pnpm, retire the stale npm lock and enforce frozen pnpm installs in CI. Verify a clean build and repeat the production audit using the deployment package manager.

## Initial verification record

- apps/api and extension — npm audit --omit=dev reported zero advisories.
- apps/web — pnpm audit --prod reported zero. npm results are described above.
- apps/api — 13 tests passed across auth, rate-limit, observability-privacy and webhook-recovery using Node with tsx. These existing tests do not establish that the proposed acceptance criteria pass.

Dependency scans exclude development packages and reflect registry data at review time.

## Remediation and release checks

1. General, billing and admin middleware now use the same Clerk verifier. Production requires an exact HTTPS origin and matching azp. Signed fixtures cover valid, absent and unexpected origins. The production configuration specifies https://onereply.cc.cd without a trailing slash.
2. The extension restricts local storage to trusted contexts, migrates legacy credentials to clerk_token and shares only two boolean settings through the new preference message. Dashboard sync and clearing require the configured top-level origin. Manual sign-in requires the side panel and online verification. Tests cover migration, sender restrictions, storage setup failure and logout during migration.
3. Removed the conflicting web npm lock. Frozen pnpm install and Next production build passed with optional esbuild and workerd installation scripts explicitly disabled. Use pnpm 11.29.0 in apps/web and npm in apps/api and extension.

Local checks passed for 74 API tests, API type checking, Wrangler API dry run, 73 extension tests, the production extension build and all 39 Next static pages.

## Cloudflare production verification · 13 December 2026

- Web Worker onereply serves 100% of traffic on c5258103-4cf0-4c5a-946e-8ffd5e00fde7. The first rollout was rolled back after blog and sitemap errors. The prior version also failed. Enabled the OpenNext static assets cache and verified the corrected preview and production release. All 19 sitemap URLs returned 200 with page headings.
- API Worker onereply-api serves 100% on c0f903a4-e867-4ffe-bdd7-2fd60aa51d12. A concurrent deployment already included the shared verifier. Verified the live bundle without overwriting that release. Health returned 200 with D1 bound. Signed-out profile, usage, billing and admin requests returned 401. Production origin preflight returned 204.
- Remaining checks require a signed-in Clerk session and a Chrome extension upgrade. No extension marketplace release, billing transaction or authenticated generation was performed.
