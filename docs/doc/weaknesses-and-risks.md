# OneReply — Weaknesses & Risks Register

**Purpose:** Single source of truth for known weaknesses, security risks, and tech debt across the OneReply codebase (Chrome Extension + Web app + Cloudflare Workers API). Use this during sprint planning, pre-release reviews, and onboarding.

**Status:** Draft — created from the code review of branch `expriement/ui` (2026-11-22).  
**Related:** [`CODE_REVIEW_REPORT.md`](../../CODE_REVIEW_REPORT.md)

---

## How to use this document

- **Before a release:** verify each high-priority item has a fix or an accepted-risk note.
- **During sprint planning:** pick 1–2 items to fix per cycle; do not attempt everything at once.
- **When onboarding:** read the Security section first — it contains the highest-severity findings.

---

## Severity key

| Severity | Meaning |
|---|---|
| **Critical** | Exploitable security issue or data-loss risk; fix before next deploy. |
| **High** | Reliability or correctness bug that can break production behavior. |
| **Medium** | Maintainability / tech-debt item that slows development or causes drift. |
| **Low** | Cosmetic, documentation, or nice-to-have cleanup. |

---

## 1. Security (Critical / High)

### S1 — Hardcoded fallback HMAC secret signs 90-day extension tokens
- **Severity:** Critical
- **Location:** `apps/api/src/middleware/auth.ts:41-43`
- **Detail:** `signExtensionToken` falls back to `"onereply_ext_default_secret_fallback"` when `CLERK_SECRET_KEY` is missing. If deployed with the default, anyone can forge valid extension tokens → impersonate users and bypass usage quotas.
- **Remediation:** Remove the fallback; fail hard at startup if `CLERK_SECRET_KEY` is unset. Generate a strong random secret for production.
- **Status:** Open

### S2 — Real API keys stored on disk in `extension/.env`
- **Severity:** Critical
- **Location:** `extension/.env`
- **Detail:** Groq and NVIDIA API keys are present locally. The file is gitignored today, but any backup, copy, or CI checkout of the folder leaks them.
- **Remediation:** Rotate both keys immediately. Confirm `.env` stays gitignored. Add a pre-commit/repo scan to block real keys from being committed. Never back up `.env`.
- **Status:** Open

### S3 — CORS reflects arbitrary origins + wildcard fallback
- **Severity:** High
- **Location:** `apps/api/src/index.ts:19-36`
- **Detail:** Origins containing `localhost` or `onereply.app` are echoed back; unknown origins get `"*"`. With `Authorization` allowed, this widens the cross-origin abuse surface.
- **Remediation:** Replace with a strict static allowlist. Remove the `"*"` fallback.
- **Status:** Open

### S4 — Guest identity derived from `cf-connecting-ip` (spoofable)
- **Severity:** High
- **Location:** `apps/api/src/middleware/auth.ts:128`
- **Detail:** `guest_${clientIp}` is used for unauthenticated users. Unless the worker is strictly behind Cloudflare, IPs are spoofable and rotating IPs bypasses the 20-free-drafts guest cap.
- **Remediation:** Only trust `cf-connecting-ip` when running on Cloudflare; otherwise require auth or use a more robust guest identifier.
- **Status:** Open

### S5 — No CSRF protection on state-changing routes
- **Severity:** High
- **Location:** `PUT /api/preferences`, `PUT /api/voice`, `DELETE /api/me` (`apps/api/src/routes/`)
- **Detail:** These routes accept bearer tokens but have no CSRF double-submit or same-site checks.
- **Remediation:** Add CSRF protection or verify same-origin on state-changing API endpoints.
- **Status:** Open

### S6 — Extension auth tokens stored unencrypted
- **Severity:** High
- **Location:** `extension/service-worker.js:13-19`
- **Detail:** `chrome.storage.local` holds `clerk_token`/`authToken` in plaintext. Any script with the `storage` permission can read them.
- **Remediation:** Evaluate encrypting tokens at rest or shortening token TTL; limit storage permission scope.
- **Status:** Open

### S7 — Cross-domain `postMessage` with `targetOrigin: "*"`
- **Severity:** Medium
- **Location:** `extension/content.js:25-48`
- **Detail:** The auth-sync bridge broadcasts on `*`; a malicious same-origin script on x.com/onereply.app can listen.
- **Remediation:** Restrict `targetOrigin` to the expected origin.
- **Status:** Open

### S8 — Hardcoded test Clerk publishable key in client bundle
- **Severity:** Medium
- **Location:** `apps/web/src/app/layout.tsx:26`
- **Detail:** A `pk_test_...` fallback is embedded in frontend code.
- **Remediation:** Remove the fallback; require `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` at build time.
- **Status:** Open

---

## 2. Reliability & Correctness

### R1 — Usage check-then-increment is not atomic (TOCTOU race)
- **Severity:** High
- **Location:** `apps/api/src/routes/generate.ts:65-86` and `:151-160`
- **Detail:** The app reads `daily_usage`, then increments later. Concurrent requests can both pass the allowance check and exceed the daily limit.
- **Remediation:** Make the check + increment atomic, e.g. a single conditional `UPDATE ... WHERE generation_count < limit`.
- **Status:** Open

### R2 — Fragile X DOM coupling
- **Severity:** High
- **Location:** `extension/content.js` (selectors like `data-testid="AppTabBar_Profile_Link"`)
- **Detail:** Selectors break whenever X changes its UI. No fallback or version pinning; the extension can silently stop extracting context.
- **Remediation:** Add fallback selectors and a health check that reports when context extraction fails.
- **Status:** Open

### R3 — No retry/backoff on AI provider failover
- **Severity:** Medium
- **Location:** `apps/api/src/services/ai.ts:47-78`
- **Detail:** One Groq attempt, then straight to NVIDIA. Transient errors surface as failures to the user.
- **Remediation:** Add retry with exponential backoff before failing over.
- **Status:** Open

### R4 — Unverified Clerk JWT fallback path
- **Severity:** Medium
- **Location:** `apps/api/src/middleware/auth.ts:160-178`
- **Detail:** Structural `atob` parsing without signature verification exists for dev/test tokens. Must never run in production.
- **Remediation:** Guard strictly on `ENVIRONMENT === "development/test"`; ensure production always verifies cryptographically.
- **Status:** Open

---

## 3. Maintainability & Code Quality

### M1 — Duplicated engine logic between extension and API
- **Severity:** Medium
- **Location:** `apps/api/src/engine.ts` vs `extension/core/engine.js` (angles, tactics, linting, novelty scoring)
- **Detail:** Near-duplicates. Drift risk — behavior can diverge between extension and API.
- **Remediation:** Share one source of truth, or add a test asserting both implementations stay in sync.
- **Status:** Open

### M2 — Monolithic files
- **Severity:** Medium
- **Location:** `content.js` (42 KB), `sidepanel.js` (67 KB), `sidepanel.css` (68 KB), `sidepanel.html` (67 KB)
- **Detail:** Hard to navigate, review, and test in isolation.
- **Remediation:** Split into modules by concern.
- **Status:** Open

### M3 — Sparse API test coverage
- **Severity:** Medium
- **Location:** `apps/api/tests/`
- **Detail:** Covers health, me, preferences, usage, and generate validation only. No happy-path generate/refine/voice/extension-token tests, no D1 failure paths, no web-app or e2e tests.
- **Remediation:** Add happy-path and error-path tests for all API routes.
- **Status:** Open

### M4 — Inline styles and magic strings
- **Severity:** Low
- **Location:** Across `apps/web/src/components/`
- **Detail:** Duplicated `shadow-[...]`, `tracking-[-0.04em]`, etc. Hard to keep the design system consistent.
- **Remediation:** Extract to design tokens / shared CSS classes.
- **Status:** Open

---

## 4. Product & Data

### P1 — Dashboard connection unverified
- **Severity:** Medium
- **Location:** `apps/web/src/app/dashboard/page.tsx`
- **Detail:** Docs require all dashboard data to be genuinely connected; confirm the dashboard actually calls `/api/me`, `/api/usage`, `/api/voice`, `/api/preferences` rather than mocking data.
- **Remediation:** Audit dashboard data connections; remove any mocks presented as functional.
- **Status:** Open

### P2 — Pricing hardcoded
- **Severity:** Low
- **Location:** `apps/web/src/components/PricingSection.tsx`
- **Detail:** Free / Creator / Legend are hardcoded (Legend = "Coming Soon"). By design, but must stay synced with actual entitlements in D1.
- **Remediation:** Keep pricing display in sync with D1 plan entitlements.
- **Status:** Open

---

## 5. Repo hygiene

### H1 — Untracked build artifact
- **Severity:** Low
- **Location:** `apps/web/tsconfig.tsbuildinfo`
- **Detail:** Untracked TypeScript build info file in the working tree.
- **Remediation:** Add to `.gitignore` or commit intentionally.
- **Status:** Open

### H2 — Branch name typo
- **Severity:** Low
- **Location:** Branch `expriement/ui` (missing "m" in "experiment")
- **Detail:** Cosmetic, but may confuse automation or PR tooling.
- **Remediation:** Rename branch when convenient.
- **Status:** Open

---

## Prioritized action plan (suggested order)

1. **Rotate Groq + NVIDIA keys** and confirm `extension/.env` stays gitignored (S2).
2. **Remove HMAC fallback secret**; fail hard if `CLERK_SECRET_KEY` is missing (S1).
3. **Tighten CORS** to a strict allowlist, no `"*"` (S3).
4. **Fix usage TOCTOU race** with atomic conditional update (R1).
5. **Add CSRF protection** on state-changing routes (S5).
6. **Deduplicate engine** logic between extension and API (M1).
7. **Expand API test coverage** for all routes (M3).
8. **Remove hardcoded Clerk test key** from `layout.tsx` (S8).

---

## Review cadence

Review this register at the start of each sprint and before every production deploy. Mark items as `Fixed` with the PR/commit that resolved them, or move to `Accepted risk` with a written rationale.
