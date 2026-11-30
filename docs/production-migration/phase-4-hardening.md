# Phase 4 — Technical hardening checklist

**Status:** Repository checklist completed; implementation subset is in place. Production readiness is still incomplete.  
**Reviewed:** 2026-11-30

## Done in the repository

- Environment configuration separates local URLs from future production values. Site domain remains undecided and defaults to localhost. No real production secrets were added to tracked files.
- API request schemas validate payloads and cap user-provided text sizes.
- Production authentication fails closed when the Clerk secret is absent or marked dummy; the weak fallback HMAC secret and fake publishable-key fallback were removed. Development/test JWT structural parsing remains limited to those environments.
- API error logging was reduced to sanitized status/name information. Cloudflare invocation logs were disabled in Wrangler configuration to avoid capturing request content.
- CORS supports explicitly configured app/extension origins. Local web origins and wildcard Chrome-extension origins are allowed only outside production. Production origins and extension ID still need to be configured.
- The extension build injects the configured web origin into the storage-clear message check; there is no hardcoded production domain in that path.
- Next.js response headers include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`; `X-Powered-By` is disabled.
- `pnpm-workspace.yaml` now explicitly permits the `@clerk/shared` build script. `CI=true pnpm install` completed and ran the package postinstall instead of failing with `ERR_PNPM_IGNORED_BUILDS`.
- `NEXT_DIST_DIR` can isolate a build output from a running development server when needed.
- No analytics SDK is present. This avoids analytics collection until a privacy-friendly choice is made.

## Missing or requiring external configuration

- **HTTPS/www redirect:** requires the chosen domain and deployment configuration. HSTS should be enabled only after HTTPS is confirmed.
- **Rate limiting:** daily generation quotas exist; there is no per-request/IP abuse limiter.
- **Contact spam protection:** contact currently opens the user's email app; no server-side form submission or Turnstile integration exists.
- **Security headers:** CSP and HSTS have not been configured.
- **Monitoring:** no error-monitoring or uptime-monitoring provider is configured.
- **Backups:** database backup schedule and restore procedure need operational confirmation.
- **Cloudflare bot controls:** dashboard setting not inspected; `robots.txt` is not a substitute.
- **Provider operations:** Cloudflare, Clerk, Groq, and NVIDIA retention, human access, deletion, and model-training settings require account-level verification.
- **Production environment:** configure domain, Worker app origin, extension origin/ID, keys, support mailbox, and business mailbox after those are selected.
- Dependency audit output during installation reported 3 vulnerabilities (1 moderate, 2 high); they have not been triaged in this phase.

## Verification run

- `pnpm exec tsc --noEmit` in `apps/web` — passed on 2026-11-30 after the final metadata and contact copy updates.
- `NEXT_DIST_DIR=.next-production-layer-check pnpm build` in `apps/web` — passed on 2026-11-30; all 25 routes generated. The isolated build output and generated TypeScript config changes were removed/restored afterward.
- `pnpm typecheck` in `apps/api` — passed on 2026-11-30.
- `npm run build` and `node --check sidepanel.js` in `extension` — passed on 2026-11-30; build targeted `http://localhost:8787`.
- No test suite was run.
