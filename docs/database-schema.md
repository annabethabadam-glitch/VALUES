# Logical database schema

Status: target relational design. The first catalog subset now has an executable Prisma
schema and SQL migration in the repository; the remaining model below is proposed, not
implemented. Catalog subset: SellerAccount, Store, Category, Product. Identity migration adds
BuyerIdentity/BuyerSession/BuyerCredential/BuyerVerification, equivalent separate Seller and
Staff tables, StaffTwoFactor, AuthEmailTicket, AuthThrottle and append-only IdentityAudit.
These identities are not auto-linked to catalog SellerAccount profiles/stores by email.
Finance tables do not exist yet. See [progress](progress-tracker.md). PostgreSQL + Prisma.
UUID primary keys unless composite keys stated; mutable rows have UTC `created_at`,
`updated_at`, and revision where optimistic concurrency applies. Append-only records
have creation time only. Money: bigint minor units and ISO currency, serialized as strings
in APIs. Soft-delete catalog/accounts where lawful, never financial history.

## Implemented identity schema

Better Auth adapter IDs are UUID-generated strings (TEXT, not PostgreSQL uuid columns),
with separate per-realm unique emails and credential/session/verification lookup tables.
Session tokens are opaque, signed in host-only HttpOnly cookies and stored by the vetted
adapter; they are **not claimed hashed at rest**. Adapter reset/challenge identifiers are
hashed; our verification tickets store SHA-256 digests and atomically consume by realm/expiry.
TOTP secrets/recovery codes are library-encrypted with a realm-derived signing/encryption key.
StaffIdentity has active/role/grants/twoFactorEnabled; StaffSession has server-only MFA proof
and lastActiveAt to avoid upgrading pre-enrollment sessions. IdentityAudit denies row
UPDATE/DELETE through a PostgreSQL trigger (not protection against database superusers).
There is no public signup or staff deletion API. Super Admin-only invitation and authority
mutation services now exist; see [staff management](staff-management.md). The later table catalogue
is a target model, not an assertion that its proposed fields/tables already exist.

## Implemented staff management extension

Migration `202612010003_staff_management` adds `StaffIdentity.revision` (nonnegative) and
`StaffInvitation`: digest-only random bearer token, normalized exact email, role/grants,
issuer Restrict FK, expiry/accept/cancel timestamps and optimistic revision. Constraints
reject contradictory accepted/cancelled status and expiry before creation. A partial unique
index limits each email to one unconsumed/uncancelled invitation, including expired ones
until superseded. Inviter/created-time indexes support bounded management views.
`IdentityAudit.targetId/reason/changes` add opaque target, reason and authority snapshots/
counts; existing append-only trigger remains. Shared transaction advisory lock serializes
last-owner checks, authority edits, invitation accepts/cancellations and session revocations.
No database trigger is claimed to protect owner eligibility from privileged direct SQL.
Normal identity/MFA/session writes do not take this management lock.

## Core relationships

```mermaid
erDiagram
  BUYER_ACCOUNTS ||--|| BUYER_PROFILES : owns
  SELLER_ACCOUNTS ||--|| SELLER_PROFILES : owns
  STAFF_ACCOUNTS ||--o{ STAFF_ROLE_ASSIGNMENTS : holds
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : names
  SELLER_ACCOUNTS ||--o{ SELLER_APPLICATIONS : submits
  SELLER_ACCOUNTS ||--|| STORES : owns
  STORES ||--o{ PRODUCTS : publishes
  CATEGORIES ||--o{ PRODUCTS : classifies
  PRODUCTS ||--o{ PRODUCT_REVISIONS : versions
  PRODUCTS ||--o{ PRODUCT_VERSIONS : releases
  PRODUCT_VERSIONS ||--o{ PRODUCT_FILES : contains
  PRODUCT_REVISIONS ||--o{ LICENSE_OPTIONS : offers
  BUYER_ACCOUNTS ||--o{ ORDERS : places
  ORDERS ||--o{ SELLER_ORDERS : partitions
  SELLER_ORDERS ||--o{ ORDER_ITEMS : contains
  ORDER_ITEMS ||--o{ ENTITLEMENTS : grants
  ORDERS ||--o{ PAYMENTS : attempts
  PAYMENTS ||--o{ REFUNDS : reverses
  JOURNALS ||--|{ LEDGER_ENTRIES : balances
  LEDGER_ACCOUNTS ||--o{ LEDGER_ENTRIES : records
  BUYER_ACCOUNTS ||--o| REFERRALS : referred_buyer
  REFERRALS ||--o| REFERRAL_REWARDS : qualifies
```

## Identity / governance

| Tables | Columns and constraints |
| --- | --- |
| buyer_accounts, seller_accounts, staff_accounts | normalized_email UNIQUE per realm, status, verified_at, deleted_at; independent principals |
| buyer/seller/staff_credentials | respective account FK UNIQUE; vetted auth adapter representation, independent credential stores |
| buyer/seller/staff_sessions | respective account FK, unique hashed session reference, expires/revoked_at, permission_version; separate adapter tables |
| buyer/seller/staff_verifications | respective account FK, hashed token/purpose, expiry/consumed_at; independent one-use verification/reset scopes |
| buyer_profiles | buyer FK UNIQUE, display_name, country, preferences |
| seller_profiles | seller FK UNIQUE, full_name, country, restricted business/KYC references |
| admin_profiles | staff FK UNIQUE, display_name; no client-editable privilege flags |
| roles, permissions, role_permissions, staff_role_assignments | unique role/permission keys, composite join PKs and FKs; grantor/expiry; staff only |
| seller_applications | seller FK, status, business snapshot, agreement version FK, reviewer staff FK, reason; partial UNIQUE open application per seller |
| seller_application_events | application FK, actor, from/to status, reason; append-only |
| system_setting_versions | key/version UNIQUE pair, effective_at, typed validated payload, staff actor; no secrets |
| legal_documents, legal_document_versions, agreement_acceptances | unique slug/version; acceptance exact version FK, realm-specific principal, timestamp |
| audit_logs | exactly-one realm actor FK or system actor, action, resource snapshot/reference, request ID, redacted metadata; append-only |

No generic shared user record silently grants buyer/seller roles. Realm-specific foreign
keys and exactly-one checks apply to support/notifications/withdrawals/ledger ownership.
Polymorphic audit resource snapshots may lack FKs; money and entitlements must not rely
on unchecked textual owner IDs. Exact auth adapter fields follow the isolation spike.

## Catalog / files

| Tables | Columns and constraints |
| --- | --- |
| stores | seller FK UNIQUE, slug UNIQUE, name/description, public media/policies, status, deleted_at |
| collections, collection_products | store FK, slug UNIQUE per store; store/product composite ownership prevents cross-store membership |
| categories | parent self FK nullable, slug UNIQUE, copy/rank/active; service/trigger prevent cycles |
| products | store FK, category/subcategory FKs, slug UNIQUE, published_revision FK, lifecycle, deleted_at; validate descendant relationship |
| product_revisions | product FK, revision number UNIQUE per product, title/sanitized description, tags, compatibility/formats/dimensions/count, rights attestation, workflow/review timestamps; immutable once approved |
| product_images, product_previews | revision FK, safe public storage ref, dimensions/alt/sort, sanitized status; optional policy-approved video |
| license_versions | key/version UNIQUE, immutable rights/terms |
| license_options | revision FK, license_version FK, price_minor >=0, discount_minor nullable bounded by price, currency, sale window; free checkout deferred unless approved |
| product_versions | product FK, version label UNIQUE per product, changelog/release_at, immutable manifest |
| revision_versions | revision and version FKs; composite same-product constraints |
| product_files | version FK, opaque object_key UNIQUE, provider version ID, safe filename, bytes >0, MIME, SHA256, scan state/engine/time, retention state; no public master URL |
| upload_sessions | seller/product/revision FKs, opaque key UNIQUE, multipart ID, expected bytes/hash, expiry/state; scoped ownership validation |
| product_moderation_events | revision FK, staff FK, decision/reason; append-only |
| download_grants, download_events | entitlement/file/buyer FKs, expiry/outcome, redacted metadata; no full signed URL persistence |

Composite FK ensures published_revision belongs to the product. Revision/version mapping
cannot cross products; publication validates clean files. Ratings/review/download counts
are rebuildable projections, not editable seller facts. Grant issuance is not proof of a
completed download; label metrics accurately and use delivery logs where available.

## Commerce / financial ledger

| Tables | Columns and constraints |
| --- | --- |
| carts, cart_items | buyer FK UNIQUE cart; UNIQUE cart/product/license; quantity CHECK =1 initially; current price never authoritative |
| wishlists | buyer/product composite PK, both FKs |
| orders | buyer FK, public number UNIQUE, currency, total snapshots, state/paid_at; idempotency key UNIQUE per buyer + stored request hash |
| seller_orders | order/store FK pair UNIQUE; scoped subtotal/discount/tax/commission/earnings; unique composite ID/order/store for item FK |
| order_items | seller_order/order/store composite FK, product/revision/license/version FKs; immutable title/license/money/commission-rule snapshots; amount bounds |
| payments | order FK, provider/reference UNIQUE, provider/capture ID UNIQUE when present, expected/received minor amounts/currency, state; partial UNIQUE accepted payment per order |
| payment_webhooks | provider/event_id UNIQUE, digest, verification/processing states, retry/error metadata; restricted encrypted minimal payload with retention policy |
| refunds, refund_items, disputes | payment FK, provider reference UNIQUE, item allocations, amount/currency/state/reason; cumulative bounds checked under lock |
| commission_rule_versions | effective range/scope, basis points 0..10000, base/priority/rounding; reject ambiguous active overlap |
| ledger_accounts | purpose/currency, optional seller or buyer FK with ownership checks; partial unique owner/purpose/currency indexes |
| journals | business_key UNIQUE, type/currency, reference, reversal_of FK, posting time; immutable |
| ledger_entries | journal/account FKs, debit_minor/credit_minor; exactly one positive side; enforce same currency |
| balance_projections | account FK UNIQUE, cached debit/credit totals/version; rebuildable only from entries |
| withdrawals | exactly-one seller/buyer beneficiary FK, amount/currency/state, reservation journal FK UNIQUE; scoped idempotency key |
| payout_attempts | withdrawal FK, provider/reference UNIQUE, state, provider idempotency key; unknown/pending is not a new transfer |
| entitlements | item/buyer/product/license FKs, version policy snapshot, status/revocation; unique item/buyer grant consistent with parent buyer |
| outbox_events | event ID UNIQUE, aggregate/version/type, sanitized payload, availability/lease/delivery timestamps, attempts |
| processed_jobs | consumer/event ID composite PK, outcome/time |

Database enforcement: deferred constraint trigger balances each posted journal per
currency at commit; restricted posting function and runtime roles disallow journal/entry
UPDATE/DELETE. Prisma middleware alone is insufficient. Composite currency FKs or triggers
prevent mismatched account currencies. Refund totals, withdrawals and payment finalization
use row locks with explicit lock order and retry handling. Item allocations reconcile to
seller partitions and order totals; integer remainder distribution must be deterministic.

## Referrals / engagement / content

| Tables | Columns and constraints |
| --- | --- |
| referral_codes | buyer FK UNIQUE, normalized code UNIQUE, active |
| referral_visits | code FK, consent-aware random attribution hash, timestamps/expiry, minimized fraud signals |
| referrals | referrer buyer FK, referred buyer FK UNIQUE, attributed_at, visit/rule-version FKs; CHECK different buyers |
| buyer_first_qualifying_purchases | buyer FK PRIMARY KEY, order FK UNIQUE, eligibility snapshot/time; serialized under buyer lock |
| referral_rule_versions | effective/active, fixed or percentage, currency/minimum/cap/hold, attribution/eligibility/refund policy; immutable after use |
| referral_rewards | referral FK UNIQUE, referred buyer FK UNIQUE, qualifying order FK UNIQUE, rule version FK, amount/currency/state/hold, fraud reason and journals |
| referral_reward_events | reward FK, event/from/to state/reason, journal FK, actor; append-only release/reversal history |
| reviews | buyer/order item/product/store FKs, item UNIQUE, rating 1..5, body/moderation; verified ownership required |
| notifications | exactly-one realm recipient FK, type/template, safe payload/read_at |
| conversations, conversation_participants, messages | explicit realm participant FKs, order/ticket context, sanitized body; per-message scope enforcement |
| support_tickets, support_events | requester realm FK, staff assignee FK nullable, order/item FK nullable, status/priority/history |
| articles, article_versions, article_categories | slug UNIQUE, staff author FK, reviewed publication, canonical/metadata; immutable published revisions |
| newsletter_subscriptions | email hash UNIQUE, encrypted address, consent version/source, confirmed/unsubscribed_at |
| product_reports, copyright_cases | product/revision FK, requester, restricted evidence, state/decision/appeal history |

One reward per referred buyer is stricter than one per order. Refund/cancellation does
not automatically reset eligibility; re-qualification policy needs explicit approval.

## Index/migration strategy

FK indexes; `(store_id,status,created_at,id)` catalog/seller orders; `(buyer_id,created_at,id)`
orders/library; partial pending-review/reward/outbox indexes; GIN full-text and trigram
indexes measured with EXPLAIN. Cursor pagination with timestamp/ID tie breakers. Unique
provider, journal, eligibility and idempotency keys are integrity controls, not optimizations.

Approve relationships/policies → Prisma models plus SQL checks/triggers → disposable
PostgreSQL migration → FK/constraint/rollback/race tests → staged expand/contract rollout.
No production `db push`. Retain minimized immutable accounting/license evidence; anonymize
permitted PII under approved retention/erasure rules. No actual schema/migration exists yet.


## First implemented subset and deliberate limits

`prisma/schema.prisma` and `202612010001_catalog/migration.sql` implement only catalog
read foundations. SellerAccount is an unauthenticated ownership/lifecycle record, not an
implemented seller login. Product currently combines catalog metadata/approval timestamps;
there is no mutation endpoint and no claim of complete immutable moderation revisions.
Categories are flat discovery families in the isolated concept seed, not the full managed
22-category hierarchy. Expand to approved revision/license/version models before writing
real seller products or granting delivery entitlements. Bigint nonnegative prices, currency
shape, file count and publication timestamps are enforced in SQL as well as DTO rules.
