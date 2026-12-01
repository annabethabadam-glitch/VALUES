# Search, answer and generative-engine discoverability

Status: technical implementation, not a ranking, AI citation, rich-result or commercial
launch guarantee. GEO means **generative engine optimization**, not assumed buyer location.
Updated 2026-12-01. See [progress](progress-tracker.md) for measured validation evidence.

## Implemented

- Server-rendered descriptive pages, semantic headings and crawlable links. Category landing
  pages contain descriptions, matching public listings and links to filtered search.
- Central safe canonical URLs and route-specific titles/descriptions; query URLs canonicalize
  to the unfiltered marketplace and are noindex to avoid index bloat. Real URL search works
  through normal GET forms, without depending on a client search widget.
- Open Graph/Twitter metadata and an original generated 1200×630 social card. No external
  emoji/font fetch is needed to render it.
- Organization/WebSite JSON-LD, product/category/article breadcrumbs, original Article schema
  and visible FAQ answers with matching FAQPage schema. Development concepts use CreativeWork,
  not fake purchasable offers. No fabricated ratings, reviews, transaction counts or dates.
- Dynamic sitemap uses static editorial routes plus approved, published, non-concept catalog
  rows belonging to active sellers/stores/categories. Product lastModified uses actual DB
  timestamps; it does not claim the current time is an editorial update. Current catalog
  sitemap projection is bounded to 5,000 products; implement sitemap shards before scale.
- `/llms.txt` provides concise public-resource links and truthful platform limitations.
  This is experimental/nonstandard guidance, not a privileged AI integration or proof an
  engine will use it. It is served with X-Robots-Tag: noindex.
- JSON-LD escapes script-closing markup. Structured data matches visible page content.

## Launch indexing gate

Preview: robots disallows all crawlers, pages are noindex and sitemap has no URL entries.
Production public indexing requires explicit `SEO_INDEXING_ENABLED=true`, `APP_ENV=production`,
`CATALOG_MODE=live`, non-preview Vercel environment and a real HTTPS canonical domain.
Local/IP/test/sandbox/vercel preview hosts fail closed. Defaults and unknown catalog modes
do not enable indexing. Rebuild after flag/domain changes, as some metadata is build-time.
Private account/seller/saved pages and filtered searches stay noindex. Robots rules are not
security; the future private cloud workspace still needs server authentication/ownership.

## Operational acceptance before requesting indexing

1. Approve domain, entity/contact/legal pages, actual sellers/licensed assets and launch status.
2. Verify response status/canonical/title/description/social URLs on the deployed custom domain;
   missing pages must return 404, no soft-404 placeholder listings or production concept data.
3. Check real robots, sitemap, page-level and header directives together. Protect staging with
   access control if sensitive; noindex is only a crawler hint and not instant removal.
4. Validate structured data with current search-engine validators. FAQ rich-result eligibility
   is restricted and schema does not promise enhanced results for a marketplace.
5. Submit verified sitemap through owner-controlled webmaster accounts. No Search Console,
   Bing Webmaster Tools or AI-engine submissions/integrations have been provisioned here.
6. Measure field/lab performance and accessibility on actual devices and launch regions.
   LCP/INP/CLS targets are not measured guarantees from a successful build.
7. Maintain accurate helpful first-party content, ownership/licenses, editorial review and
   updated visible answers as capabilities change. Do not add hidden keyword/AI text or
   promise citation placement. Review `llms.txt` whenever launch status changes.

No local test demonstrates real indexing, search traffic, AI answers or production domain
verification. [Deployment steps](deployment-guide.md) and unresolved launch gates still apply.
