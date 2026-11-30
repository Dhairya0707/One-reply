# Phase 3 — SEO, AEO, and GEO

**Status:** Complete for code and local configuration; final-domain and Cloudflare settings remain TODO.  
**Completed:** 2026-11-30

## Delivered

- Added sitemap and robots routes. Search and named AI crawlers are allowed to public pages by `robots.txt`; private dashboard/auth routes are disallowed. The sitemap includes MDX article routes.
- Added canonical URLs, page titles/descriptions and Open Graph/X cards for public content pages, plus noindex metadata for private and status routes. Added a generated OG image and per-article OG metadata. Canonical/site URLs derive from `NEXT_PUBLIC_SITE_URL`, currently set to `http://localhost:3000` in local config and examples until the domain is selected.
- Reused the existing `docs/branding/icon.svg` mark as the favicon. No replacement brand icon was designed.
- Added SoftwareApplication, Organization, FAQPage, and Article structured data. FAQ data is shared by the visible FAQ and FAQ schema.
- Added server-rendered “What is OneReply?” home-page definition, question-style headings where appropriate, a small `/llms.txt`, an MDX blog layout and unapproved stub, and `/vs/chatgpt`.
- Verified by requesting localhost HTML: the OneReply definition is in the server response, `/sitemap.xml` includes the MDX stub article, and `/robots.txt` disallows onboarding. The built home page is statically generated.
- Final local runtime check on 2026-11-30 returned HTTP 200 with rendered HTML and a title for the home, legal, contact, help, about, changelog, security, comparison, blog article, and status routes.
- Configured metadata and extension API/site endpoints from environment values with localhost defaults. `.env.local` and `extension/.env` contain local values and are ignored by Git.

## TODO before launch

- Set the final public domain in env; validate canonical, sitemap, OG image, and extension URLs after selection.
- Verify Cloudflare bot/AI crawler controls in the dashboard; repository `robots.txt` does not control Cloudflare bot settings.
- Add only approved article topics and author/date metadata; the current post is a clearly marked stub.

## Evidence

- `apps/web/src/app/sitemap.ts`, `robots.ts`, `llms.txt/route.ts`, `opengraph-image.tsx`
- `apps/web/src/lib/site-metadata.ts`, `apps/web/src/lib/faq-data.ts`, `apps/web/src/app/layout.tsx`
- `apps/web/src/app/blog/`, `apps/web/src/app/vs/chatgpt/`, `apps/web/public/favicon.svg`
- `apps/web/.env.example`, `extension/.env.example`, local ignored env files
