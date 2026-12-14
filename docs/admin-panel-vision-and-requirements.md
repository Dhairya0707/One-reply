# OneReply Admin Panel — Vision & Requirements Document

**Status:** Draft for Review  
**Date:** 2026-12-13  
**Target App:** `apps/admin` (Standalone Next.js App)  
**Backend:** `apps/api` (`/api/admin/*`)  
**Constraint:** Do **not** modify or disrupt the existing live admin routes in `apps/web/src/app/admin` until the new standalone admin panel is verified and ready for cutover.

---

## 1. Vision

Build a dedicated, standalone internal operations console (**`apps/admin`**) for OneReply that is completely decoupled from the customer-facing marketing/web app (`apps/web`).

### Why Separate?
- **Independent Auth & Security Boundary:** Controlled by simple, static environment credentials (`ADMIN_USERNAME` / `ADMIN_PASSWORD`) rather than relying on customer Clerk sessions or `admin_memberships` bootstrapping.
- **Operator-First UX:** A fast, data-dense, internal-tool interface tailored for daily user support, resource allocation, plan/grant management, and system observability—without customer UI constraints.
- **Zero Impact on Live Site:** `apps/web` stays lean and focused on users, and we can iterate, deploy, and host `apps/admin` independently (e.g., on port `3001` locally and a dedicated admin subdomain in production).

---

## 2. Architecture & Authentication

### 2.1 Standalone Next.js App (`apps/admin`)
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS, `lucide-react`).
- **Local Port:** `3001` (`next dev -p 3001`) so it runs alongside `apps/web` (`3000`) and `apps/api` (`8787`).
- **API Communication:** Dedicated typed API client talking to `apps/api` (`NEXT_PUBLIC_API_URL`), authenticating via an `Authorization: Bearer <admin_token>` header (and/or `HttpOnly` cookie managed by `apps/admin`).

### 2.2 Env-Controlled Static Login (`apps/api` + `apps/admin`)
- **Environment Variables (`apps/api`):**
  - `ADMIN_USERNAME` — Static admin username (e.g., `admin`).
  - `ADMIN_PASSWORD` — Static admin password (stored as a secret in `.dev.vars` / Cloudflare Worker secrets).
  - `ADMIN_TOKEN_SECRET` — Secret key used to sign/verify HMAC-SHA256 admin session tokens with expiry.
- **Auth Endpoints (`apps/api`):**
  - `POST /api/admin/auth/login` — Validates `username` + `password` against `ADMIN_USERNAME` / `ADMIN_PASSWORD` (constant-time comparison) and returns a signed admin JWT/HMAC token + expiry.
  - `GET /api/admin/me` — Returns `{ userId, role, authMethod }`.
- **Middleware (`apps/api/src/middleware/adminAuth.ts`):**
  - Accept the signed static admin token **in addition to** existing Clerk admin sessions (so the existing `apps/web/src/app/admin` continues working untouched during transition).
  - Update CORS configuration in `apps/api` to allow requests from the `apps/admin` origin.
- **Route Protection (`apps/admin`):**
  - Unauthenticated requests redirect to `/login`.
  - Clean sign-in screen with username/password, error feedback, and "Sign out" in the sidebar.

---

## 3. Functional Requirements

### 3.1 Main Dashboard (`/`)
High-level operational pulse at a glance:
- **KPI Cards:** Total users, active Pro/Creator subscribers, active complimentary grants, daily generations / refinements / voice analyses, and error rate.
- **Quick User Lookup:** Search bar right on the dashboard to jump directly to any user by email or user ID.
- **Recent Admin Actions:** Latest entries from `admin_audit_log` so you can see recent changes immediately.
- **System Health Strip:** Billing enabled status, DB/API health, and quick links to Observability & Billing.

### 3.2 User Management (`/users` and `/users/[id]`) — Primary Focus
This is the core workflow of the admin panel: checking users, allocating resources, changing plans/limits, and managing flexible grants.

#### A. Users Directory (`/users`)
- **Search & Filters:**
  - Search by email or `userId`.
  - Filter by status (`active`, `suspended`), effective plan (`free`, `pro`), or grant status (`has_active_grant`).
- **Actions:**
  - **Sync Clerk Users** button (`POST /api/admin/users/sync-clerk`) with feedback on how many users were synced.
  - Click any row to open the full **User Inspector** (`/users/[id]`).

#### B. User Inspector & Controls (`/users/[id]`)
- **Profile & Status Header:** Email, User ID, account status badge (`active` / `suspended`), created date, effective plan (`Free` / `Creator`), and quick actions (**Suspend / Reactivate**, **Revoke Extension Sessions**).
- **Live Entitlements & Usage Card:**
  - Visual progress bars for today's usage vs. effective daily limits:
    - `generation` (used / daily limit / remaining)
    - `refine` (used / daily limit / remaining)
    - `voice_analysis` (used / daily limit / remaining)
  - Feature flags (`allowVoiceStudio`, `allowRefinements`) and source of entitlement (plan policy vs. grant vs. limit override).
- **Flexible Access Grants (Upgraded from fixed 7-day):**
  - Grant `pro` (Creator) access with **full control over duration**:
    - **Quick Presets:** `7 days`, `14 days`, `30 days (1 month)`, `90 days (3 months)`, `1 year (365 days)`, `Lifetime (No expiry)`.
    - **Custom Duration:** Enter any number of days (e.g., `45` days) **OR** pick an exact expiry date & time.
    - Maps cleanly to `expiresAt` (Unix seconds, or `null` for lifetime) on `POST /api/admin/users/:id/grants`.
  - Optional reason field (defaults to `"Owner complimentary grant"`).
  - **Active & Historical Grants Table:** Shows grant ID, plan, start date, expiry date (or Lifetime), status (`Active` / `Expired` / `Revoked`), created by, reason, and a one-click **Revoke** button (`POST /api/admin/users/:id/grants/:grantId/revoke`).
- **Resource & Limit Overrides:**
  - Set custom daily limits per user (`generationDailyLimit`, `refineDailyLimit`, `voiceAnalysisDailyLimit`) via `PUT /api/admin/users/:id/limits`.
  - Support setting a field to `null` (reset to plan default) and an optional override expiry date/duration (presets or custom date).
- **Quota Adjustments (Instant Credits / Deductions):**
  - Adjust daily quota for `generation`, `refine`, or `voice_analysis` (`POST /api/admin/users/:id/quota-adjustments`) by a positive or negative delta with reason.
- **Account & Session Actions:**
  - **Suspend / Reactivate User** with reason (`POST /api/admin/users/:id/suspend` & `/reactivate`).
  - **Revoke All Extension Sessions** (`POST /api/admin/users/:id/revoke-extension-sessions`).
- **User Audit History:** Filtered audit log entries specific to this user.

### 3.3 Plans & Policies (`/plans`)
- View current and historical versions of `plan_policies` for `free` and `pro` (`GET /api/admin/plans`).
- Publish a new policy version (`POST /api/admin/plans/:plan/policies`) with:
  - `generationDailyLimit`
  - `refineDailyLimit`
  - `voiceAnalysisDailyLimit`
  - `allowVoiceStudio` toggle
  - `allowRefinements` toggle
  - Change `reason`

### 3.4 Observability (`/observability`)
- Consume `GET /api/admin/observability` to display:
  - Request volume, error counts, and latency metrics.
  - AI generation / refinement / voice analysis operational health and recent error details.

### 3.5 Billing (`/billing`)
- Consume `GET /api/admin/billing` to display:
  - Checkout availability status.
  - Subscriptions table (user, plan, status, current period, provider IDs).
  - Recent billing webhook events with status and payload/error inspection.

### 3.6 Audit Log (`/audit`)
- Consume `GET /api/admin/audit` to display:
  - Searchable, filterable table of all admin actions (`action`, `actor_user_id`, `target_user_id`, `reason`, timestamp, `request_id`).
  - Expandable row / drawer to inspect `before_json` vs. `after_json` state.

---

## 4. Non-Functional & UX Requirements

- **Safety & Auditability:** Every mutation shows a clear confirmation/summary, allows entering a reason, and refreshes the user's live entitlements immediately after completion.
- **Clean Visual Design:**
  - Persistent left sidebar navigation (`Dashboard`, `Users`, `Plans`, `Observability`, `Billing`, `Audit Log`) + top bar with quick user search and admin status.
  - High-contrast, clean typography (`Geist` / `Inter`), tabular numbers for metrics/quotas, and clear status badges.
  - Toast notifications for success/error states on every API call.
- **No Breaking Changes to Live Website:** `apps/web/src/app/admin` and `apps/web/src/lib/admin-api.ts` remain untouched during development.

---

## 5. Implementation Roadmap

1. **Phase 1 — Backend Static Auth & CORS (`apps/api`):**
   - Add `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_TOKEN_SECRET` support.
   - Add `POST /api/admin/auth/login` and update `adminAuth.ts` + CORS (preserving Clerk admin auth compatibility).
2. **Phase 2 — `apps/admin` Scaffold & Auth:**
   - Initialize Next.js app in `apps/admin` (port `3001`), Tailwind CSS, typed API client, `/login` page, and main sidebar shell.
3. **Phase 3 — Dashboard & User Management:**
   - Build `/` Overview and `/users` + `/users/[id]` with flexible grant duration picker, limit overrides, quota adjustments, suspend/reactivate, and session revocation.
4. **Phase 4 — Plans, Observability, Billing, Audit:**
   - Build `/plans`, `/observability`, `/billing`, and `/audit` pages.
5. **Phase 5 — Verification & Cutover:**
   - End-to-end verification of login, user management, flexible grants (e.g., 1 month / custom days / lifetime), and all admin API routes.
   - Optionally remove `apps/web/src/app/admin` once you confirm the new panel is live and ready.
