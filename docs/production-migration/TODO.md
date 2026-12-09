# Production layer — open TODOs

create a small supportiing tools for it ?

Implementation status and current local checks: [production readiness](../production-readiness/README.md). `DODO_BILLING_ENABLED=true` remains in production and test Worker configuration per the owner's instruction. Production checkout additionally requires `DODO_CHECKOUT_APPROVED=true` and complete Dodo configuration; the production source config keeps that approval flag false, while the test config enables it. These are source settings only and have not been deployed or validated against live billing. Auto-start drafting is an implemented product feature; central allowance controls remain deferred.

This is the consolidated list of items that remain unresolved after Phases 0–5. Do not replace a TODO with an assumption; verify the fact or get the owner's decision first.

**Audit refreshed (2026-12-04):** The app still defaults to localhost and no production launch is verified. Billing code and an isolated Dodo test deployment exist; the production enable flag is true in local config per owner instruction, but production provider configuration, deployment, end-to-end checkout acceptance, and launch approval are incomplete. This supersedes older statements that billing is “not connected.” Provider-dashboard settings and legal review have not been verified.

## Deferred product follow-ups

- **Central allowance controls.** Add one admin-managed source of truth for daily allowances across generation, refinement, and voice analysis. Current plan defaults are split across environment values and route logic; the admin plans page versions plan quotas but does not provide one master allowance control.

## Blocked on owner decisions

These cannot be completed from the repository without a business or legal decision.

- **Production domain.** Owner confirmed `https://onereply.pages.dev` on December 9, 2026. Set `NEXT_PUBLIC_SITE_URL` to that value in the production web build and verify it in the deployed canonical URLs and sitemap. Configure `WEB_APP_URL` in the extension and the API `WEB_APP_ORIGIN` / `EXTENSION_ORIGIN` after their production deployment details are confirmed; keep local development on localhost.
- **Legal/business identity.** Confirm the legal entity name, business address, governing law/venue, minimum age, responsible legal contact, support mailbox, and business mailbox. Then update `/privacy`, `/terms`, `/refund`, `/contact`, and the `NEXT_PUBLIC_SUPPORT_EMAIL` / `NEXT_PUBLIC_BUSINESS_EMAIL` values.
- **Chrome Web Store listing.** Provide the verified listing URL and the data-use/single-purpose disclosures. `/help` now shows an honest pending-publication state until a verified store URL is configured.
- **Voice Studio disclosure.** Confirm that the wording on `/help` and `/privacy` matches the approved Chrome Web Store disclosure, especially that scanned samples are sent to Groq/NVIDIA for profile synthesis.
- **About page.** The public page now describes verified product behavior without an unapproved founder story. Add a personal story only if the owner wants one.
- **Legal review.** Have privacy, terms, and refund drafts reviewed by counsel before publication.
- **Blog.** Provide approved article topics, copy, author, and dates before publishing. The unapproved placeholder MDX was deleted; the empty blog page stays out of the sitemap until real content is ready.
- **Billing launch approval.** Dodo is implemented for isolated test use. Confirm the processor, final price/renewal terms, cancellation and refund policy, tax handling, and effective date before advertising or enabling production checkout. See `design-plans/dodo-payments-integration.md` for the current test deployment state and acceptance gates.
- **Plan naming and entitlements.** Public copy uses **Creator** while the API retains internal plan value `pro`, as approved in the release plan. Pricing now presents only Free and Creator; the unimplemented Legend tier and priority-support promise were removed from the active price cards.
- **Paid-plan CTA.** The pricing CTA links to `/dashboard?tab=billing`; public wording calls the paid tier Creator while the API uses internal `pro`. Production checkout is guarded by the explicit `DODO_CHECKOUT_APPROVED` release flag, which remains false in source config, as well as the billing flag and complete Dodo settings. Verify the CTA and dashboard pending/unavailable states with sandbox and production-like provider configuration.
- **Support-access consent.** Decide whether a support human-read consent/control is needed for the Chrome Web Store Limited Use disclosure.

## Blocked on provider dashboards or operations

- **Provider operations.** Read-only account checks are recorded in [provider settings audit](../production-readiness/provider-settings-audit.md). Cloudflare and Clerk evidence narrows the open work; Groq, NVIDIA, Dodo, Fontshare, optional Umami/Langfuse retention, model-training, access, region, and contract settings remain unverified. Public provider docs do not close account-specific controls.
- **D1 operations.** D1 databases exist, but jurisdiction restrictions and backup/Time Travel retention are not verified. Choose backup retention/region and run a restore exercise. Foreign-key enforcement is documented by Cloudflare as enabled for every D1 transaction; deletion also removes child rows explicitly.
- **Log deletion.** Confirm whether provider or infrastructure logs can contain request content and how a deletion request reaches those systems.
- **Production origins and keys.** Set the final web/API origins, extension ID/origin, Clerk production keys and allowed origins, and every required production secret. Auth fails closed when the Clerk secret is absent or a dummy value.
- **HTTPS and `www`.** Configure the redirect after the domain is chosen; enable HSTS only after HTTPS is stable.
- **Rate limiting.** Worker configs now define a Cloudflare per-IP limiter (120 requests per minute per edge location), and production fails closed if the binding is missing. Deploy and verify it; Cloudflare's limiter is approximate, not a strict global quota.
- **Contact mailboxes.** The contact UI uses email links and does not claim to submit a form. Set and verify monitored support and business mailbox addresses before launch; no email API is planned.
- **CSP.** Add a Content Security Policy after enumerating the Clerk, Fontshare, image, and script origins; verify it on the deployed host. Current headers cover `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- **Cloudflare bot/AI-crawler settings.** Verify the selected zone's settings in the dashboard. `robots.txt` only declares crawler preferences.
- **Monitoring and backups.** Choose and configure error monitoring, uptime monitoring, and a documented database backup/restore procedure.
- **Analytics.** Optional Umami integration exists. Verify deployment configuration, collection scope, provider settings, and matching privacy disclosures; presence of code does not prove it is enabled.

## Repository follow-ups

- **CSP/HSTS implementation** after the domain/origins are known.
- **Dependency audit.** Next and `next-mdx-remote` were upgraded and local API/web builds and type checks pass. The latest `npm audit` attempt could not reach npm because DNS resolution failed (`ENOTFOUND`); rerun when network access is available and review any remaining findings.
- **Deploy-specific verification.** Exercise authenticated export/deletion, extension pairing, quota enforcement, contact mailto behavior, canonical/sitemap/OG URLs, and all redirects against production-like services.
- **Webhook backlog.** A durable D1 inbox drainer and lease/retry mechanism are now implemented locally. Apply the additive migration, inspect existing failed Dodo event IDs, and verify the three screenshot events reach `processed` in the Dodo test deployment; no deployment or external event replay was performed here.
- **Verify the final domain** in canonical URLs, sitemap, robots host, OG images, and extension API/web endpoints.
- **Re-check the Chrome Web Store data-use answers** against the final privacy notice and the current extension permissions.

## Completed in the repository (Phase 5, 2026-11-30; UI follow-through 2026-12-04)

- Re-audited the extension, API, D1 schema, web app, env/config, and third-party integrations.
- Verified shortcut behavior against the current extension: `⌘/Ctrl+Enter` inserts, `⌘/Ctrl+Z` undoes, `Shift+⌘/Ctrl+Z` (or `Ctrl+Y`) redoes, and `Enter`/`Shift+Enter` apply or extend the angle. Corrected `/help` and the homepage FAQ.
- Verified supported domains against the manifest: `x.com` and `twitter.com`; documented desktop Chrome only.
- Verified Voice Studio sample selection, per-sample removal, Clear, synthesis, 40-post/50-reply caps, 400-character custom instructions, local storage, and cloud sync. Rewrote `/help` and removed the unverified instruction TODO.
- Corrected `/privacy` to state that Voice Studio samples are sent to Groq/NVIDIA during profile synthesis.
- Corrected `/security` to list the headers that are actually configured and the controls that are not.
- Corrected dashboard quota wording from "replies" to "generations".
- Removed unverified claims from the unused `MicroFAQ` component (sub-350ms inference, "unlimited", "without training third-party public models", 0.2-second pairing).
- Triaged the dependency report; documented rationale and upgrade path.
- Kept unapproved blog content out of search by deleting the placeholder article, excluding the empty blog page from the sitemap, and retaining draft filtering for future articles.
- Captured before/after screenshots in `docs/working/screenshots/phase-5/`.
- Pricing now shows only Free and Creator; unimplemented Legend positioning and priority-support copy are removed from the plan cards.
- Contact has email links only when verified addresses are configured; the misleading contact form was removed. Without addresses, the page explains they will be published before launch.
- The unapproved blog placeholder is removed; the empty page is absent from the sitemap. Unreviewed policy drafts are noindex and remain clearly marked as drafts.
- About/footer copy no longer asserts unconfirmed founder or business-location facts. The help page only exposes a Chrome Web Store link when it is a valid supported listing URL.
- Updated dashboard tab state and text-selection theme contrast; focused browser/accessibility acceptance remains open.
- Implemented the owner-requested auto-start preference across side-panel settings, dashboard controls, synced API preferences, and additive D1 migration `0006_auto_start_preference.sql`. It defaults off and drafts only for newly opened posts when enabled.
