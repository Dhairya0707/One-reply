# Phase 0 — Data-flow audit

**Status:** Complete; current detailed inventory is maintained at `docs/working/data-flow-inventory.md` and was reconciled after Phases 1–4 on 2026-11-30.
**Scope:** Extension manifest/content script/side panel, API routes and providers, D1 schema, web app integrations, and available environment templates.

## Verified data flow

- On X/Twitter, the extension reads the open post and thread context, author/profile metadata, card/link details, media alt text and image URL. Voice Studio can scan the signed-in user's profile posts/replies after the user starts a scan.
- Users can provide a rough take, draft text, prior drafts, voice guidance, and writing samples. Generation/refinement and voice analysis send prompt content to the Worker; the Worker calls Groq and may fall back to NVIDIA.
- Clerk handles authentication. Cloudflare Workers runs the API; D1 stores user ID/email/plan, preferences, saved voice profile/guidance, and daily usage counters. The extension stores account/session and Voice Studio data in `chrome.storage.local`.
- The code contains no payment processor, analytics SDK, advertising SDK, or internal user-content review UI. Provider/admin access and service-side retention settings are not knowable from the repository.
- The website also loads fonts from Fontshare. The policy draft names this external service and treats provider-side request metadata retention as unverified.
- Generated prompts and reply drafts are not written by the API routes to D1. Worker invocation logs have been disabled in the repository configuration; API errors are sanitized to avoid logging prompt or draft content. Cloudflare/provider operational retention still needs verification.
- Account export/deletion endpoints are implemented. Export covers account data held by the API/D1, but not browser-local extension data. Account deletion removes Clerk/D1 records and sends a best-effort message to clear extension-local data when the dashboard is open; provider and infrastructure logs remain subject to their retention settings.

The first-pass findings retained below that inventory's current-state addendum are historical; the addendum takes precedence where implementation has changed.

## Open operational facts

- Verify Cloudflare, Clerk, Groq, and NVIDIA log retention, operator access, and model-training settings.
- Confirm the production site URL, support/business email, legal identity, governing law, minimum age, and provider deletion behavior.
- Confirm Cloudflare bot/AI crawler controls separately from the repository's `robots.txt` behavior.

## Evidence

- `extension/manifest.json`, `extension/content.js`, `extension/sidepanel.js`, `extension/service-worker.js`
- `apps/api/src/routes/`, `apps/api/src/providers/`, `apps/api/src/database/schema.sql`, `apps/api/wrangler.json`
- `apps/web/src/app/`, `apps/web/.env.example`
- `docs/working/data-flow-inventory.md` (detailed working audit supplied in the workspace)
