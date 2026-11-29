# OneReply Production Transition & Execution Log

**Date:** November 20–21, 2026  
**Status:** Phase 0 to Production Transition Complete (0 → 10 Achieved)  
**Primary Live Deployment:** `https://onereply-api.dhairyadarji7867.workers.dev`  
**Web Application:** `http://localhost:3000` (Next.js 15.5)  

---

## 1. Executive Summary

OneReply has successfully transitioned from an unbacked Chrome Manifest V3 prototype into a secure, production-grade cloud architecture. All client-side AI keys have been migrated to backend secrets. The system now runs on a centralized Cloudflare Worker with Cloudflare D1 relational persistence, Clerk authentication, sub-200ms Groq LPU inference, NVIDIA Nemotron NIM fallback, and an interactive Pip the Finch mascot across web and extension.

---

## 2. Completed Architecture & Milestones

### A. Centralized Cloudflare Workers API (`apps/api`)
- **Runtime:** Cloudflare Workers + Hono + TypeScript.
- **Production URL:** `https://onereply-api.dhairyadarji7867.workers.dev`
- **Primary AI Provider (Groq LPU Pool):**
  - Model: `qwen/qwen3.8-27b`
  - Multi-key rotation pool supporting up to 5 concurrent Groq keys.
  - Round-robin key selection, automatic 60s cooldown on HTTP 429 rate limits, and health status tracking.
- **Fallback AI Provider (NVIDIA NIM):**
  - Model: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`
  - Automated failover engaged when Groq keys are exhausted or rate-limited. Verified live with a controlled failure test.
- **Generation Engine Preservation:**
  - Preserved single-pass structured prompt (`assembleReplyPrompt`).
  - Preserved deterministic Anti-AI regex linter (`lintReply`): removes em dashes, hollow praise, AI throat-clearing, and banned buzzwords.
  - Preserved multi-draft Jaccard set distance and opener duplication penalties (`calculateNovelty`).
- **Guest Access Control Flag (`ALLOW_GUEST_ACCESS`):**
  - Centralized variable in `wrangler.json` and `.dev.vars`.
  - Configured to `"false"` by default to strictly enforce Clerk login. Toggleable to `"true"` if guest access is desired in the future.
- **Refinement Abuse Protection:**
  - Enforced fair-use limit: 5x the daily generation allowance (100 refinements/day for Free, 2,500 for Pro).
- **GDPR Account Deletion (`DELETE /api/me`):**
  - Purges user record and cascades to delete all preferences, voice profiles, and usage history.

### B. Remote Cloudflare D1 Relational Database
- **Database Name:** `onereply-prod`
- **Database ID:** `7eff7c74-1721-4bb8-9351-c8207f1017fb` (Region: APAC)
- **Schema & Tables:**
  1. `users`: Clerk User ID, email, subscription tier (`free` / `pro`), timestamps.
  2. `user_preferences`: Stored dials (tone, style, length, emoji, tactic, pitch, algo_mode, human_tone, context_aware).
  3. `voice_profiles`: Synthesized stylometric markdown profile and custom instructions.
  4. `daily_usage`: Atomic daily accounting (`generation_count`, `refine_count`) indexed by `(user_id, date_utc)`.
- **Quota Accounting:** Configurable entitlement limits (Free: 20/day, Pro: 500/day) resetting at 00:00 UTC.

### C. Clerk Authentication Integration
- **Backend Cryptographic Verification:** `@clerk/backend` `verifyToken` validates token RS256 signature, expiry (`exp`), and active window (`nbf`) against `CLERK_SECRET_KEY`.
- **Web App Components:** Full Next.js integration with `<SignInButton>`, `<UserButton>`, `useUser()`, and `useAuth()`.
- **Extension Web Sync Bridge:**
  - Web dashboard broadcasts `ONEREPLY_AUTH_SYNC` via `window.postMessage`.
  - Extension content script (`content.js`) captures event on `localhost:3000` / `onereply.app` and forwards to service worker.
  - Extension background worker writes token directly to `chrome.storage.local`.
  - Side panel detects storage change via `chrome.storage.onChanged` and updates quota/account UI instantly.

### D. Web Application & Dashboard (`apps/web`)
- **Framework:** Next.js 15.5 App Router + Tailwind CSS.
- **Design System:** Parth Sharma / Wensity craft engine (concentric double borders, specular edge lighting, analog noise textures).
- **Pip the Finch Mascot (`MascotPip.tsx`):** Interactive 3x3 eye tracking towards mouse cursor, status chatter, and sprite reaction states.
- **Landing Page (`/`):** Hero, interactive before/after reply comparison, and Clerk modal sign-in.
- **Dashboard (`/dashboard`):** Real-time generation quota meter, writing dials manager, voice profile studio, and extension sync status.

### E. Secured Chrome Extension (`extension/`)
- **Zero Exposed Secrets:** Audited `dist/service-worker.js`; all direct AI calls and provider keys stripped.
- **Target URL:** Points to `https://onereply-api.dhairyadarji7867.workers.dev`.
- **Header Controls:**
  - Interactive Account Pill (`[Dot] Guest` or `[Dot] Username` + Quota badge).
  - Dedicated `Sign In` button in header when unauthenticated.
- **Sliding Account Drawer (`#accountDrawer`):**
  - Displays user identity, active plan tier, live quota bar, dashboard link, session sync button, and sign out button.
  - Fallback manual token paste box tucked behind an advanced accordion.

---

## 3. Automated Verification & Testing Results

| Test Suite / Target | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| **Extension Engine** | `cd extension && npm test` | **PASSED (22/22)** | Question post detection, linter, novelty scoring, prompt assembly (34ms) |
| **Backend Integration** | `cd apps/api && npm test` | **PASSED (6/6)** | Health, Clerk auth, preferences, usage accounting, validation (8ms) |
| **Backend Types** | `cd apps/api && npm run typecheck` | **PASSED** | 0 TypeScript errors |
| **Web Production Build** | `cd apps/web && npm run build` | **PASSED** | 5/5 static pages generated with real Clerk publishable key |
| **Live Production Health** | `GET /health` | **PASSED** | `status: ok`, `providers: { groq: true, nvidia: true }`, `d1_bound: true` |
| **Live AI Generation** | `POST /api/generate` | **PASSED** | Sub-200ms Groq LPU response; D1 usage incremented 0 → 1 |
| **Live NVIDIA Failover** | Controlled Groq Key Error | **PASSED** | Groq failure caught; routed to NVIDIA NIM; returned `provider: nvidia` |
| **Live My Voice Synthesis**| `POST /api/voice/analyze` | **PASSED** | Generated stylometric markdown profile from sample posts |
| **Live Refinement** | `POST /api/refine` | **PASSED** | Successfully applied "punchier" rewrite to draft; tracked `refine_count` |
| **Account Deletion** | `DELETE /api/me` | **PASSED** | Cascade-deleted user and reset daily usage |

---

## 4. Key Files Created & Modified

- `apps/api/src/index.ts`: Central Hono API with CORS and routes.
- `apps/api/src/middleware/auth.ts`: Clerk cryptographic JWT verification & `ALLOW_GUEST_ACCESS` flag.
- `apps/api/src/providers/groq.ts`: Multi-key Groq LPU pool with failover tracking.
- `apps/api/src/providers/nvidia.ts`: NVIDIA Nemotron NIM fallback provider.
- `apps/api/src/services/ai.ts`: Unified generation service with linter & novelty scorer.
- `apps/api/src/database/schema.sql`: D1 relational database schema.
- `apps/api/wrangler.json`: Production Cloudflare Worker & D1 bindings.
- `apps/web/src/app/page.tsx`: Marketing landing page with interactive demo & Pip mascot.
- `apps/web/src/app/dashboard/page.tsx`: Live user dashboard with Clerk auth & auto-sync bridge.
- `apps/web/src/components/MascotPip.tsx`: Interactive cursor-tracking mascot component.
- `extension/core/engine.js`: Pure functional engine exports.
- `extension/service-worker.js`: Rerouted to Cloudflare Worker backend.
- `extension/content.js`: Injected auth sync bridge for `localhost:3000` / `onereply.app`.
- `extension/sidepanel.html` & `.js`: Header account pill, sliding account drawer, and live quota polling.
- `extension/tests/baseline-engine.test.mjs`: Unit & regression test harness.

---

## 5. Landing Page Hero, Sticky Nav & Interactive Demo Polish (November 28, 2026)

### Summary of Changes
- **Sticky Navbar & Scroll Offsets (`apps/web/src/components/Navbar.tsx`, section components):**
  - Made the scrolled navbar backdrop solid (`!bg-[var(--surface)]`) with a top-edge gradient mask on `<header>` so scrolled hero badges/tabs never bleed through behind or above the floating navbar.
  - Added `scroll-mt-24` across `#demo`, `#why-onereply`, `#how-it-works`, `#features`, `#pricing`, and `#faq` so anchored navigation never hides section headings or the scenario/toggle bar.
- **Hero Breathing Room (`apps/web/src/components/HeroSection.tsx`):**
  - Adjusted top spacing (`pt-[124px] sm:pt-[168px] lg:pt-[172px]`) for a ~96px desktop / ~52px mobile gap below the floating navbar while keeping the interactive product demo visible above the fold.
- **Segmented Control Contrast Fix (`apps/web/src/app/globals.css`):**
  - Fixed `.seg-btn` text color from `var(--muted)` (surface background token) to `var(--muted-foreground)` so unselected `Style`, `Length`, and `Tone` options inside the `Adjust` sheet are legible in both light and dark modes.
- **Authentic X Post-Detail Mockup & Sidepanel Parity (`apps/web/src/components/ReplyStudioDemo.tsx`, `apps/web/public/demo/`):**
  - Rebuilt the left X pane as an authentic X post-detail view (`← Post` header, `40x40` circular avatar, verified badge, `@handle`, `17px` system-font body, timestamp · views, action bar, and `"Post your reply"` composer with `Replying to @handle`, blue media/GIF/emoji/location toolbar icons, and bottom-right `Reply` pill).
  - Replaced `"YO"` and `"D"` initials with cohesive generated portrait avatars (`avatar-user.jpg`, `avatar-maya.jpg`, `avatar-devon.jpg`, `avatar-elena.jpg`) served via `next/image` with explicit dimensions, sharing the same user avatar across the X composer and sidepanel header and matching author avatars across the X post and sidepanel context card.
  - Added original scenario media cards (`media-engineering-chart.png` for **Engineering take** and `media-product-craft.png` for **Product craft**; **Founder launch** kept text-only with an author thread follow-up) and added the real extension's `Image` `.sp-tag` indicator in the sidepanel context strip.
  - Added animated typing insertion when clicking **Insert into reply** (enabling the X `Reply` button) and kept `"See the difference"` as a muted neutral `"Generic AI · hollow filler"` card in the left column without altering the right-hand sidepanel.
  - Locked both desktop columns to `lg:h-[684px]` so the Chrome sidepanel never scrolls or leaves a blank gap below it, while the middle X feed pane scrolls smoothly (`xScrollRef`) when `"See the difference"` expands.
- **Verification:** `npx tsc --noEmit && npm run build` in `apps/web` exited `0` (8/8 static routes), and headless Chrome checks verified desktop (`1440x1080` light/dark) and mobile (`390x1200`, `scrollWidth === 390`).
