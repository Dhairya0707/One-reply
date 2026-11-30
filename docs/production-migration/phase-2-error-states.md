# Phase 2 — Error and edge states

**Status:** Complete for repository-backed pages and account controls; production integrations remain TODO.  
**Completed:** 2026-11-30

## Delivered

- Added an on-brand 404 with home, demo, and help links; a global 500 boundary that avoids exposing raw exception text; and explicit `/401`, `/403`, `/maintenance`, and `/expired-link` pages.
- Added dashboard export and account deletion controls. Export downloads OneReply's API/D1 records as JSON; it does not include browser-local extension data. Deletion removes saved D1 records and requests Clerk user deletion, then asks a connected extension to clear local storage. If Clerk deletion fails, D1 records are already removed and the dashboard reports an error.
- Extension states cover signed out, daily limit reached with an upgrade message (billing is unavailable), generation failure, unreadable post, offline/API unavailable, and empty draft/profile states.
- Dashboard shows an API-unavailable warning and empty values where data is not available.

## Limitations

- Extension storage clearing is best-effort and only reaches a connected extension through an open web page; when received, it clears all `chrome.storage.local` data. Otherwise Chrome-local data must be cleared separately.
- Account export does not include data held by Clerk, X, model providers, or local browser storage.
- No deployed app/API environment was available for exercising authenticated account flows.

## Evidence

- `apps/web/src/app/not-found.tsx`, `error.tsx`, `global-error.tsx`, `401/`, `403/`, `maintenance/`, `expired-link/`
- `apps/web/src/app/dashboard/page.tsx`, `apps/api/src/routes/me.ts`
- `extension/sidepanel.js`, `extension/content.js`, `extension/service-worker.js`
