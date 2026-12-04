# OneReply — Phase 0 Data-Flow & Data-Inventory Audit

> **Status:** Phase 0 inventory complete. Draft policy pages and implementation changes have since been made; the current-state addendum below is authoritative wherever the original snapshot conflicts with it.
> **Initial snapshot:** 2026-11-30, before Phases 1–4. This document has been reconciled with the current working tree on 2026-11-30.
> **Purpose:** Establish exactly what data OneReply reads, sends, stores, retains, and deletes so the privacy policy, terms, security page, and Chrome Web Store disclosures match the code.

## Current-state addendum — verified December 4, 2026

This addendum supersedes stale statements in the initial snapshot below. It reflects the current code, not production account settings. The production domain remains undecided; site and extension examples use environment-driven localhost URLs. The legal pages are drafts with TODO markers and have not been published to a production domain.

### Data collected, sent, and stored

- On X/Twitter, the extension reads the open post and nearby context (author/handle, URL, quote/parent context, link/card details, media alt text and image URL, and up to five nearby replies). It reads the user's own profile posts/replies only when the user starts a Voice Studio scan; the interface caps the scan at 40 posts and 50 replies. It does not read DMs or browse the user's whole timeline in the background.
- The user may enter a rough take, draft, previous drafts, Voice Studio samples/profile, and custom guidance. Generate/refine/voice-analysis requests send relevant content through the OneReply API to Groq, with NVIDIA used as an AI fallback. The first image URL may be included in the provider request.
- D1 stores user ID/email/plan, preferences (including the user's auto-start drafting choice), saved voice profile/custom guidance, and daily generation/refinement counters. API route code does not persist post text, prompts, or generated/refined drafts in D1.
- Chrome `storage.local` stores authentication tokens, preferences/theme, voice profile/guidance, owner handle, and scanned writing samples. It can persist until removed, Chrome storage is cleared, or the extension is uninstalled. The dashboard can request a full extension-local clear only when a connected extension page receives the message.
- The export endpoint returns OneReply's D1 user row, preferences, saved voice profile, and usage counters as JSON. It is not a full Clerk export and does not include browser-local extension data or provider/infrastructure logs.
- Account deletion revokes OneReply access first, records a tombstone and durable retry state, cancels known subscriptions, requests deletion of the Clerk identity, and removes user preferences, voice profiles, and usage rows after provider cleanup succeeds. Billing/audit rows remain pending an approved retention policy. When the dashboard can reach the extension, it asks the extension to clear local storage; if it is disconnected, browser-local data remains. AI-provider and infrastructure logs are outside this route's deletion behavior.
- Contact uses `mailto:` links only when `NEXT_PUBLIC_SUPPORT_EMAIL` or `NEXT_PUBLIC_BUSINESS_EMAIL` is configured. The site does not submit or store messages; when no address is configured it shows a pending-publication message. No Turnstile or server-side contact transport is present.
- Auto-start drafting is an optional preference, off by default. When enabled, the extension starts a draft for a newly opened post; it never submits the reply. The preference syncs through the dashboard/API and is stored in D1. Existing D1 databases receive the column through additive migration `0006_auto_start_preference.sql`.

### Current third parties, logs, retention, and human access

- **Cloudflare Workers/D1:** Runs API and stores the listed D1 records. Repository Wrangler config enables persisted Workers logs and traces and enables query-string redaction; connected production Worker settings inspected on December 4 had query-string redaction disabled and no request limiter binding. API production error logs now omit raw error messages because provider errors can contain user content. Request logs include a generated request ID, trace ID, method, path, status, duration, and environment. This does not establish Cloudflare log retention, backup retention, or staff access; these remain unverified.
- **Clerk:** Authentication and account identity. The app can request deletion of the Clerk user, but Clerk retention/subprocessors and service-side logs require account-level verification.
- **Groq and NVIDIA:** Receive relevant prompt content (including X context and user-provided drafts/profile/guidance) for generation, refinement, or voice analysis. Retention, model-training use, subprocessors, and human review are unknown from the repository and remain TODO.
- **Fontshare:** Delivers the marketing fonts and receives the usual browser request metadata; its service-side retention needs verification.
- **X/Twitter and `twimg.com`:** The extension reads X page content in the user's browser and loads public media/avatar URLs. An image URL may be passed to the AI provider.
- Dodo Payments is integrated in code and `DODO_BILLING_ENABLED=true` is set in local production/test Wrangler configs at the owner's direction. The inspected deployed production Worker had no Dodo bindings/secrets, so live checkout is not established. Dodo handles checkout and subscription management when configured; OneReply stores provider/customer/subscription identifiers, checkout attempts, webhook payloads, and billing state. Retention and access settings require account evidence.
- Optional Umami page analytics loads only when its site ID and script URL are configured. Automatic page tracking excludes authentication/admin and omits query strings; configured product events are allowlisted. Whether it is deployed/enabled and its retention/access settings remain unverified.
- Optional Langfuse telemetry loads only when credentials are configured. API trace payloads contain operation, provider/model, outcome, latency, token counts, release/environment, request ID, and trace ID; the implementation does not send user prompts, generated replies, or account IDs. Provider retention/access/region still need verification. No advertising, separate error-monitoring, or uptime-monitoring integration was found.
- No OneReply staff review console or API for generated drafts exists. Cloudflare account/D1 access can expose stored account and voice-profile records; provider operator access to in-flight prompts depends on service controls and terms. The exact set of people with access cannot be established from source code.

### Current configuration and security notes

- Site metadata/canonical/sitemap/robots/OG URLs and extension web/API URLs are environment-driven and default to `http://localhost:3000` and `http://localhost:8787`. No production web domain has been selected or embedded in current build configuration.
- The extension build derives its host permissions and auth-bridge origin from `extension/.env` (`API_BASE_URL`, `WEB_APP_URL`). The checked-in manifest is a local-development default; a production build requires the selected origins and extension ID.
- API CORS accepts explicitly configured web and extension origins. Local web origins and any Chrome extension origin are accepted only outside `ENVIRONMENT=production`; production must set the exact web and extension origins.
- Extension HMAC tokens now require the configured Clerk secret; the hardcoded fallback secret has been removed. Production Clerk JWT verification requires a non-placeholder Clerk secret. Structural JWT parsing is limited to development/test mode.
- API input schemas have length limits and a 512 KiB body cap. A Cloudflare per-IP limiter (120 requests/minute per edge location) is in repository config; its production binding was absent in the inspected deployment, so deployed enforcement is not established. Security headers are configured in Next.js; CSP/HSTS, HTTPS/www redirects, monitoring, backups, and privacy-friendly analytics deployment remain incomplete or undecided.

### Current policy boundaries

- The Privacy, Terms, and Refund pages are drafts based on source-code findings. Unknowns such as provider retention/access, legal identity, minimum age, support contacts, governing law, and notification process remain visible TODOs; legal review is still required.
- Billing endpoints and Dodo webhook/recovery code exist. Live checkout is not verified because production Dodo bindings/catalog/webhook are not configured in the inspected Worker. Current configured limits are Free 20 generations/day and Creator (internal `pro`) 500/day; refinement limits are separately configured at 100/day and 2,500/day.
- `robots.txt` permits named AI crawlers on selected public pages. Cloudflare bot/AI crawler dashboard settings have not been inspected.

See `docs/production-migration/phase-0-audit.md` and `docs/production-migration/TODO.md` for the phase record and consolidated open items.

---

## 1. Audit scope & method

Files inspected directly:

- `extension/manifest.json`
- `extension/content.js`, `extension/core/*.js`
- `extension/service-worker.js`
- `extension/sidepanel.js`, `extension/sidepanel.html`, `extension/sidepanel.css` (read-only; **not modified**)
- `apps/api/src/index.ts`, `engine.ts`, `types.ts`
- `apps/api/src/routes/*.ts` (auth, generate, refine, voice, preferences, usage, me, health)
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/providers/groq.ts`, `providers/nvidia.ts`
- `apps/api/src/services/ai.ts`
- `apps/api/src/database/schema.sql`
- `apps/api/wrangler.json`, `.dev.vars.example`
- `apps/web/src/app/*`, `apps/web/src/components/*`, `apps/web/next.config.mjs`, `.env.example`
- `apps/web/public/`
- Package manifests and lockfile-derived dependency list

No live production environment, Cloudflare dashboard, Clerk dashboard, Groq/NVIDIA account, or payment dashboard was available. Items that require those are marked **TODO — verify**.

---

## 2. System map

> The map and inventory in Sections 2–10 record the initial preimplementation audit. Read the current-state addendum above first; it supersedes any conflicting domain, logging, deletion/export, contact, permission, or security findings below.

```
User's Chrome browser
├── x.com / twitter.com tab
│   └── content.js (DOM reader + composer writer + profile scanner)
├── Chrome Side Panel
│   └── sidepanel.js (UI, local storage, calls service worker)
└── chrome.storage.local (extension data)
        │
        ▼
service-worker.js (message proxy; holds Clerk/extension token)
        │  HTTPS
        ▼
Cloudflare Workers API (apps/api, Hono)
├── Clerk auth middleware
├── Groq API (primary AI)
├── NVIDIA NIM API (fallback AI)
└── Cloudflare D1 (users, preferences, voice profiles, usage)
        │
        ▼
onereply.app web app (Next.js)
├── Clerk (sign-in, session)
├── Fontshare (webfonts)
└── extension auth bridge (postMessage → content.js → chrome.storage)
```

Third parties found in code: **Cloudflare** (Workers, D1, logs), **Clerk** (auth), **Groq** (AI), **NVIDIA** (AI fallback), **Fontshare** (webfonts), **X/Twitter + twimg.com** (page/media). **Dodo Payments is mentioned in dashboard copy but is not integrated.** No analytics, ads, error-monitoring, email-sending, or uptime service is present.

---

## 3. Data-flow inventory

### 3.1 Read from x.com pages

| Data element | When | Where it goes | Stored? |
|---|---|---|---|
| Active/focal post text (truncated to 1,400 chars) | Automatically on any X page via DOM extraction + `MutationObserver` | Extension service worker memory (`POST_CONTEXT`), then side panel | Not persisted by the extension; sent to API only when the user clicks generate/refine |
| Author display name, @handle, avatar URL | Same | Side panel; avatar URL rendered from `pbs.twimg.com` | Not persisted |
| Post URL/ID | Same | Side panel / payload | Not persisted |
| Quoted post text and quoted @handle | Same | Side panel / payload | Not persisted |
| Parent/conversation post text (truncated to 400 chars) | Same | Side panel / payload | Not persisted |
| Link URL, link domain, card title/description | Same | Side panel / payload | Not persisted |
| Media flags (image/video/GIF), image alt text, up to 4 image/video-poster URLs | Same | Side panel; first image/poster URL is sent to API as `imageUrl` | Not persisted |
| Up to 5 subsequent thread replies (handle, name, text, media flags) | Same | Side panel / payload when `contextAware` is on | Not persisted |
| Promoted/ad posts | Same | Explicitly filtered out (`isAdOrPromotedArticle`, `Promoted`/`Ad by`/`Sponsored`) | Not persisted |
| Up to 40 own profile posts and up to 50 own replies (text, status URL/id, "reacting to media" flag) | **Only when the user clicks Scan Posts / Scan Replies** on their own X profile tab; involves scrolling and then restoring scroll position | `chrome.storage.local` (`adoptedPosts`, `adoptedReplies`) | Persisted locally until cleared or extension uninstalled |
| Logged-in handle/profile identity | When scanning a profile page or resolving the active account | `chrome.storage.local` (`ownerHandle`) | Persisted locally |
| X web session cookie | Never read by code | — | — |

**Not read:** DMs, notifications, bookmarks, followers/following lists, timelines, search history, password, payment data, or non-X browsing. The content script does not crawl in the background; it reacts to the page the user has open.

### 3.2 Entered by the user

| Data | Where entered | Sent to API? | Stored? |
|---|---|---|---|
| Email / account identity | Clerk sign-in/sign-up | Token only | Clerk; `users.email` in D1 |
| Optional reply angle / "take" | Side panel | Yes, in generation/refinement prompt | Not stored server-side |
| Tone, style, length, emoji, voice, human-tone, context-aware, algo, pitch, approach | Side panel Adjust sheet / dashboard | Yes | `user_preferences` in D1; also `chrome.storage.local` |
| Voice profile Markdown (contains quoted samples of the user's own posts/replies) | Voice Studio (side panel or dashboard) | Yes, when `useMyVoice` is on | `voice_profiles.profile_markdown` in D1 if saved via dashboard; also `chrome.storage.local` |
| Custom guidance / banned phrases (max 400 chars in UI) | Voice Studio | Yes, when `useMyVoice` is on | `voice_profiles.custom_guidance` in D1 if saved via dashboard; also `chrome.storage.local` |
| Generated/edited draft text | Side panel textarea | Yes on refinement and as `previousDrafts` on regeneration | Not stored in D1; in side-panel memory only |
| Pairing token | Dashboard | Token used as bearer credential | `chrome.storage.local` (`clerk_token`, `authToken`, `token`) |
| Contact form data | **No form exists yet** | — | — |
| Payment data | **No payment flow exists** | — | — |

### 3.3 Stored by OneReply

#### Cloudflare D1 (`apps/api/src/database/schema.sql`)

| Table | Fields | Content | Retention |
|---|---|---|---|
| `users` | `id` (Clerk user id), `email`, `plan`, `created_at`, `updated_at` | Account identity + plan | Until account deletion; no automatic expiry |
| `user_preferences` | tone, style, length, emoji, tactic, pitch, spin, algo, human-tone, context-aware, timestamps | Writing preferences | Until account deletion (FK cascade) |
| `voice_profiles` | `profile_markdown`, `custom_guidance`, `updated_at` | Synthesized style profile, which may contain direct quotes of the user's own posts/replies; custom rules | Until account deletion (FK cascade) |
| `daily_usage` | `user_id`, `date_utc`, `generation_count`, `refine_count` | Daily counters only; no post/draft content | Until account deletion (FK cascade); no TTL/purge job |

**No table stores post text, thread text, prompts, generated replies, or refinement drafts.** Verified by schema and by every route: no draft/post INSERT exists.

#### `chrome.storage.local`

Verified keys:

- `clerk_token`, `authToken`, `token` — long-lived (90-day) extension session token
- `api_base_url` — optional backend override
- `onereply_theme` / theme choice
- `onereply_adjust_params_v1`, `oneReplyDials` — writing dials
- `voiceProfile`, `voiceProfileMarkdown`, `voiceProfileUpdatedAt` — voice profile
- `customInstructions` — custom rules
- `adoptedPosts` (≤40), `adoptedReplies` (≤50), legacy `voicePosts`/`voiceReplies` — scanned own writing samples
- `ownerHandle` — user's X handle

Retention: until the user clears the data, clears extension storage, signs out (token only), or uninstalls the extension. Scan data has explicit Clear buttons; the voice profile and settings do not have a single "delete all local data" control.

#### Browser `localStorage` (web app)

- `onereply-theme` only.

#### Clerk

- Account identity, email, session tokens, and Clerk-managed authentication metadata. Retention and sub-processors are governed by Clerk's terms (**TODO — verify Clerk DPA/sub-processors/retention**).

### 3.4 Sent to third parties

| Recipient | Data | Purpose | Retention / human access |
|---|---|---|---|
| **Cloudflare Workers** | All API request bodies, including post text, thread context, voice profile, user take, drafts | Run the API, enforce auth/quotas, call AI providers | Request processed in memory. `wrangler.json` enables `observability.logs.invocation_logs`; code does not intentionally log prompt/reply content. `console.error("API Error:", err)` can log provider error bodies. **TODO — verify Cloudflare log retention and whether error bodies can contain prompt text.** |
| **Cloudflare D1** | Users, email, plan, preferences, voice profile, usage counts | Persistence | Until deletion; Cloudflare-managed backups/regions **TODO — verify** |
| **Groq** | Full assembled prompt: post text, author, quote/parent/thread context, link/card metadata, image URL, user take, voice profile, custom guidance, recent drafts, refine draft | Generate/refine replies | Governed by Groq's terms; **TODO — verify retention, training use, sub-processors, human review** |
| **NVIDIA NIM** | Same prompt payload, used only if Groq fails | Fallback generation | Governed by NVIDIA's terms; **TODO — verify retention/training/human review** |
| **Clerk** | Email, identity, session | Authentication | Clerk terms; **TODO — verify** |
| **Fontshare** | IP/headers when loading webfonts on the marketing site | Typography | Fontshare/CDN logs; **TODO — verify** |
| **X / twimg.com** | Avatar and media URLs are loaded by the browser; the API passes an image URL to the AI provider, which fetches it | Display and image-aware drafting | Public X media; X terms apply |
| **Dodo Payments** | None — no SDK, key, route, or checkout in the current code | — | Not a processor today; any earlier dashboard mention has been removed |
| **Analytics / ads / error monitoring** | None found | — | — |

### 3.5 Human access to user content

- **No admin dashboard, support console, or database browser exists in the repo.** No code path lets a OneReply employee read drafts.
- A person with Cloudflare/D1 credentials (currently the founder/operator) can read `users.email`, plan, preferences, `voice_profiles.profile_markdown`, `custom_guidance`, and usage counts.
- Generated drafts are **not** in D1, but they transit Cloudflare Workers and are sent to Groq/NVIDIA; provider personnel access depends on provider terms (**TODO**).
- The support mailbox is not configured in the current environment (`NEXT_PUBLIC_SUPPORT_EMAIL` is empty); the domain and mailbox are still owner decisions.
- Clerk personnel can access Clerk-held account data under Clerk's terms.
- Chrome Web Store Limited Use requires disclosure of human-read exceptions; the current implementation has no explicit consent flow for support access, so the policy must be precise and the product may need a support-access consent/control before claiming otherwise.

---

## 4. Extension permission audit — initial snapshot

`extension/manifest.json`:

| Permission / host | Why it exists in code | Risk / note |
|---|---|---|
| `sidePanel` | Opens `sidepanel.html` | Core UI |
| `storage` | Local token, settings, voice samples, profile | Stores sensitive writing samples and a 90-day token locally |
| `activeTab` | Lets side panel target the current tab | Used with `tabs`/`scripting` |
| `scripting` | Fallback re-injection of `dist/content.js` if messaging fails | Can inject into the active tab; content script only extracts X selectors |
| `tabs` | `chrome.tabs.query`, `create`, `update`, `sendMessage` | Grants access to tab URL/title metadata, broader than strictly needed |
| `https://x.com/*`, `https://twitter.com/*` | Read the post/thread the user is viewing; insert drafts | Core purpose |
| `https://*.twimg.com/*` | Render X avatars/media | Read-only image host |
| `http://localhost:8787/*` | Local API dev | In the tracked manifest; `build.mjs` replaces it with the exact configured `API_BASE_URL` origin |
| `http://localhost:3000/*` | Web auth bridge dev | In the tracked manifest; `build.mjs` replaces it with the exact configured `WEB_APP_URL` origin |

Current status (Phase 5): the tracked manifest contains the localhost entries above; the build replaces them with the exact configured API and web origins. The earlier `*.onereply.app` / `*.workers.dev` wildcard entries are not in the tracked manifest.

Not requested: `cookies`, `history`, `bookmarks`, `downloads`, `identity`, `webRequest`, `management`, `debugger`, `clipboardWrite` (copy uses the side-panel clipboard API), `nativeMessaging`.

Security observations from the initial snapshot, updated to the current tree:

- The auth bridge accepts a token via `window.postMessage` on the configured web origin and persists it in `chrome.storage.local`. Any script able to post that message on that origin could set a token. The extension build injects the configured web origin into the message check.
- The extension token is a 90-day HMAC bearer token. The fallback secret has been removed; token issuance and verification fail when `CLERK_SECRET_KEY` is absent or a dummy value.
- CORS no longer falls back to `"*"`. It accepts the configured `WEB_APP_ORIGIN` / `EXTENSION_ORIGIN`; localhost and arbitrary `chrome-extension://` origins are accepted only outside `ENVIRONMENT=production`.
- There is still no per-request/IP rate limiting beyond daily quotas. Next.js sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. CSP, HSTS, WAF, Turnstile, and monitoring remain absent.
- The extension build injects the configured web origin; there is no hardcoded production dashboard domain in the built path. Local development still targets `http://localhost:3000`.
- The web app no longer uses a hardcoded Clerk publishable-key fallback; `ClerkProvider` reads the environment value.
- The dashboard now has export and delete-account controls, backed by `GET /api/me/export` and `DELETE /api/me`.

---

## 5. Backend route inventory & auth — initial snapshot

| Route | Auth | Reads | Writes | Notes |
|---|---|---|---|---|
| `GET /health` | Public | Env | — | Exposes provider configured/key count, environment, DB bound |
| `POST /api/generate` | Clerk / extension token | Post/thread/voice/preferences | `daily_usage.generation_count` | Builds prompt, calls AI, lints, scores freshness |
| `POST /api/refine` | Clerk / extension token | Draft + post context + voice | `daily_usage.refine_count` | Action enum mismatch with side panel (see §7) |
| `POST /api/voice/analyze` | Clerk / extension token | Scanned posts/replies | — | Returns profile; does not write it |
| `GET/PUT /api/voice` | Clerk / extension token | Voice profile | `voice_profiles` | Dashboard uses PUT |
| `GET/PUT /api/preferences` | Clerk / extension token | Preferences | `user_preferences` | Extension sends PUT from `saveParams()` |
| `GET /api/usage` | Clerk / extension token | Usage row | — | Daily counters |
| `GET /api/me` | Clerk / extension token | User row | — | Account info |
| `DELETE /api/me` | Clerk / extension token | User id | Deletes preferences, voice profile, usage, and `users` row, then deletes the Clerk user | Dashboard calls it; extension-local clear is best-effort |
| `POST/GET /api/auth/extension-token` | Clerk / extension token | User id/email/plan | — | Issues 90-day HMAC token |

Auth: bearer token is either a Clerk session JWT or an `onereply_ext_` HMAC token. User id is derived server-side from the token; client-supplied user ids are ignored. Guest mode exists but production `wrangler.json` sets `ALLOW_GUEST_ACCESS: "false"`. If enabled, guests are keyed by a sanitized `cf-connecting-ip` and receive usage rows with no email.

Input validation: Zod schemas on generate/refine/preferences/voice. `refine` rejects unknown action values. No file uploads.

---

## 6. Deletion, export & retention — initial snapshot

### What exists

- `DELETE /api/me` explicitly deletes `user_preferences`, `voice_profiles`, `daily_usage`, and the `users` row, then deletes the Clerk user. If Clerk deletion fails, the D1 rows have already been removed and the dashboard reports an error.
- The dashboard has export (`GET /api/me/export`) and delete-account controls.
- Sign-out in the side panel removes `clerk_token`, `authToken`, `token` from `chrome.storage.local`.
- Voice Studio has per-sample remove controls and Clear buttons for scanned posts/replies.
- Extension can be uninstalled to remove all local data.

### What is still missing / uncertain

- The export is OneReply D1 data only; it does not include all Clerk data, browser-local extension data, or provider/infrastructure logs.
- Extension-local clearing is best-effort and only reaches a connected extension through an open web page.
- `DELETE /api/me` does not notify Groq/NVIDIA or reach provider/infrastructure logs.
- D1 foreign-key enforcement is documented by Cloudflare as enabled for every transaction (equivalent to `PRAGMA foreign_keys = on`). Account deletion also uses explicit deletes, so it does not depend solely on cascade behavior. Backup retention/region still need operational confirmation.
- No automated purge/TTL for `daily_usage`, inactive users, or logs.
- Cloudflare log retention and provider retention are unverified.
- The privacy policy cannot honestly promise full deletion "everywhere" until these are addressed or precisely scoped.

---

## 7. Verified claims vs. unverified claims — initial snapshot

### Can be stated now (code-verified)

- OneReply reads the post/thread the user is currently viewing on X, not DMs or the whole timeline.
- It reads the user's own profile posts/replies only when the user explicitly starts a scan.
- It does not auto-post to X; it inserts a draft into the composer and the user publishes manually.
- Generated replies and post text are not stored in OneReply's D1 database.
- Stored account data is: email, plan, preferences, voice profile/custom guidance, usage counts.
- No analytics, advertising, data-broker, or sale of data code exists.
- No payment processor is integrated; billing is not live.
- Data is sent to Cloudflare, Clerk, Groq, and NVIDIA to provide the service; Fontshare serves webfonts.
- The free tier is 20 generations/day; Creator is 500/day (per `wrangler.json` defaults and tested env).
- The Chrome Web Store Limited Use affirmative statement required by Google is:
  > "The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements."
  (Confirmed against `developer.chrome.com/docs/webstore/program-policies/limited-use`, fetched 2026-11-30.)

### Requires TODO / verification before policy text

- Groq and NVIDIA retention, training use, sub-processors, data regions, human review.
- Clerk retention, sub-processors, data regions.
- Cloudflare D1 backups, regions, log retention, and whether invocation logs can include request/response bodies.
- Whether D1 enforces FK cascades in production.
- Legal entity name, business address, governing law, and jurisdiction.
- Whether `support@onereply.app` and a business email are live and monitored.
- Whether the product is offered to users under 13/16/18 and what age gate exists (none found).
- International transfer mechanism (SCCs/DPF) for Clerk/Groq/NVIDIA/Cloudflare.
- Cloudflare bot/AI-crawler settings for Phase 3.
- Whether a support-access consent flow is needed for Limited Use human-read disclosure.
- Email/contact-form provider (none exists today).
- Payment processor, refund mechanics, tax handling, and billing portal (none exists today).

---

## 8. Initial audit gaps before Phases 1–4 (historical snapshot)

> This was the baseline list before implementation. Several items have since been addressed; current status is in the current-state addendum and phase logs.

These are implementation gaps, not policy text. They affect what the policies can truthfully say.

1. **Refine action mismatch — resolved.** `sidepanel.html` now uses `shorter`, `punchier`, `humanize`, `witty`, `softer_pitch`, `bolder`, and `question`, matching the API enum.
2. **Voice profile sync — resolved.** `sidepanel.js` calls `SYNC_VOICE` on profile edit/synthesis; the dashboard also uses `PUT /api/voice`. Extension-built profiles can now sync to D1 when signed in.
3. **Stale legal/dashboard copy — resolved.** `/privacy`, `/terms`, and the dashboard use 20/day (free) and 500/day (pro) and speak in generations; the 25/month and "billing cycle" copy is gone.
4. **Delete account + export — resolved in the repository.** The dashboard has both controls; the API has `GET /api/me/export` and `DELETE /api/me`. Deployed behavior still needs an authenticated production-like test.
5. **Localhost hardcoding — intentional until the domain is chosen.** The dashboard and extension read environment values; the extension build injects the configured web origin.
6. **Secrets/config — resolved in the repository.** HMAC fallback and fake Clerk key fallback removed; CORS requires configured origins; dev/prod behavior is separated. Production values remain TODO.
7. **Logging — partially resolved.** Wrangler invocation logs are disabled and the API error handler logs only status/name. Provider log retention and whether error bodies can contain prompt text remain TODO.
8. **No analytics/error/uptime monitoring — still open.** No analytics SDK, error monitor, or uptime monitor is installed.
9. **No server-side contact form / Turnstile — still open.** The form opens the visitor's email app.
10. **Favicon/OG/sitemap/robots/llms.txt — resolved.** Added in Phase 3 using the existing brand mark.
11. **No payment processor — still open.** Terms/refund must not imply live checkout. The working tree's pricing section currently shows a Creator price and a sign-up CTA; confirm or disable before launch.
12. **Chrome Web Store listing — still open.** Privacy-policy URL, single-purpose description, and data-use disclosures must match this inventory and the final policy.

---

## 9. Decisions first surfaced before Phase 1 (open items now tracked in TODO.md)

1. **Legal entity + address** for the policies (individual/sole proprietor or company).
2. **Governing law + jurisdiction** for `/terms`.
3. **Business email** (e.g., `hello@` or `business@`) and confirmation that `support@onereply.app` is live and monitored.
4. **Who may read user content for support**, and whether to add an explicit support-access consent before launch (Limited Use requirement).
5. **Provider retention confirmation** for Groq, NVIDIA, Clerk, Cloudflare (or permission to mark TODO in the public policy until confirmed — not ideal, but honest).
6. **Payment status:** keep "billing not yet live" language for now, or wait for Dodo integration before publishing billing/refund terms?
7. **Legal review:** do you have counsel, or should every page carry a visible "Draft — needs legal review" banner until reviewed?
8. **Analytics decision:** privacy-friendly analytics or none? This affects the privacy policy and Phase 4.
9. **Contact form transport:** no email service exists. Options: `mailto:` only (no form), Cloudflare Email Routing/Email Workers, or a third-party form service. Each changes the processor list.
10. **Age policy:** confirm "not directed to children; 13+ only" and whether an age gate is required.

---

## 10. Initial Phase 1 page structure (now implemented as draft pages)

- `/privacy`: What we collect · How we use it · What we do not do (no sale/ads) · Processors · Retention · Delete/export · Security · Children · International transfers · Changes · Contact · Chrome Web Store Limited Use statement.
- `/terms`: Acceptance · The service · Acceptable use (no spam/mass replies/auto-posting; X rules; user responsibility) · Plans and limits · AI output disclaimer · Billing/cancellation/refunds (or "not live" until processor) · Termination · Liability · Governing law (TODO) · Changes · Contact.
- `/refund`: cancellation, refund eligibility, how to request, processor timing, chargebacks, contact.
- `/contact`: form + support email + business email + spam protection note + no guaranteed response time.
- `/help`: install, voice setup, shortcuts, troubleshooting, bug/feedback link.
- `/about`: short indie-builder story.
- `/changelog`: dated entries.
- `/security`: honest summary of auth, storage, logging, deletion, and current limitations.
- Footer/nav: add the new pages, keep "not affiliated with X Corp", no placeholder links.
- All legal pages: TOC, "Last updated", same max-width, draft/legal-review marker.

---

**Historical stop point:** The first audit paused before policy drafting. The draft pages have since been added with visible TODOs instead of guessed facts; see Phase 1 log and the consolidated TODO list.
