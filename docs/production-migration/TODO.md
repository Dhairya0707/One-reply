# Production layer — open TODOs

keep option in setting that sidebar open autostart generating things

a master value for daily allownce limits and all

This is the consolidated list of items that remain unresolved after Phases 0–5. Do not replace a TODO with an assumption; verify the fact or get the owner's decision first.

**Current state (2026-11-30):** repository-backed implementation and copy checks are complete. The app still targets localhost. No deployment, billing, provider-dashboard setting, or legal review has been completed.

## Blocked on owner decisions

These cannot be completed from the repository without a business or legal decision.

- **Production domain.** Choose it, then set `NEXT_PUBLIC_SITE_URL` in `apps/web`, `API_BASE_URL` and `WEB_APP_URL` in `extension/.env`, and the API `WEB_APP_ORIGIN` / `EXTENSION_ORIGIN`. Keep localhost until then.
- **Legal/business identity.** Confirm the legal entity name, business address, governing law/venue, minimum age, responsible legal contact, support mailbox, and business mailbox. Then update `/privacy`, `/terms`, `/refund`, `/contact`, and the `NEXT_PUBLIC_SUPPORT_EMAIL` / `NEXT_PUBLIC_BUSINESS_EMAIL` values.
- **Chrome Web Store listing.** Provide the verified listing URL and the data-use/single-purpose disclosures. `/help` currently marks the install link as TODO.
- **Voice Studio disclosure.** Confirm that the wording on `/help` and `/privacy` matches the approved Chrome Web Store disclosure, especially that scanned samples are sent to Groq/NVIDIA for profile synthesis.
- **About page.** Provide the maker's approved short story and business identity.
- **Legal review.** Have privacy, terms, and refund drafts reviewed by counsel before publication.
- **Blog.** Approve article topics and provide author/date details. The only MDX file is an unapproved stub; it is now marked `draft: true`, excluded from the sitemap, and `noindex`ed until approved.
- **Billing.** Confirm the processor, prices, renewal terms, cancellation flow, refund policy, tax handling, and effective date before advertising a paid plan. Billing is not connected.
- **Plan naming and entitlements.** The marketing pricing section now calls the paid tier **Creator**, the API plan value is `pro`, and `/terms` says "pro". Confirm one public name and align all three. Confirm whether "Priority support" and "Legend" are approved public promises.
- **Paid-plan CTA.** While billing is unavailable, decide whether "Start Creator → /sign-up?plan=creator" should be hidden, disabled, or changed so it cannot imply a purchase or a plan upgrade that the API does not grant.
- **Support-access consent.** Decide whether a support human-read consent/control is needed for the Chrome Web Store Limited Use disclosure.

## Blocked on provider dashboards or operations

- **Provider operations.** Verify Cloudflare, Clerk, Groq, NVIDIA, and Fontshare retention periods, service logs, human/operator access, training use, deletion behavior, subprocessors, data regions, international-transfer terms, and data processing agreements.
- **D1 operations.** Confirm backup retention/region. Foreign-key enforcement is documented by Cloudflare as enabled for every D1 transaction (equivalent to `PRAGMA foreign_keys = on`); account deletion also deletes child rows explicitly, so it does not rely on cascade behavior.
- **Log deletion.** Confirm whether provider or infrastructure logs can contain request content and how a deletion request reaches those systems.
- **Production origins and keys.** Set the final web/API origins, extension ID/origin, Clerk production keys and allowed origins, and every required production secret. Auth fails closed when the Clerk secret is absent or a dummy value.
- **HTTPS and `www`.** Configure the redirect after the domain is chosen; enable HSTS only after HTTPS is stable.
- **Rate limiting.** Configure per-request/IP rate limiting (Cloudflare WAF/Rate Limiting rules or a Workers rate-limit binding) in addition to the daily quotas. No per-request/IP limiter exists in the repository.
- **Contact delivery.** Choose an email delivery service and add a server-side endpoint plus Turnstile or another spam control before describing the contact form as an on-site submission form. The current form only opens the visitor's email app.
- **CSP.** Add a Content Security Policy after enumerating the Clerk, font, image, and script origins; verify it on the deployed host. Current headers cover `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- **Cloudflare bot/AI-crawler settings.** Verify the selected zone's settings in the dashboard. `robots.txt` only declares crawler preferences.
- **Monitoring and backups.** Choose and configure error monitoring, uptime monitoring, and a documented database backup/restore procedure.
- **Analytics.** Decide whether to add privacy-friendly analytics; none is installed.

## Repository follow-ups

- **CSP/HSTS implementation** after the domain/origins are known.
- **Dependency upgrades.** The install report was triaged in Phase 5: `next-mdx-remote@5.0.0` (RCE requires untrusted MDX; the app renders only local trusted MDX) and Next's bundled PostCSS (build-time). Upgrading `next-mdx-remote` to 6 and Next to a newer major are breaking changes; schedule and test them rather than forcing them before launch.
- **Deploy-specific verification.** Exercise authenticated export/deletion, extension pairing, quota enforcement, contact mailto behavior, canonical/sitemap/OG URLs, and all redirects against production-like services.
- **Verify the final domain** in canonical URLs, sitemap, robots host, OG images, and extension API/web endpoints.
- **Re-check the Chrome Web Store data-use answers** against the final privacy notice and the current extension permissions.

## Completed in the repository (Phase 5, 2026-11-30)

- Re-audited the extension, API, D1 schema, web app, env/config, and third-party integrations.
- Verified shortcut behavior against the current extension: `⌘/Ctrl+Enter` inserts, `⌘/Ctrl+Z` undoes, `Shift+⌘/Ctrl+Z` (or `Ctrl+Y`) redoes, and `Enter`/`Shift+Enter` apply or extend the angle. Corrected `/help` and the homepage FAQ.
- Verified supported domains against the manifest: `x.com` and `twitter.com`; documented desktop Chrome only.
- Verified Voice Studio sample selection, per-sample removal, Clear, synthesis, 40-post/50-reply caps, 400-character custom instructions, local storage, and cloud sync. Rewrote `/help` and removed the unverified instruction TODO.
- Corrected `/privacy` to state that Voice Studio samples are sent to Groq/NVIDIA during profile synthesis.
- Corrected `/security` to list the headers that are actually configured and the controls that are not.
- Corrected dashboard quota wording from "replies" to "generations".
- Removed unverified claims from the unused `MicroFAQ` component (sub-350ms inference, "unlimited", "without training third-party public models", 0.2-second pairing).
- Triaged the dependency report; documented rationale and upgrade path.
- Kept the unapproved blog stub out of search: `draft: true` in the MDX frontmatter, `noindex, nofollow` metadata for drafts, and draft filtering in `sitemap.ts`.
- Captured before/after screenshots in `docs/working/screenshots/phase-5/`.
