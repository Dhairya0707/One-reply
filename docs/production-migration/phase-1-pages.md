# Phase 1 — Product and policy pages

**Status:** Complete as draft copy; legal/business TODOs remain.  
**Completed:** 2026-11-30

## Delivered

- Added `/privacy`, `/terms`, and `/refund` using a shared readable legal layout with a contents list, “Last updated” date, site-width framing, theme-aware styles, existing navigation/footer, and a visible draft/legal-review notice.
- Wrote privacy claims from the repository audit. The page states no sale of data, no advertising, and no transfer except to providers needed to deliver OneReply's single purpose. It identifies Cloudflare, Clerk, Groq, NVIDIA, Fontshare, and X/Twitter/media-host interactions; the Chrome Web Store Limited Use statement is included verbatim. Unknown provider/operator access and retention remain TODOs.
- Added `/contact`, `/help`, `/about`, `/changelog`, and `/security`. The contact form prepares a `mailto:` message; the visitor must send it in their own email app, and the site does not receive or store it. There is no server-side form or spam protection. Support and business addresses remain unset until confirmed, and the page makes no response-time promise.
- Added a blog index, an explicitly unapproved MDX stub, and `/vs/chatgpt` reusing the existing “Why not ChatGPT?” section.
- Updated footer and navigation links to real pages while retaining “OneReply is not affiliated with X Corp.”
- Corrected plan copy to match code: Free 20 generations/day and Pro 500 configured generations/day; paid billing is not available. Refinement limits are configured separately in the API.

## TODO before publication

- Replace TODOs only after confirming legal entity, governing law, age/minimum age, domain, support and business email, provider retention/access/training settings, and Chrome Web Store listing.
- Add a real contact submission endpoint and spam protection before describing the contact form as an on-site submission form.
- Legal review is required before publishing these drafts.

## Evidence

- `apps/web/src/app/{privacy,terms,refund,contact,help,about,changelog,security}/`
- `apps/web/src/components/LegalLayout.tsx`, `InfoPage.tsx`, `Footer.tsx`, `Navbar.tsx`
- `apps/web/src/app/blog/`, `apps/web/content/blog/draft-stub.mdx`, `apps/web/src/app/vs/chatgpt/page.tsx`
- `apps/web/.env.example` (support/business email intentionally blank)
- Before/after UI screenshots for the home and privacy pages were captured and shown inline during the work session.
