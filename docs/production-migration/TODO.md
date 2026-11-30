# Production layer — open TODOs

This is the consolidated list of items that remain unresolved after Phases 0–4. Do not replace a TODO with an assumption; verify the fact or get the owner's decision first.

## Legal, business, and content

- Choose the production domain; keep `NEXT_PUBLIC_SITE_URL` and extension web URL on localhost until then.
- Confirm business/legal identity, governing law, minimum age, support mailbox, and business mailbox; update terms/contact/privacy drafts and environment variables.
- Confirm the Chrome Web Store listing URL and approved Voice Studio sample-selection/deletion instructions.
- Verify shortcut behavior and supported platforms against the current extension.
- Add the maker's approved short story and business identity to About.
- Obtain legal review of privacy, terms, and refund drafts before publication.
- Approve blog topics and provide author/date details; current MDX article is an unapproved stub.
- Confirm billing processor, billing and cancellation behavior before marketing a paid plan. Billing is not connected now.

## Privacy and provider operations

- Verify Cloudflare, Clerk, Groq, and NVIDIA retention periods, service logs, human/operator access, training use, deletion behavior, subprocessors, and applicable data processing terms.
- Confirm Cloudflare D1 backup retention/region and `PRAGMA foreign_keys` behavior in production.
- Confirm whether provider or infrastructure logs can contain request content and how deletion requests reach those systems.

## Deployment and security operations

- Set final production web/API origins, extension ID/origin, Clerk production keys and origins, and verify all required production secrets are set (auth now fails closed when the Clerk secret is absent or a dummy value).
- Configure HTTPS and `www` redirect; add HSTS only after the HTTPS host is stable.
- Configure per-request/IP rate limiting in addition to daily quotas.
- Choose a contact email delivery service and add a server-side endpoint plus Turnstile or other spam protection before claiming the site submits contact messages. The current form only opens the visitor's email app.
- Decide and configure CSP; verify security headers on the deployed host.
- Verify Cloudflare bot and AI-crawler settings for the selected zone. Wrangler CLI access is authenticated, but the dashboard browser session is signed out and no OneReply production zone/domain has been selected. `robots.txt` only declares crawler preferences.
- Choose and configure error monitoring, uptime monitoring, and a database backup/restore procedure.
- Decide whether to add privacy-friendly analytics; none is installed.
- Triage the install-time dependency report (3 vulnerabilities: 1 moderate, 2 high) before release.
- Verify deploy-specific behavior and authenticated account export/deletion with production-like services.
