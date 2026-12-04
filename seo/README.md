# OneReply SEO setup

This repository already uses Next.js metadata, canonical URLs, Open Graph images, `robots.txt`, `sitemap.xml`, JSON-LD on the home page, and optional Umami tracking. This checklist connects those features to free webmaster tools and records the remaining setup.

## 1. Set the production site URL

Set `NEXT_PUBLIC_SITE_URL` in the web app's production environment to the final HTTPS marketing domain (for example, `https://onereply.com`). It is used by canonical metadata, structured data, `robots.txt`, `sitemap.xml`, and `llms.txt`. Do not leave the production value at localhost. Keep the local `.env.local` value local and do not commit secrets.

## 2. Google Search Console

1. Add the production domain as a Domain property in [Google Search Console](https://search.google.com/search-console/about).
2. Verify ownership with the DNS TXT record Google provides. DNS verification covers all subdomains and protocols.
3. Submit `https://YOUR_DOMAIN/sitemap.xml` under **Sitemaps**.
4. Inspect the home page and key public routes after deployment; request indexing when appropriate.
5. Review indexing, search queries, clicks, and Core Web Vitals weekly. Search Console data may take time to appear.

## 3. Bing Webmaster Tools

Add and verify the production domain in [Bing Webmaster Tools](https://www.bing.com/webmasters/). Importing the verified Google Search Console property is the quickest option. Submit the same sitemap and check crawl/indexing reports.

## 4. Umami analytics

The app contains an optional Umami tracker and event helper. Choose Umami Cloud's current free offering or self-host it, create a website, and copy its script origin and website ID into the deployment environment as `NEXT_PUBLIC_UMAMI_URL` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID`. The script origin is the base URL (no `/script.js` suffix); the app adds that path. Redeploy and confirm page views arrive in Umami. Without both values, tracking is disabled. Review the privacy notice and consent/legal requirements for the markets you serve before enabling analytics.

## 5. Free audit tools

- **PageSpeed Insights:** test the production home page and important landing pages on mobile and desktop after meaningful releases.
- **Lighthouse:** run from Chrome DevTools or `npx lighthouse https://YOUR_DOMAIN --view` for performance, accessibility, best practices, and SEO signals.
- **Screaming Frog SEO Spider:** crawl the public domain with the free 500-URL limit; review titles, descriptions, response codes, canonicals, and internal links.
- **Schema Markup Validator:** validate structured data at [validator.schema.org](https://validator.schema.org/).
- **Ahrefs Webmaster Tools:** verify ownership to access its free site audit and backlink reports.
- **Google Trends / Keyword Planner:** use Trends for relative interest; Keyword Planner requires a Google Ads account and is oriented around ad planning.

These products' limits and free plans can change. Check their current terms before relying on a particular quota or feature.

## 6. Repository checks

Run from `apps/web` against a running production build or deployed site:

```sh
pnpm seo:metadata
SEO_BASE_URL=https://YOUR_DOMAIN pnpm seo:sitemap
SEO_BASE_URL=https://YOUR_DOMAIN pnpm seo:links
```

The metadata check flags app pages that do not export metadata and placeholder/draft copy in metadata-enabled pages. The sitemap check fetches the deployed sitemap and verifies nonempty, same-origin URLs. The link checker crawls same-origin HTML links from the home page (up to 300 pages); it is a lightweight check, not a replacement for a full crawler.

## 7. Content and recurring review

Before publishing a page or article, write a distinct title and description, choose one canonical URL, make sure the page is linked internally, and remove draft/placeholder copy. Keep drafts out of the sitemap and set them to `noindex`. Never put dashboard, account, or admin pages in the sitemap. `robots.txt` is a crawler hint, not access control; private routes must remain protected by application authentication.

Weekly: review Search Console and Bing query/indexing changes, check sitemap and crawl errors, and spot-check PageSpeed. Monthly: crawl with Screaming Frog, validate structured data, review backlinks, and update the keyword/content map from real query data.

## Current account-dependent steps

- The production canonical domain and DNS provider must be known before verification and sitemap submission.
- Google/Bing verification records and Umami website credentials are created in the respective service accounts; they are not stored in this repository.
- Add the verified Chrome Web Store listing URL and replace content placeholders before treating the help/blog pages as launch-ready search content.
