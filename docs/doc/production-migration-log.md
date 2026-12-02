# OneReply Production Transition & Execution Log

**Date:** November 20–21, 2026 (historical entry)
**Current status:** This document's original “production complete” claim is historical and was not reverified. Use the November 30 phase logs below for current status.
**Previously documented API URL (not reverified in this work):** `https://onereply-api.dhairyadarji7867.workers.dev`
**Local web application:** `http://localhost:3000` (Next.js 15.5)

> **Status correction — November 30, 2026:** The historical entries below describe prior implementation work and include production-readiness claims that were not re-verified in this audit. Treat the phase logs linked below as the current verified status. The production domain is still undecided; use localhost configuration until it is selected. Billing, monitoring, backups, deployment redirects, and provider account settings are not confirmed complete.

## Production Layer Phase Log Index (November 30, 2026)

| Phase | Current status | Log |
| --- | --- | --- |
| 0 — Data-flow audit | Repository audit complete; provider and infrastructure retention/access settings remain unknown | [phase-0-audit.md](../production-migration/phase-0-audit.md) |
| 1 — Product and policy pages | Draft pages implemented; TODOs and legal review remain | [phase-1-pages.md](../production-migration/phase-1-pages.md) |
| 2 — Error and edge states | Repository-backed pages and controls implemented; connected extension and deployed account flows need operational verification | [phase-2-error-states.md](../production-migration/phase-2-error-states.md) |
| 3 — SEO, AEO, and GEO | Local code/configuration implemented; final domain and Cloudflare bot settings remain | [phase-3-seo.md](../production-migration/phase-3-seo.md) |
| 4 — Technical hardening | Checklist reviewed and partial controls implemented; production readiness remains incomplete | [phase-4-hardening.md](../production-migration/phase-4-hardening.md) |
| 5 — Re-audit and copy verification | Shortcuts, platforms, Voice Studio flow, headers, and quota wording re-verified; copy corrected; external decisions remain | [phase-5-verification.md](../production-migration/phase-5-verification.md) |

Use these current logs for changes, verification evidence, and outstanding TODOs. No production deployment was performed as part of this work.
See the consolidated [TODO.md](../production-migration/TODO.md) for every currently known open item.

---

## 1. Executive Summary

> **Historical snapshot — November 20–21, 2026:** Sections 1–4 below preserve the original migration report and its claims. They are not current verification and must not be used as evidence of production readiness. The November 30 phase logs above supersede them where they differ.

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

---

## 6. Hero Visual Composition, Dynamic SVG Connectors & Wensity Typography Polish (November 30, 2026)

### Summary of Changes

1. **Desktop & Mobile Hero Spacing Hierarchy (`apps/web/src/components/HeroSection.tsx`):**
   - Calibrated vertical rhythm for desktop viewports (1280px–1920px) and scaled to ~60% on mobile:
     - Navbar to eyebrow pill: `56px–72px`
     - Eyebrow pill to headline: `24px–28px`
     - Headline to subhead: `24px–32px`
     - Subhead to CTA buttons: `36px–44px`
     - CTA buttons to trust row: `28px–36px`
     - Trust row to product demo: `72px–96px`
   - Preserved fold position on standard laptop viewports (`1440x900`), keeping the interactive reply studio scenario tabs clearly visible.

2. **Side-Gutter Floating Story Composition:**
   - Moved the "Rough Note → Central Hub → Polished Reply" visual narrative out from underneath the trust row into wide desktop gutters:
     - **Left gutter:** Rough sticky note card with tilted angle (`-2°`), tactile paper shadow, and authentic Caveat handwriting font: *"same here, idempotency in pg saved me twice last month"*.
     - **Center hub:** Elevated OneReply logo tile positioned lower than text content at `top-[586px]`, acting as the transformation engine.
     - **Right gutter:** Polished X reply card with boosted dark mode contrast (`bg-[#121622]`, `border-white/[0.2]`, `#f8fafc` text), verified author identity, and `"In your voice"` pill tag.
     - **Satellite elements:** Toned chips (`Direct`, `Witty`, `Warm`), quota indicator (`Free · 20 left`), keyboard shortcut keycap (`⌘↵`), and author avatar bubble attached around the cards.

3. **DOM-Measured SVG Connector Overlay & Rotated Geometry Math:**
   - Replaced fixed/hardcoded coordinates with a single reactive `<svg className="absolute inset-0 pointer-events-none">` overlay.
   - Bounding rects are measured dynamically from live DOM nodes (`measureConnectors`) with automatic resize, orientation, and font-load observers.
   - Implemented exact trigonometry (`getEdgeMidpoint`) taking into account CSS rotation matrices (`-2°` on note card, `+1°` on reply card) so connector paths attach cleanly to visual perimeter midpoints rather than unrotated AABB midpoints.
   - Built smooth cubic Bezier curves (`M start C cp1 cp2 end`) for the main note-to-hub and hub-to-reply paths, with distinct branch connectors for all satellites.
   - Added circular SVG node dots (`r=2.25`) at all 12 attach endpoints with theme-aware fills (`#94a3b8` light / `#64748b` dark).
   - Constrained Bezier arc path (`safeArcY`) below `trustBottom + 36px` to maintain strict clearance (`minClearancePx >= 43px`, exceeding the 24px requirement) from the headline, subhead, CTAs, and trust row.
   - Integrated a floating pulse traveling along the dashed connector path (`dasharray: 4 6`).

4. **Background Ambient Decoration Layer:**
   - Implemented an ambient, pointer-events-none decorative background layer with 10 subtle items on desktop (scaled down on mobile):
     - Near elements (sharper, soft shadows, ~40% opacity) and far elements (blurred, ~20–30% opacity).
     - Illustrative elements include mini reply snippets, engagement counters, verified badges, notification dots, thread connectors, and quote glyphs.
     - Guarded with `motion-reduce:hidden` and radial mask fading to prevent clutter around central text.

5. **Interactive Tactile Floating Controls:**
   - Converted static tone chips (`Direct`, `Witty`, `Warm`) into interactive buttons with tactile hover feedback and localized toggle state (`activeToneChip`), providing responsive feedback without interfering with the bottom demo.
   - Made the `Free · 20 left` pill and `⌘↵` keycap clickable with soft press transitions and distinct cursor feedback.

6. **Wensity Text Animations Integration:**
   - Integrated free Wensity component primitives:
     - **`TextShimmer`** (`apps/web/src/components/wensity/text-shimmer.tsx`): Applied to the eyebrow badge (`"THE WRITING COMPANION FOR X"`) with low-intensity silver/purple shimmer.
     - **`TextBlurReveal`** (`apps/web/src/components/wensity/text-blur-reveal.tsx`): Installed via Wensity package manager and integrated into the primary `<h1>` display headline, preserving display font tokens (`Cabinet Grotesk`), line heights, and the purple gradient accent on the second line.

7. **Verification & Guardrails Maintained:**
   - **Extension files untouched:** `extension/sidepanel.html` and `extension/sidepanel.css` maintained zero diff.
   - **Type check & build:** `npx tsc --noEmit && npm run build` passed with zero errors (8/8 routes).
   - **Automated headless CDP verification:**
     - Connector clearance checked across 1280px, 1440px, and 1920px viewports (`minClearancePx: 43px–44px`).
     - Display headline text visibility confirmed (`h1Visible: 1`).
     - Interactive tone chip toggles verified with `aria-pressed="true"` on click and zero page scroll displacement.
     - Reduced motion (`prefers-reduced-motion`) and tab visibility (`document.hidden`) animation guards fully active.

---

## 7. Landing Page Sections Polish: Comparison, Pricing, FAQ, CTA & Footer (November 30, 2026)

### Summary of Changes

1. **Comparison & Workflow Visualization (`apps/web/src/components/WhyOneReplySection.tsx`):**
   - Redesigned the "Why not ChatGPT?" section to be visual and scannable: centered header (`"Your replies should sound like you. Not like AI."`), slim shared input strip (`@devon_builds` post + `"Rough note"` chip), and a short SVG fork connector.
   - Built equal-height X-style comparison cards (`Generic AI` with `Bot` icon, dotted rose underlines, and secondary `empty praise · generic claim` legend vs. `OneReply` with `/demo/avatar-user.jpg`, prominent `"In your voice"` pill, purple highlight on `"saved me twice last month"`, and `"from your note"` indicator), plus the interactive `"Which one would you reply back to?"` prompt below.
   - Replaced the text-heavy workflow with a `5 steps → 2 steps` horizontal race visualization (`Generic AI`: `Copy post`, `Open ChatGPT`, `Explain context`, `Write prompt`, `Copy and edit` vs. `OneReply`: `Add your thought`, `Generate and insert` + `"Done. You hit send."`), triggered by a dedicated `raceRef` `IntersectionObserver` (`threshold: 0.55`) when scrolled to and respecting `prefers-reduced-motion`.
   - Removed the duplicate `"Add to Chrome"` button from this section and updated `"See it in the demo"` to use `<ArrowUp />` pointing toward `#demo`.

2. **Pricing Section (`apps/web/src/components/PricingSection.tsx`):**
   - Centered the section heading and restructured the three tiers (`Free`, `Creator`, `Legend`) into two-zone cards (`Name / Description / Price / CTA` above a hairline `border-b`, followed by icon-paired feature lists and `"Everything in Free"` on `Creator`).
   - Styled the featured `Creator` (`Most popular`) card with a subtle flat accent tint (`bg-[var(--accent)]/[0.04]` light / `dark:bg-[var(--accent)]/[0.08]`) and high-contrast `#6d4aff` pill and CTA button (`text-white`) for AA legibility in both light and dark modes.

3. **FAQ Section & Accordion Smoothness (`apps/web/src/components/FaqSection.tsx`, `apps/web/src/components/wensity/accordion.tsx`):**
   - Rebuilt the FAQ into a two-column layout: sticky left column with heading + `"Still have a question?"` support card (`support@onereply.app`) and numbered separated card rows on the right.
   - Switched `Accordion` to `variant="faq"` (`hover:bg-transparent` on trigger, card-level border/surface hover and open states) to eliminate the two-tone trigger hover band.
   - Fixed the open/close height jump by moving `px-4 sm:px-5 pb-4` into an inner wrapper inside `<AccordionContent className="[&>div]:p-0">` and tightening `panelMotionClass` to `duration-200` (`duration-150` exit).

4. **Final CTA Banner (`apps/web/src/components/CtaBanner.tsx`):**
   - Compacted card proportions (`min-h-[330px] sm:min-h-[350px]`) with a top-edge gradient hairline, subtle 9-second `conic-gradient` border shimmer (`motion-reduce:hidden`), and a low-opacity miniature hero note → reply composition on desktop (stacked below buttons on mobile).
   - Updated copy to `"Write replies that sound like you."`, `"Free to start. 20 replies a day. You always hit send."`, larger `"Add to Chrome"` CTA, quiet `"Already installed? Open dashboard"` link, and `"No auto-posting · Works on x.com"` microcopy.

5. **Bespoke Footer (`apps/web/src/components/Footer.tsx`):**
   - Built a custom two-part footer (`max-w-[1160px]`) with brand info (`OneReplyMark`, tagline, `support@onereply.app`, X link), 3 link columns (`Product`, `Compare`, `Legal`) pointing only to existing routes/anchors, and maker/legal notes (`"Built by an indie maker in India - 2026"`, `"OneReply is not affiliated with X Corp."`).
   - Added a decorative (`aria-hidden="true"`), bottom-cropped `onereply.` wordmark at `5%` foreground opacity (`color-mix`) with a `55%` accent period and cursor-brightening radial spotlight on non-touch desktop (`prefers-reduced-motion` respected).

6. **Verification:**
   - `npx tsc --noEmit` in `apps/web` passed with `0` errors after all edits.
   - Headless Chrome CDP checks verified dark/light themes and zero horizontal overflow (`scrollWidth <= innerWidth`) across `1280×800`, `1440×900`, `1920×1080`, and `390×844` mobile viewports.

---

## 8. Production-Layer Routes, SEO, Hardening & Phase 0–4 Audit (November 30, 2026)

### Summary of Changes

1. **New Info, Legal, Support & Comparison Routes (`apps/web/src/app/`):**
   - Added `/about`, `/blog` (MDX posts under `apps/web/content/`), `/changelog`, `/contact`, `/help`, `/refund`, `/security`, and `/vs/` comparison pages.
   - Added shared layouts/components: `InfoPage.tsx`, `LegalLayout.tsx`, `StatusPage.tsx`, `src/lib/faq-data.ts`, and `src/lib/site-metadata.ts`.
   - Updated `privacy/page.tsx` and `terms/page.tsx`.

2. **Error & Status Pages (`apps/web/src/app/`):**
   - Added `/401`, `/403`, `/expired-link`, `/maintenance`, and `global-error.tsx`; updated `error.tsx` and `not-found.tsx`.

3. **SEO & Metadata (`apps/web/src/app/`):**
   - Added `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`, `/llms.txt`, and `public/favicon.svg`.

4. **Backend, Web & Extension Hardening (`apps/api`, `apps/web`, `extension`):**
   - **Fail-Closed Auth & Logging (`apps/api/src/middleware/auth.ts`, `apps/api/wrangler.json`):** Removed weak fallback HMAC secret and fake publishable-key fallback; reduced API error logging to sanitized status/name info and disabled Cloudflare invocation logs.
   - **Validation & CORS (`apps/api/src/routes/`, `apps/api/src/index.ts`):** Added payload size caps across routes and restricted wildcard Chrome-extension / local web origins to non-production.
   - **Web Headers (`apps/web/next.config.mjs`):** Added `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and disabled `X-Powered-By`.
   - **Extension Build (`extension/build.mjs`):** Injected configured web origin into the storage-clear message check instead of hardcoding a production domain.

5. **Migration Documentation & Open TODOs (`docs/production-migration/`, `docs/working/`):**
   - Added `docs/production-migration/phase-0-audit.md` through `phase-4-hardening.md`, `docs/production-migration/TODO.md`, and `docs/working/data-flow-inventory.md`.
   - Open pre-launch items tracked in `docs/production-migration/TODO.md`: production domain/origins, legal review of drafts, billing processor setup, per-IP rate limiting, CSP/HSTS, monitoring/backups, provider retention verification, and 3 install-time dependency vulnerabilities.

6. **Verification:**
   - `npx tsc --noEmit` in `apps/web` exited `0`.
   - `npm run typecheck` in `apps/api` exited `0`.
