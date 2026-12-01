# Progress tracker

Updated 2026-12-01. Branch `arena/36839476-values`.
Baseline `21ead39a1c3d453f5180188857b610b591bee64a`.
The owner authorized incremental frontend/backend implementation after the planning review.
That does not select any unresolved commercial/provider policy.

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

## Validation evidence

- Clean locked install with npm 11; schema WASM validation and Prisma client generation passed.
- Formatting, ESLint (zero warnings), strict typecheck and optimized production build passed.
- **23 unit tests + 13 real PostgreSQL/API integration tests passed**, no skips in recorded run.
  Integration tests created/dropped their own database; they did not mutate preview inventory.
- **16 Playwright cases passed** across desktop and mobile against the optimized build:
  discovery, query/filter/reset, save/reload/remove, product/store, journal/404 and mobile menu/layout.
- `npm audit` reported **0 known vulnerabilities** at the recorded check. `effect` is pinned
  to patched 3.22.5 through an override; re-evaluate compatibility/advisories on upgrades.
- Documentation/link/scope validation and Git whitespace checks run before commit.
- Axe samples on home, marketplace and product detail passed with **no automated WCAG
  A/AA violations** at desktop/mobile viewports. This is not full manual WCAG certification.

## Restrictions and deviations

Sandbox outbound policy blocks Prisma's binary distribution host. Code generation/schema
validation use Prisma WASM paths; the local-only migration helper transactionally applies the
actual reviewed SQL. **Production `prisma migrate deploy` has not been exercised here.**
Local helper migration history is separate from Prisma history; never mix them silently.
Chromium was loaded with temporary runtime libraries for restricted-network browser testing;
those files and screenshots are outside Git. Use normal Playwright browser setup elsewhere.

Initial bounded offset pages (maximum page 100, limit 24), substring search and flat discovery
category families are deliberate first-increment reductions, not completed full-text search,
hierarchical 22-category administration or scale validation. No real product files exist.
Source maps/stack detail are withheld by the conservative telemetry policy pending privacy review.

## Still not implemented / launch blockers

Independent buyer/seller/staff authentication and MFA/RBAC; seller application/admin operations;
reviewed immutable listing editor/version workflows; private uploads/scanner/delivery; shopping
cart/orders/verified payments; immutable finance/commission/refund/payout/referral engines;
verified reviews/messages/support; editorial CMS/newsletter; browser offline cache; Sentry
external event/alert proof; Vercel deployment; provider/legal/policy/capacity/backup recovery/
regional performance/security sign-off. **Not ready for commercial launch.**

## Next increment

Implement and prove separate buyer/seller/staff authentication realms, email verification,
recovery, session revocation and server authorization with negative integration tests. Add
staff bootstrap/grants, then seller applications and catalog write/moderation flows. Resolve
D01–D06 before live payment/storage/payout/referral integration; do not infer business choices.
