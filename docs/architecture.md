# System architecture document

Status: first catalog increment implemented; remaining architecture is the target design. Decisions: [overview](project-overview.md).

Implemented: Next.js/React/TypeScript/Tailwind/Radix UI, Prisma 7 PostgreSQL adapter, catalog services and read-only APIs, public pages and local saved preferences. Sentry hooks coded but external delivery unverified. Technical SEO/JSON-LD, native device themes and local-only creator drafts (validated browser IndexedDB blobs) are implemented. Better Auth separate buyer/seller/staff instances, local email verification/recovery, revocable DB sessions and staff MFA/RBAC guards are implemented as a development foundation. A separate staff application module implements controlled
Super Admin invitations, current transactional authority, recent MFA, revision conflicts,
serialized owner protection, session revocation and audit. Local filesystem invitation mail
is not a production outbox (see [staff module](staff-management.md)). Production mail/auth delivery, finance/private cloud storage/jobs remain unavailable. See [progress](progress-tracker.md).

## Stack and tradeoffs

A modular monolith: one Next.js application and PostgreSQL source of truth. External
file/job execution is an execution boundary for large/untrusted workloads, not a reason
to split every domain into microservices.

| Layer | Proposed choice | Validation / rationale |
| --- | --- | --- |
| Web | Next.js App Router, React, strict TypeScript | Server Components for discovery, small client islands |
| UI | Tailwind CSS, shadcn/ui, self-hosted Manrope/Inter | Accessible primitives, original brand components |
| Services | Route Handlers/Server Actions → application services | Business logic and authorization outside presentation |
| Data | PostgreSQL, Prisma; Neon proposed | Transactions, constraints, pooled runtime/direct migration connections |
| Identity | Better Auth with separate buyer/seller/staff instances | Prove credential/session/reset/MFA isolation in Sprint 0 |
| Storage | Private AWS S3 quarantine/master + public sanitized derivatives | D05 approval; multipart, checksums, versions and retention |
| Background | Transactional outbox → SQS → external ECS Fargate worker | At-least-once retries, bounded scanning and scheduled jobs outside Vercel |
| Search | PostgreSQL full-text + trigram indexes | Dedicated search only after measured need |
| Rate limits | Managed Redis atomic counters | Security-critical paths fail closed on limiter failure |
| Monitoring | Sentry, structured logs and append-only audit | Redaction, correlation IDs, release-aware alerts |
| Delivery | Vercel/CDN; file bodies directly from object storage | Application never proxies large files |
| Tests | Vitest, Playwright, real PostgreSQL integration | Race, lifecycle and access invariants |

Select exact compatible supported dependency versions and lockfile at approved scaffold
step after advisory checks. Proposed vendors, budgets and regions still require approval.

## Deployment boundaries

```mermaid
flowchart TD
  Browser[Buyer / seller / staff browser] --> Web[Vercel Next.js and CDN]
  Web --> Policy[Realm authentication and authorization]
  Policy --> Services[Domain services]
  Services --> DB[(PostgreSQL + ledger + outbox)]
  Services --> Redis[(Rate limits / optional public cache)]
  Services --> Gateway[Approved payment / payout provider]
  Gateway --> Hook[Verified webhook ingress]
  Hook --> Services
  Browser -->|scoped direct multipart upload| Quarantine[Private quarantine]
  DB --> Dispatcher[External scheduled outbox dispatcher]
  Dispatcher --> Queue[SQS and dead-letter queue]
  Queue --> Worker[External scanning / email / finance jobs]
  Worker --> DB
  Worker --> Quarantine
  Worker --> Masters[Private versioned masters]
  Worker --> Previews[Public sanitized previews]
  Services -->|entitlement check then signed URL| Browser
  Browser -->|expiring GET| Masters
  Web --> Sentry[Scrubbed Sentry telemetry]
  Worker --> Sentry
```

Dispatcher is an external scheduled/container task with a least-privilege database role.
It claims outbox rows with leases, publishes stable event IDs and marks delivery. A crash
between publish and marking may duplicate a message: every consumer is idempotent.
Use DLQ alerts and replay with original business keys. Scheduled external tasks perform
reward releases and reconciliation; no request-bound long-running scans or in-memory timers.

## Module boundaries

| Module | Owns and exposes |
| --- | --- |
| identity / authorization | Independent realm credentials/sessions; roles/grants; requireRealm/requirePermission; revocation |
| accounts | Buyer/seller/staff profiles, seller application lifecycle; apply/review/suspend |
| stores | Own storefront customization, collections and public-safe store projection |
| catalog | Dynamic taxonomy, immutable listing revisions/licenses; submit/moderate/publish |
| files | Upload sessions, scans, manifests, versions, entitlements and download grants |
| discovery | Published-only search, categories, curated collections and wishlist |
| cart / orders | Own cart; server repricing; parent order, seller partitions and immutable item snapshots |
| payments | Provider adapter, durable verified webhook inbox, attempts, refunds and reconciliation |
| finance | Effective commission rules, balanced journals, available/reserved funds and payouts |
| referrals | Consent-aware attribution, first-purchase eligibility, holds, releases and reversals |
| reviews | Verified-purchase reviews, aggregates, reports and moderation |
| engagement | Notifications, scoped messages/tickets, transactional email outbox |
| content | Reviewed articles, policy versions, SEO and newsletter consent |
| administration | Scoped operational workflows and reporting through owner services |
| audit / settings | Append-only privileged actions and effective-dated validated settings |

Dependencies: UI → transport validation → policy → application service → repositories/
adapters. No cross-module database-internal imports. Cross-module atomic workflows use
exposed operations with a shared unit-of-work transaction client, not nested commits.
Server-only services cannot enter browser bundles. Public DTOs explicitly whitelist fields.

## Identity boundaries

Buyer and seller are different principals even with the same email; no role toggle grants
cross-realm access. Staff is a third realm with Super Admin/Admin roles. Distinct credential,
verification, reset and session tables; cookies and route audiences differ. Staff MFA is
mandatory. Session checks include realm, status, expiry and current permission version;
suspension/revocation takes effect server-side. A creator who buys must register separately.

## Critical workflows

### Sellers and listings

Seller: Pending → Under Review → Approved → Active; Rejected/Suspended/Deactivated exits
have reasons and history. Activation requires approved identity/payout/agreement prerequisites.
Listing revision: Draft → Submitted → Under Review → Approved → Published; supports
Rejected/Suspended/Archived. Only active sellers publish approved clean-file revisions.
Editing live content creates another revision for review; suspension can hide listings
without deleting historical orders. Files: upload → quarantine → integrity/type/archive
checks → scan → immutable master version → moderation → publication.

### Checkout and payment finalization

1. Authenticate buyer, load cart and validate live eligibility/prices/licenses server-side.
2. Transactionally snapshot price/discount/tax/license/commission rule, create parent order
   and seller partitions. Enforce one currency; scope idempotency key to actor and payload hash.
3. Initiate provider attempt outside DB transaction using stable reference. Timeout does
   not authorize a second charge; retry/lookup the durable attempt.
4. Webhook ingress verifies signature on raw bytes and provider replay rules; insert durable
   inbox `(provider,event_id)` uniquely before acknowledging receipt.
5. Processing verifies merchant, provider reference, captured amount/currency and order;
   server lookup as required by the provider contract. Mismatch enters review, never unlocks.
6. Lock relevant order/payment/buyer eligibility rows; validate transition; post balanced
   payment/commission journals; mark paid; grant entitlements; qualify at most one first-order
   reward; append outbox events in one transaction.
7. Business keys prevent duplicate fulfillment even when different events describe one capture.
   Additional captures enter reconciliation/refund review. Browser redirects only display state.
8. Reconcile provider captures/settlement/ledger. Refunds/chargebacks create compensating
   journals, entitlement policy changes and referral reversals, never history rewrites.

External provider calls are not atomic with PostgreSQL. Durable intents, idempotent references,
retry states and reconciliation close that gap. Never hold DB transactions across network calls.

### Financial and referral invariants

Money is integer minor units with explicit currency/exponent. Percentage rules use integer
basis points and approved rounding. No silent FX or cross-currency journals. Snapshot
commission rules at purchase; no hardcoded rates. Account types include provider clearing,
seller pending/available/reserved liabilities, tax liabilities, platform revenue, referral
marketing expense, buyer reward liability and refund/chargeback clearing.

Journals balance debits/credits per currency, are immutable, and corrections link reversals.
Referral expense never silently reduces seller earnings. Qualification locks buyer first-purchase
and attribution records; unique buyer/referral/order constraints prevent multiple rewards.
Release rechecks refunds, chargebacks, fraud and hold expiry. Already-withdrawn reward
reversal creates a recoverable deficit/hold. Partial refund policy must be approved first.

Payout request atomically reserves settled available funds with unique idempotency key.
Provider pending/unknown status is not retried as a new transfer. Verified success settles
reservation; verified failure journals release. Negative balances block future withdrawals
under approved recovery policy. Custody/payout design depends on legal/provider approval.

## Nonfunctional design

Public Server Components/cache tags; private pages and downloads `no-store`. Cursor pagination,
indexed queries and explicit cache invalidation. Security revocation never depends on public
caches. Public-only browser offline metadata; no sensitive tokens in ordinary storage.
WCAG 2.2 AA target; constrained mobile/regional tests. Target measured p75 LCP ≤2 s,
INP ≤200 ms, CLS ≤0.1; 20 ms is not a full-site load guarantee.

Proposed database RPO ≤15 minutes, RTO ≤4 hours; master-backup RPO ≤24 hours. Approve budget
and prove restoration before treating these as service commitments. Global operation requires
country-specific legal, tax, residency, provider and support review.
