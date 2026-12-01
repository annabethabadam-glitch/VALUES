# Progress tracker

Updated 2026-12-01. Branch `arena/36839476-values`.
Baseline `21ead39a1c3d453f5180188857b610b591bee64a`.
The owner authorized incremental frontend/backend implementation after the planning review.
That does not select any unresolved commercial/provider policy.

## Latest increment: separate development identity foundation

- Better Auth 1.7.29, separate buyer/seller/staff table sets, derived secrets and cookie names.
  Same-email registration does not link realms, grant roles, approve sellers or attach stores.
- Buyer/seller registration, mandatory verified email, login, one-use/expiring verification,
  recovery with session revocation, logout/revoke-all and protected account shells.
- Staff Admin/Super Admin are provisioned only out of band; no public signup or default
  passwords. Controlled stdin first-owner bootstrap requires an empty local staff realm.
- Mandatory TOTP/recovery verification and per-session MFA proof; current active/role/grants
  checks, 30-minute fixed staff lifetime and 15-minute protected-access idle limit. Old
  pre-enrollment sessions cannot inherit newly enabled MFA. No trust-device or disable shortcut.
- Exact Origin checks, 16 KiB JSON limit, known-endpoint/field projections, HttpOnly Secure-on-
  HTTPS cookies, no-store/noindex/no-referrer, atomic Postgres admission bounds and append-only
  identity audit. No public token-bearing get-session endpoint.
- **Local development only:** email links go to ignored private operator files, not an external
  mail service. Production/Vercel auth fails closed. No preview staff account was auto-created.
  Setup, bootstrap, rate-limit tradeoffs and remaining release gates are documented in
  [identity development](identity-development.md).

Latest validation (2026-12-01): **43 unit + 25 real PostgreSQL integration = 68 Vitest cases**,
no skips; **36/36 Playwright desktop/mobile cases passed** against a cold optimized build,
including account choices/light-dark axe samples, actual verification/login/logout, realm
isolation and staff MFA enrollment/subsequent challenge. **104 cases total passed.**
Formatting, ESLint zero warnings, strict typecheck, Prisma WASM schema validation/client
generation, cold production build and npm audit (0 known vulnerabilities) passed. Local SQL
migrations applied and exercised on disposable databases. Hosted CI and normal production
Prisma migration deployment remain unverified. Successful optimized build != production auth.

Historical account-choice-only increment was 15b8203. Its placeholder forms are superseded
by this identity increment; choosing a buyer/seller UI option still grants no authority.

## Implemented first increment

| Area | Evidence / status |
| --- | --- |
| Foundation | Next.js 16.4.6, React 19, strict TypeScript, Tailwind 4, accessible Radix primitives and shadcn-style CVA button; supported Node 22/npm lockfile |
| Database | Prisma 7.10.1 with pure-JS PostgreSQL adapter; first reviewed SQL migration/FKs/unique/index/price/publication checks; real local PostgreSQL 18, loopback-only |
| Catalog backend | Category/search/filter/sort/bounded pagination/product/store service; approved published active seller/store/category only; public field allowlist |
| API | GET /api/v1/products, /categories, /health; input validation, safe errors, no-store; no write or financial endpoints |
| Frontend | Original responsive home/category/marketplace/product/store, accessible navigation/dialog, error/empty/loading/404, original SVG artwork |
| Saved collection | Functional browser-local public ID preferences (up to 64), API loads only visible selected resources; not authenticated wishlist |
| Editorial | Three original static educational articles; no fake authors, reviews or transaction counts |
| Preview isolation | 8 concept listings/3 fictional stores/6 category families in isolated development DB; explicit notice and sample USD; opt-in preview flag, production excludes concepts, no fixture fallback |
| Monitoring | Sentry 11 SDK browser/server/edge hooks and conservative event allowlist coded; no DSN/project/ingestion/source-map/alert validation |
| CI | Documentation and application workflows authored; hosted execution/branch protections not verified |
| Local preview | Production-optimized Next.js server binds 0.0.0.0:3000; local DB remains loopback-only |

## Implemented second increment: glass, discoverability and local preparation

- Owner-requested violet/teal glassmorphism: translucent cards/header/panels, richer category
  colours and native device-following light/dark; reduced-motion and solid-surface fallbacks.
- Prominent hero and header GET search; dedicated `/categories/[slug]` landing pages linked
  from home/category directory, matching server-side catalog visibility and category filters.
- `/seller/products/new`: actual product-file/design-preview attachment, metadata/category
  validation and explicit browser IndexedDB save/reload/restore/confirmed delete. 25 MB/file,
  50 MB/draft, 12 attachments. Raster-only canvas previews. Local blobs are not cloud uploads,
  encrypted backups, malware-scanned inventory or moderated public listings.
- Unique metadata/canonicals/social cards, safe truthful JSON-LD (Organization/WebSite,
  breadcrumbs/Article/visible FAQ; concepts use CreativeWork), gated sitemap/robots and an
  experimental public `/llms.txt`. No invented reviews/offers/dates or ranking promises.
- Indexing stays off for previews; real production indexing requires explicit launch/domain/
  environment flags. Seller/buyer/saved and filtered searches stay noindex. See
  [discoverability](discoverability.md) for operational review and scale limits.

## Historical glass-increment validation evidence

- Clean locked install with npm 11; schema WASM validation and Prisma client generation passed.
- Formatting, ESLint (zero warnings), strict typecheck and optimized production build passed.
- **39 unit tests + 14 real PostgreSQL/API integration tests passed**, no skips in recorded run.
  Integration tests created/dropped their own database; they did not mutate preview inventory.
- **28 Playwright cases passed** across desktop and mobile against the optimized build:
  discovery, query/filter/reset, save/reload/remove, product/store, journal/404, mobile menu/layout,
  light/dark theme + axe, category landing/hero search, actual local blob bytes after reload,
  confirmed deletion, unsupported/SVG-preview rejection, unavailable storage and SEO/schema.
- **81 automated cases total passed**, with no skipped integration cases in this run.
  The optimized production build was cold-built before the full browser run (28/28 in 3.3 min).
- `npm audit` reported **0 known vulnerabilities** at the recorded check. `effect` is pinned
  to patched 3.22.5 through an override; re-evaluate compatibility/advisories on upgrades.
- Documentation/link/scope validation and Git whitespace checks run before commit.
- Axe samples on home, marketplace and product detail passed with **no automated WCAG
  A/AA violations** at desktop/mobile viewports. Additional light/dark samples cover the
  creator workspace and category detail; ad-hoc desktop light/dark samples of about/sell/
  journal/article/category directory/saved/buyer placeholder/store also found no violations.
  Screenshots reviewed for desktop light/dark home, mobile dark home and creator workspace.
  This is not full manual WCAG certification.

## Restrictions and deviations

Sandbox outbound policy blocks Prisma's binary distribution host. Code generation/schema
validation use Prisma WASM paths; the local-only migration helper transactionally applies the
actual reviewed SQL. **Production `prisma migrate deploy` has not been exercised here.**
Local helper migration history is separate from Prisma history; never mix them silently.
Chromium was loaded with temporary runtime libraries for restricted-network browser testing;
those files and screenshots are outside Git. Use normal Playwright browser setup elsewhere.

Initial bounded offset pages (maximum page 100, limit 24), substring search and flat discovery
category families are deliberate first-increment reductions, not completed full-text search,
hierarchical 22-category administration or scale validation. Public catalog files remain
concepts; only user-selected local drafts contain actual files. No cloud product masters exist.
Source maps/stack detail are withheld by the conservative telemetry policy pending privacy review.

## Still not implemented / launch blockers

Production email/auth release and security sign-off; staff management/last-owner recovery; seller application/admin operations;
reviewed immutable listing editor/version workflows; private uploads/scanner/delivery; shopping
cart/orders/verified payments; immutable finance/commission/refund/payout/referral engines;
verified reviews/messages/support; editorial CMS/newsletter; browser offline cache; Sentry
external event/alert proof; Vercel deployment; provider/legal/policy/capacity/backup recovery/
regional performance/security sign-off. **Not ready for commercial launch.**

## Next increment

Implement audited staff administration/current-grant mutations with last-active-Super-Admin
protection and controlled invitations/recovery, then seller applications/approval and explicit
store ownership. Add a vetted external mail transport with retry/retention/security evidence
before enabling production authentication. Resolve D01–D06 before payment/storage/payout/
referral integration; do not infer commercial choices. Cloud product management and buyer
commerce remain unimplemented; account-shell pages are not completed business dashboards.
