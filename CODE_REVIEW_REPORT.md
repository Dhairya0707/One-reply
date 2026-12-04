> Historical review. Findings and test counts below are not current release evidence. See `docs/production-readiness/README.md` for the December 4, 2026 baseline and ongoing checks.

# OneReply — Code Review & Weakness Report

**Repo:** `One-reply-dm` (branch `expriement/ui`, compared against `main`)
**Surfaces reviewed:** Chrome Extension (`extension/`), Web dashboard/landing (`apps/web/`), Cloudflare Workers API (`apps/api/`)

---

## What OneReply does

OneReply is an AI writing assistant for X (Twitter) that drafts replies in the user's own voice. It has three parts:

| Surface | Tech | Role |
|---|---|---|
| Chrome Extension | side panel + content script (`manifest v3`) | Daily workspace; reads X thread context, inserts drafts into the X composer |
| Web app | Next.js + Clerk + Tailwind | Landing page, dashboard/control plane, voice studio, preferences |
| API | Hono on Cloudflare Workers + D1 | Generation (Groq → NVIDIA failover), voice profiles, preferences, usage quotas, auth |

---

## Strengths

- Clean layering: prompt assembly (`engine.ts`), AI service with Groq→NVIDIA failover (`services/ai.ts`), deterministic anti-AI linter (`lintReply`), and bigram-Jaccard novelty scoring (`calculateNovelty`).
- Atomic daily usage quota with per-user/per-day D1 rows and an index (`daily_usage`, `idx_daily_usage_lookup`).
- Clerk auth + 90-day long-lived extension tokens (`signExtensionToken`/`verifyExtensionToken`, HMAC-SHA256).
- Extension unit tests pass: **47/47, 0 failures** (`node --test`).
- Operation-ID deduplication prevents double-insertion on rapid double-click.
- `extension/.env` with real keys is **gitignored** (not committed) — good.

---

## Weaknesses

### 1. Security — high priority

| # | Issue | Location | Why it matters |
|---|---|---|---|
| S1 | **Real API keys sit on disk in `extension/.env`** | `extension/.env` | Groq + NVIDIA keys are present locally. Gitignored today, but any backup/copy of the folder leaks them. **Rotate both keys** and never back up `.env`. |
| S2 | **Hardcoded fallback HMAC secret** signs 90-day extension tokens | `apps/api/src/middleware/auth.ts:43` | `"onereply_ext_default_secret_fallback"` is used when `CLERK_SECRET_KEY` is missing. If deployed with the default, anyone can forge valid extension tokens → impersonate users and bypass usage quotas. Remove the fallback; fail hard if `CLERK_SECRET_KEY` is unset. |
| S3 | **CORS reflects arbitrary origins + wildcard fallback** | `apps/api/src/index.ts:19-36` | `origin.includes("localhost")`/`onereply.app` are echoed back, and unknown origins get `"*"`. With `Authorization` allowed, this widens cross-origin abuse surface. Use a strict allowlist, no wildcard. |
| S4 | **Guest identity derived from `cf-connecting-ip`** | `apps/api/src/middleware/auth.ts:128` | `guest_${clientIp}` is spoofable unless the worker is *strictly* behind Cloudflare; rotating IPs bypasses the 20-free-drafts guest cap. |
| S5 | **No CSRF protection** | All state-changing routes | `PUT /api/preferences`, `PUT /api/voice`, `DELETE /api/me` accept bearer tokens but have no CSRF double-submit/same-site checks. |
| S6 | **Extension auth tokens stored unencrypted** | `extension/service-worker.js:13-19` | `chrome.storage.local` holds `clerk_token`/`authToken` in plaintext; any script with `storage` permission can read them. |
| S7 | **Cross-domain `postMessage` with `targetOrigin: "*"`** | `extension/content.js:25-48` | The auth-sync bridge broadcasts on `*`; a malicious same-origin script on x.com/onereply.app can listen. Restrict targetOrigin. |
| S8 | **Hardcoded test Clerk publishable key in client bundle** | `apps/web/src/app/layout.tsx:26` | `pk_test_...` fallback is embedded in frontend code. Remove the fallback; require the env var at build time. |

### 2. Reliability & correctness

| # | Issue | Location | Why it matters |
|---|---|---|---|
| R1 | **Usage check-then-increment is not atomic (TOCTOU)** | `apps/api/src/routes/generate.ts:65-86` + `:151-160` | The app reads `daily_usage`, then increments later. Concurrent requests can both pass the check and exceed the daily allowance. D1 lacks easy transactions — consider a single conditional `UPDATE ... WHERE generation_count < limit`. |
| R2 | **Fragile X DOM coupling** | `extension/content.js` | Selectors like `data-testid="AppTabBar_Profile_Link"` break whenever X changes its UI. No fallback or version pinning; the extension can silently stop extracting context. |
| R3 | **No retry/backoff on AI failover** | `apps/api/src/services/ai.ts:47-78` | One Groq attempt, then straight to NVIDIA. Transient errors surface as failures to the user. |
| R4 | **Unverified Clerk JWT fallback path** | `apps/api/src/middleware/auth.ts:160-178` | Structural `atob` parsing without signature verification exists for dev/test tokens. Ensure it can never run in production (`ENVIRONMENT !== "development/test"`). |

### 3. Maintainability & code quality

| # | Issue | Location |
|---|---|---|
| M1 | **Duplicated engine logic** | `apps/api/src/engine.ts` vs `extension/core/engine.js` | Near-duplicates (angles, tactics, linting, novelty). Drift risk — behavior can diverge between extension and API. |
| M2 | **Monolithic files** | `content.js` (42 KB), `sidepanel.js` (67 KB), `sidepanel.css` (68 KB), `sidepanel.html` (67 KB) | Hard to navigate, review, and test in isolation. |
| M3 | **Sparse API test coverage** | `apps/api/tests/` | Tests cover health, me, preferences, usage, and generate validation only. No happy-path generate/refine/voice/extension-token tests, no D1 failure paths, no web-app or e2e tests. |
| M4 | **Inline styles & magic strings** | Across `apps/web/src/components/` | Duplicated `shadow-[...]`, `tracking-[-0.04em]`, etc. Hard to keep the design system consistent. |

### 4. Product / data

| # | Issue | Location | Notes |
|---|---|---|---|
| P1 | **Dashboard connection unverified** | `apps/web/src/app/dashboard/page.tsx` | Docs require "all dashboard data genuinely connected"; confirm the dashboard actually calls `/api/me`, `/api/usage`, `/api/voice`, `/api/preferences` rather than mocking data. |
| P2 | **Pricing hardcoded** | `apps/web/src/components/PricingSection.tsx` | Free / Creator / Legend are hardcoded (Legend = "Coming Soon"). By design, but keep it synced with actual entitlements in D1. |

---

## Recommended next steps (priority order)

1. **Rotate the Groq and NVIDIA keys** in `extension/.env`; confirm `.env` stays gitignored; add a pre-commit/repo scan to block real keys from being committed.
2. **Remove the HMAC fallback secret** in `middleware/auth.ts` — fail if `CLERK_SECRET_KEY` is missing; generate a strong random secret.
3. **Tighten CORS** — strict allowlist; drop the `"*"` fallback.
4. **Fix the usage race** — make the allowance check + increment atomic (conditional update).
5. **Add CSRF protection** or verify same-origin on state-changing API endpoints.
6. **Deduplicate the engine** — share one source of truth between extension and API (or at least add a test that they stay in sync).
7. **Expand API test coverage** — happy paths for generate/refine/voice/extension-token, plus error paths.
8. **Remove hardcoded Clerk test key fallback** in `layout.tsx`.

---

## Repo state notes

- Working tree is clean except one untracked build artifact: `apps/web/tsconfig.tsbuildinfo` (safe to ignore/add to `.gitignore`).
- Branch `expriement/ui` (note the typo) is checked out; `main` is the default branch.
