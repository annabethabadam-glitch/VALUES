# API documentation — proposed contracts

**Implemented:** GET `/api/v1/products`, `/api/v1/categories`, `/api/v1/health`.
Development identity endpoints under `/api/auth/{buyer|seller|staff}` and protected
`GET /api/private/{buyer|seller|staff}/me` now exist. The proposed `/api/v1` auth/commerce
contracts below are future contracts, not aliases. Controlled staff administration is now
implemented under `/api/staff`; see [staff routes and workflow](staff-management.md) for
its exact request/response contracts. No payment/download/seller-moderation writes exist.
See [identity routes and setup](identity-development.md).
The four login UI sections do not create four API realms: `/admin/login` and
`/super-admin/login` both use `/api/auth/staff/*`. No requested role is posted or assigned.
Unknown API realms such as `admin`/`super-admin` remain rejected; public staff signup is not
introduced. All permissions still come from the current staff database role/grants/MFA.
Server Actions must call the same services/policies.

Current product query: `q`, `category`, `sort` (curated/newest/price-asc/price-desc), `format`,
`maxPrice` (integer minor units), `page` (1–100), `limit` (1–24), and optional comma-separated
UUID `ids` (up to 24). Returns `{data,page:{number,total,pages},preview}`. Categories return
`{data}`. Liveness returns `{status,service,commerce:"disabled"}`, not DB readiness.
Current lists use bounded offset pages, not the future cursor contract. Invalid query
returns 400; unavailable database returns 503 without fallback inventory or private errors.

## Conventions

Technical discovery routes are implemented separately: `/robots.txt`, `/sitemap.xml`,
`/opengraph-image` (PNG) and `/llms.txt` (plain text, experimental). They contain public
information only and use launch indexing gates. The creator preparation form at
`/seller/products/new` writes to the browser IndexedDB, **not an upload API**. No server
receives attached files or metadata. See [discoverability](discoverability.md).

Base `/api/v1`; JSON except raw webhooks/direct object uploads. Realm-specific HttpOnly
secure session cookies. Validate with Zod; reject caller-supplied privilege/status/owner
fields. Unsafe cookie-authenticated writes require CSRF/origin checks. Webhooks use provider
signatures, not browser CSRF tokens. Private responses `no-store`.

Success: `{ "data": ..., "requestId": "..." }`; list adds
`page: { nextCursor, hasMore }`, default 24/max 100, validated opaque cursor.
Error: `{ "error": { "code": "...", "message": "...", "fields": {} }, "requestId": "..." }`.
400 invalid input; 401 unauthenticated; 403 wrong realm/grant; 404 missing or concealed
foreign resource; 409 state/idempotency conflict; 422 business ineligibility; 429 limit;
503 unavailable dependency. Never return SQL, stack traces or private provider details.

Money: `{ "amountMinor": "12500", "currency": "<approved ISO code>" }`; server computes
amounts. UTC ISO dates. `Idempotency-Key` required for checkout/refund/payout/reward cashout;
actor/operation scoped with canonical payload hash: same request returns same result,
different payload conflicts. Retention covers approved provider retry/dispute windows.

## Proposed endpoints

| Method / route | Access | Contract |
| --- | --- | --- |
| POST `/buyer/auth/register` | anonymous limited | Independent buyer identity, verification, optional attribution token |
| POST `/seller/auth/register` | anonymous limited | Name/email/password/store/country/business/agreement; no buyer privileges |
| `/buyer/auth/*`, `/seller/auth/*`, `/staff/auth/*` | realm-specific | Adapter login/logout/verify/reset/session; no public staff registration |
| GET `/products`, `/products/:slug`, `/categories`, `/stores/:slug` | public | Published safe projections, filters/sort/pagination |
| GET/POST `/buyer/cart/items` | buyer | Own cart/add product+license, no authoritative client prices |
| DELETE `/buyer/cart/items/:id` | owning buyer | Remove own item |
| GET `/buyer/wishlist` | buyer | Own saved products |
| PUT/DELETE `/buyer/wishlist/:productId` | buyer | Save/remove |
| POST `/buyer/checkout` | buyer + idempotency | Reprice, snapshot order, initiate provider attempt |
| GET `/buyer/orders`, `/buyer/orders/:id` | owning buyer | History and authoritative payment/delivery state |
| POST `/webhooks/payments/:provider` | signed provider | Raw-body verification, durable inbox and deduplication |
| GET `/buyer/library` | buyer | Own entitlements and eligible versions |
| POST `/buyer/entitlements/:id/downloads` | entitled buyer | File match/eligibility, expiring URL, `no-store` |
| POST `/buyer/orders/:id/refund-requests` | owning buyer | Item/reason request; not immediate refund approval |
| GET `/buyer/referrals`, `/buyer/referral-rewards` | buyer | Own code/history/state; minimize referred-buyer PII |
| POST `/buyer/rewards/withdrawals` | eligible buyer + idempotency | Reserve available rewards; disabled pending D04/D06 |
| POST `/buyer/reviews` | verified buyer | One eligible item review, moderation/rate limits |
| GET/PATCH `/seller/store` | owning seller | Safe editable public fields |
| GET/POST `/seller/products` | seller | Own catalog/draft creation |
| PATCH `/seller/products/:id` | owning seller | Draft changes or new reviewable revision |
| POST `/seller/products/:id/submit` | active owning seller | Rights/metadata/clean-file validation, no auto-publish |
| POST `/seller/uploads` | owning seller | Quota/type/size and multipart session |
| POST `/seller/uploads/:id/parts` | owner | Scoped part signatures, no arbitrary object keys |
| POST `/seller/uploads/:id/complete` | owner | Verify object/checksum, queue scan; not publish |
| DELETE `/seller/uploads/:id` | owner | Abort incomplete upload |
| GET `/seller/orders`, `/seller/earnings` | seller | Own partitions and ledger-derived totals |
| POST `/seller/withdrawals` | eligible seller + idempotency | Atomic reserve; no client beneficiary substitution |
| GET `/staff/seller-applications`, `/staff/moderation/products` | named grant | Scoped paginated queues |
| POST `/staff/seller-applications/:id/decision` | sellers.review | Audited reasoned transition |
| POST `/staff/products/:id/decision` | products.moderate | Audited revision decision |
| PUT `/staff/grants/:id` | Super Admin + step-up | Authorized delegation/revocation; audit |
| POST `/staff/refunds` | finance.refund + idempotency | Bounded item allocations, durable provider intent |
| POST `/staff/withdrawals/:id/approve` | finance.payout + step-up | KYC/reserve/dual-control policy |
| PUT `/staff/settings/:key` | key-specific Super Admin grant | Effective-dated validation; no secrets |
| GET `/staff/audit` | audit.read | Authorized redacted history |
| GET/POST `/buyer/support`, `/seller/support` | respective realm | Own scoped tickets/conversations |
| POST `/newsletter/subscriptions` | public limited | Versioned consent, double opt-in/unsubscribe |

## Critical contract examples

Checkout request `{ "cartRevision": 3 }`; server loads authoritative cart, price, currency
and seller. Response includes `orderId`, `status: "awaiting_payment"`, approved provider
`checkoutUrl`, `expiresAt`. Validate redirect host. Browser polls its order after return;
`?success=true` can never establish payment.

Download request `{ "fileId": "<entitled file>" }`; after ownership checks return `url`,
`expiresAt`, safe `filename`, `bytes`, `sha256`. URL is an ephemeral bearer capability:
no analytics/referrer/log/cache persistence. Issued links remain usable until expiry unless
provider revocation is available; no promise of DRM after download.

Webhook invalid signature → provider-appropriate failure, never enqueue. Durable inbox
failure → retriable non-2xx. Valid duplicate → acknowledge without duplication. Accepted
inbox but processing failure → worker retry/DLQ/alert. Unknown order or amount/currency/
merchant mismatch → quarantine/review, no credit/entitlement. Provider-specific response,
replay and event-order behavior must be tested against current documentation.
