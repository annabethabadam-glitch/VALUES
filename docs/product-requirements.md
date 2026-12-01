# Product requirements document

Status: requirements baseline; discovery/catalog foundation partially implemented. Full commercial
scope is preserved; phased delivery does not waive launch requirements. Current evidence
is in [progress](progress-tracker.md); PR01–PR18 are not all accepted or complete.

## Owner-requested discovery/design increment

2026-12-01: glassmorphism/attractive colour, device-following light/dark, categories/search,
product/design preparation and SEO/AEO/GEO. Implemented as glass surfaces, real category
landing routes, hero/header search, visible capability answers and truthful structured data.
Files and design previews save **locally only** with browser IndexedDB. This does not satisfy
PR04/PR17 private cloud upload, ownership, malware scanning or reviewed publication. Those
remain gated by authentication, approved storage and server-authorized workflows.
SEO means technical readiness and original helpful content, never ranking/citation promises.

## Identity delivery status

PR01 is partially delivered: separate realm credentials/cookies/tables, verified email,
password recovery/revocation and mandatory staff second-factor/current-role checks are coded
and tested in development. Local mail output is not external delivery. PR15 operational staff
management/grants and PR02 seller application approval remain incomplete. No login grants
access to an existing concept store, files or other realm. Production auth stays disabled.

## Personas

Buyer: discover compatible licensed resources, purchase safely, re-download, review and refer.
Seller: separate approved account, independent store, versioned digital assets and transparent finance.
Admin: explicitly delegated trust/support tasks, no default financial/security privileges.
Super Admin: staff/grants, policies, finance/settings/security and audits, with MFA.

## Capability and acceptance matrix

| ID | Capability | Minimum observable acceptance |
| --- | --- | --- |
| PR01 | Separate accounts/RBAC | Buyer and seller credentials, sessions and resets cannot cross realms; seller A cannot access seller B; staff grants enforced server-side |
| PR02 | Seller lifecycle | Separate required fields/agreement, verified email; Pending/Under Review/Approved/Active, Rejected/Suspended/Deactivated with reasons/history; inactive seller cannot publish |
| PR03 | Storefronts | Name/logo/cover/description/profile/collections/published products/ratings/reviews/policies/contact/URL; private identity/banking data never exposed |
| PR04 | Product lifecycle | Title/description/category/subcategory/tags/price/discount/previews/video/files/formats/sizes/dimensions/count/license/compatibility/versions/seller/rating/reviews/download stats; rights attestation and reviewed revision required |
| PR05 | Discovery | Dynamic taxonomy, query, category/price/license/format/compatibility/rating filters, sort/pagination; published eligible products only; useful empty/error states |
| PR06 | Cart and checkout | Multi-seller parent order and scoped partitions; server reprice; one digital quantity per license at launch; changed/removed items require reconfirmation |
| PR07 | Payments | Approved provider, verified signatures/reference/merchant/captured amount/currency, idempotency, failures/refunds/chargebacks and reconciliation; redirect cannot unlock files |
| PR08 | Finance | Configured versioned commissions, immutable balanced journals, settled/held/available/reserved amounts; concurrent payout cannot overspend |
| PR09 | Delivery | Buyer library, paid ownership/version checks, private clean masters, signed expiry, retry/redownload, refund/takedown policy |
| PR10 | Referrals | Unique code/link, eligible attribution before first qualifying purchase, one referrer/reward per referred buyer, no self-referral, pending/held/available/reversed/withdrawn history, platform-funded expense |
| PR11 | Trust/reviews | Verified-purchase reviews, real aggregates, reports, copyright takedown and appeal, anti-spam and moderation |
| PR12 | Communications | Permission-scoped messages/tickets, notifications, transactional email retry and user preferences; no private information in public URLs |
| PR13 | Buyer workspace | Overview/profile/orders/history/details/library/wishlist/reviews/messages/notifications/referral dashboard/history/rewards/eligible withdrawal/support/settings |
| PR14 | Seller workspace | Overview/store/customization/products/add/previews/files/orders/sales/analytics/earnings/commissions/withdrawals/transactions/reviews/notifications/settings/support; own data only |
| PR15 | Administration | Super Admin full authorized staff/user/store/catalog/settings/finance/security/policy/audit management; Admin only assigned operational/reporting permissions |
| PR16 | Content/SEO | Original articles and useful category content; genuine company/contact/policies; unique metadata/canonicals, sitemap/robots, truthful structured data and private-page exclusions |
| PR17 | Hybrid storage | Device uploads/downloads, authoritative private cloud, public-only browser offline cache/preferences; local deletion never erases purchase records |
| PR18 | Operations | Sentry browser/server/jobs with redaction/alerts, isolated environments, CI, recovery/rollback proof, audit and measured performance |

## Public information architecture

`/`, `/marketplace`, `/products`, `/categories`, `/categories/[...slug]`, `/search`,
`/products/[slug]`, `/stores/[slug]`, `/featured`, `/trending`, `/best-sellers`, `/new`,
`/offers`, `/discover`, `/articles`, `/articles/[slug]`, `/about`, `/contact`, `/sell`,
`/seller/register`, `/buyer/register`, `/buyer/login`, `/seller/login`, `/staff/login`,
`/privacy`, `/terms`, `/refund-policy`, `/copyright`, `/seller-agreement`, `/referral-terms`.
Protected workspaces use realm-specific prefixes. No guest checkout initially, to preserve
explicit purchase ownership; owner approval required for scope changes.

Homepage: navigation/wordmark/search → category navigation → hero → popular categories →
featured → trending → best sellers → new arrivals → creators → seller invitation → editorial →
newsletter consent → footer. Empty modules are honest empty states or withheld, never fake
products, reviews, sales or earnings. Define actual ranking windows/fraud resistance for
trending/best-seller collections before presenting those claims.

## Initial managed taxonomy

Graphics and Design; Canva Templates; Social Media Templates; Presentation Templates;
Printables; Planners and Journals; Invitations and Greeting Cards; Fonts and Typography;
Website Templates; WordPress Themes; Wix Templates; UI Kits; Figma Resources; Mockups;
Stock Photography; Lightroom Presets; Video Templates; Audio Assets; 3D Models;
Digital Documents; Business Templates; Resume and CV Templates.

Authorized staff manage hierarchy/slugs/copy/order; production navigation reads the database.
Only taxonomy may be seeded from this approved list, not fictional commercial records.

## Missing requirements / refinement

Resolve [D01–D10](project-overview.md) and the following before affected feature work:
- B2C/B2B, age limits, supported countries, sanctions, seller KYC and merchant-of-record model.
- Digital VAT/GST/sales tax, billing evidence, invoice numbering, retention and who remits tax.
- Commission base, fee ownership, discount allocation, rounding, settlement/reserve liability.
- License seats/resale/AI-use rights, update eligibility, software compatibility and consumer refunds.
- First qualifying purchase, attribution consent/window/model, partial refund behavior, household
  fraud review and appeals; shared IP alone is not proof of self-referral.
- File format/count/size/archive bounds, code/executable assets, external template links,
  scanning false positives, copyright evidence and purchased-file takedown/access rules.
- Cashout minimum/cadence/fee/reserve, beneficiary changes, dual control and negative balances.
- Privacy export/erasure exceptions, residency, marketing/analytics consent and data retention.
- Slug renames, suspension effects, abandoned checkout, support SLA/staff, incidents and budgets.

## Release scope and launch gates

Foundation → identity → seller/catalog → discovery → sandbox verified commerce → delivery/
finance → referral → engagement/content → hardening. An internal noncommercial alpha may
validate UX; it is not a paid launch. Initially exclude physical goods, subscriptions,
custom made-to-order services, native apps, cross-currency carts and Shopify/Etsy integrations.

Commercial launch requires **all** PR01–PR18 with linked evidence, including:
- Four roles and separate registration/authentication; scoped grants and seller approval.
- Storefronts, product moderation, browse/search and actual multi-seller checkout/delivery.
- Payment verification, commission, payout, refund/chargeback and referral fraud/reversal tests.
- Hybrid storage permissions, signed links, interrupted-transfer and backup recovery tests.
- Sentry event/alert delivery and Vercel production/TLS/rollback verification; external jobs.
- Legal/tax/policies/copyright/support review; AdSense policy review (approval never guaranteed).
- No unresolved critical/high security findings; critical automated tests passing.
- Measured regional performance reviewed, and DB/master backups restored successfully.

## SEO and advertising rules

Public slugs are search-friendly; unique titles/descriptions/canonical URLs, sitemap and
robots rules derive from approved published content. Use accurate Product/Offer/Review,
BreadcrumbList and Article structured data only where facts exist. Internal links connect
useful original category copy, listings, creators and tutorials. No thin mass-generated
editorial, fabricated ratings or indexed private search/account/download content.

Review Google's current publisher policies at implementation and before application;
this planning change is not a current-policy compliance audit. Obtain consent where
required and minimize third-party scripts. Exclude ads from authentication, registration,
checkout, dashboards, private messages and download-action pages. Ads must never resemble
purchase/download/navigation controls. Real company information, contact/support and
legal policies are prerequisites, not generic placeholder text. AdSense approval is an
external decision and cannot be guaranteed by design or technical implementation.
