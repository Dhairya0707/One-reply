# OneReply landing page update

## Direction

The landing page positions OneReply as an AI writing partner for X. The design takes cues from the supplied Pinterest references: open sky, a light blue palette, editorial type and clear spacing. It uses original artwork and copy, with OneReply’s own identity.

## What changed

- Replaced the homepage presentation with a clearer product introduction and a new visual direction.
- Added original sky and landscape artwork, a paper-plane motif, and a pen-drawn landscape illustration in the footer.
- Added explicit product explanation: the Chrome extension reads a post and surrounding thread, drafts a reply in the user’s voice, and lets the user edit and insert it into X’s reply composer. The user chooses whether to post.
- Added an interactive side-panel preview locked open (no accidental close button; clicking the OneReply post icon focuses the draft box) with a Chrome URL bar, live character counter, editable drafts, Draft / Shorter / Add humor variations, copy, and a simulated “Insert into reply” action.
- Added an inline composer-tools preview with the extension’s eight edit and tone actions, live character counter, Apply, Dismiss, and Undo.
- Added a Voice Studio style comparison with Direct, Casual and Curious examples.
- Added sticky header navigation with icons under the Product dropdown and mobile menu, removed all purple/pink accents, and disabled the Aurora shader on `/` to eliminate top overscroll color bleed.
- Added a 3-card Pricing section (**Free** at $0/mo, **Creator** emphasized in the center at $4.99/mo with `Most popular` badge and `25× Free` callout, and **Legend** as Coming soon) with CTAs placed directly below the price and one clear headline reply limit per card (secondary revision/voice limits summarized in the footnote and Dashboard).
- Added the editorial **Why not just use ChatGPT?** comparison section (`apps/web/src/components/WhyOneReply.tsx`) right before Pricing, flattened button 3D bevels/radii across Daylight, and added OneReply’s slower Polarity shimmer + streaming animation across all interactive previews.
- Expanded the FAQ with setup and demo questions and updated the Creator subscription wording.
- Reworked the footer into Product, Resources and Legal groups, with an X attribution.
- Updated page metadata and structured pricing offers.

## Changed files

- `apps/web/src/app/page.tsx`
- `apps/web/src/app/layout.tsx`
- `apps/web/src/app/daylight.css`
- `apps/web/src/components/AuroraShaderBackground.tsx`
- `apps/web/src/components/Daylight.tsx`
- `apps/web/src/components/WritingExample.tsx`
- `apps/web/src/components/XMark.tsx`
- `apps/web/src/lib/faq-data.ts`
- `apps/web/public/reply-sky.webp`
- `apps/web/public/ink-hills.svg`

## Verification

The production build and TypeScript check passed. The preview was reviewed at desktop, tablet and phone widths. Interactive checks covered draft edits and retention when changing tabs, simulated insertion, inline preview, Apply, Dismiss and Undo. The examples use local sample content and do not call the generation API.

## Pending API & Extension tasks (before launch)

1. **Gate image & screenshot context to Creator (`pro`) in the API & extension:**
   - The landing page now positions **Image & screenshot context (video soon)** as a Creator (`pro`) feature, while Free covers text posts & thread context (plus Voice Studio & inline tools within the 20/day limit).
   - Currently `apps/api/src/routes/generate.ts` accepts and forwards `imageUrl` / `imageUrls` for all plans.
   - **TODO (API):** Add an entitlement flag (e.g., `allow_media_context` on `plan_policies` / `ResolvedEntitlements.features.mediaContext` in `apps/api/src/services/entitlements.ts`) and strip or gate `imageUrl` / `imageUrls` (and future video analysis) for `free` users in `apps/api/src/routes/generate.ts`.
   - **TODO (Extension):** Surface a clear inline upgrade prompt when a Free user opens an image post so they know Creator unlocks image/screenshot reading.
2. **Go-live checklist for Production Dodo Payments & Auth (scheduled next):**
   - Test-mode Dodo checkout (`$4.99/mo`, `pdt_0NtG6J8XqrVSmcskldFGv`), signed Standard Webhooks (`subscription.active` + `subscription.expired`), queue projection, admin complimentary grants, abandoned checkout expiry (`2m`/`30m`), and dashboard reconciliation are all verified and fixed.
   - **TODO (Production Wrangler — `apps/api/wrangler.json`):**
     1. Create production Cloudflare Queue (`onereply-billing-events` + `onereply-billing-events-dlq`) and add the `queues` producer/consumer binding to `apps/api/wrangler.json` (otherwise prod webhooks wait up to 5 minutes for the cron drainer instead of projecting in ~5s).
     2. Add live Dodo vars to `apps/api/wrangler.json`: `DODO_PAYMENTS_ENVIRONMENT: "live_mode"`, live `DODO_BUSINESS_ID`, live `DODO_BRAND_ID`, live `DODO_CREATOR_PRODUCT_ID`, and flip `DODO_BILLING_ENABLED` + `DODO_CHECKOUT_APPROVED` to `"true"`.
     3. Set production Worker secrets via `wrangler secret put`: `DODO_PAYMENTS_API_KEY` (live) and `DODO_PAYMENTS_WEBHOOK_KEY` (live).
     4. Register `https://api.onereply.cc.cd/api/webhooks/dodo` in Dodo Live Dashboard for `subscription.*` events and run one live end-to-end checkout + portal + cancel check.
   - **TODO (Clerk & Deploy):** Align Clerk production settings (currently pointing signed-out visitors toward waitlist), deploy updated `apps/api` (100-reply Voice Studio, Auto-mode orchestration, billing edge-case fixes) to production, and build the Chrome Web Store package with `cd extension && npm run build -- --store`.
3. **Future pricing note:**
   - Launching Creator at $4.99/mo; revisit increasing to ~$6.99–$7.99/mo (grandfathering early users) once paid traction is validated, and set a concrete price anchor for Legend when launched.

## Preview

Local preview: http://127.0.0.1:3000/
