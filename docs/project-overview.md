# VALUES — project overview and review packet

Status: **Incremental implementation authorized; business/provider decisions pending.** Updated 2026-12-01.

A first full-stack catalog increment is implemented. See [current evidence and limitations](progress-tracker.md) and the repository README. The original planning baseline below remains the proposed target, not a claim that all services are complete.

VALUES is an independent multi-vendor marketplace for digital products, creative assets
and downloadable resources. Shopify and Etsy are UX references, not integrations.
Tagline: **Discover. Create. Exchange.**

## Current delivery

The initial repository contained only a README. This change advances it to a working
read-only catalog and original public frontend. The later owner-requested glass/device-theme/discovery update adds technical SEO and a
real local-only file/draft preparation workspace. Authenticated cloud upload, commercial
and financial workflows remain pending. The detailed evidence is in the progress tracker.

See [discoverability operations](discoverability.md) for SEO/AEO/GEO gates and limits.

The next identity foundation is implemented locally: independent Better Auth realms,
verified registration/recovery, staff MFA and server grant checks. Real email delivery,
production authentication release and seller operational management remain pending.
Controlled local staff management is now implemented; see the staff increment below.
See [identity setup](identity-development.md). No privileged defaults are provisioned.

## Recommended baseline

Next.js App Router, React, strict TypeScript, Tailwind CSS and shadcn/ui; PostgreSQL with
Prisma; modular monolith deployed on Vercel. Independent buyer/seller/staff authentication
realms; Super Admin and Admin are staff roles. Private S3-compatible storage, direct
multipart uploads, quarantine/scanning and entitlement-checked expiring downloads.
Immutable double-entry ledger, verified payment webhooks, transactional outbox and
retry-safe external jobs. Sentry from the first application scaffold; Vitest, Playwright
and real PostgreSQL integration tests.

## Decisions requiring approval

Examples below are proposals, not active business settings. No commission/reward rate is selected.

| ID | Decision / recommendation | Evidence or approval needed | Blocks |
| --- | --- | --- | --- |
| D01 | Owner states United Kingdom registration; exact buyer/seller markets and merchant-of-record responsibility unresolved | Registration not independently verified; exact exclusion list/scope, legal and accounting review still required | Payments, taxes, contracts |
| D02 | Evaluate eligible UK digital-marketplace payment and seller-payout providers; no gateway selected | Written marketplace/digital-goods underwriting, country/currency/KYC/settlement/split/payout/refund eligibility and sandbox evidence | Checkout integration |
| D03 | One charge/accounting currency at launch; multi-currency later | Owner chooses supported currency after D01/D02; tax-inclusive/exclusive pricing, fee ownership, FX and rounding policy | Pricing and checkout |
| D04 | Configurable fixed first-qualifying-purchase referral reward; programme disabled until approved | Amount/currency, minimum, cap, attribution model/window, hold, expiry, refund rules and cashout threshold | Referral activation |
| D05 | AWS S3 private versioned buckets as baseline; compare R2 for egress economics | Region/residency, file types/size/count, transfer/storage limits, budget and recovery proof | Upload/delivery |
| D06 | Ledger-backed scheduled seller payouts after settlement, refund hold and KYC; initially staff reviewed | Legal ability to hold/pay funds, provider support, cadence, threshold, reserve, fees, liability and negative-balance recovery | Seller finance |
| D07 | Better Auth separate realm instances, database sessions; Neon PostgreSQL proposed | Local same-email/session/reset/MFA isolation proven; real delivery, hosting region and budget approval remain pending | Authentication scaffold |
| D08 | Ready-made single-quantity digital items; versioned personal/commercial licenses | Terms, seats, update entitlement, external template-link policy, copyright and lawful refunds | Product contracts |
| D09 | Select email provider and support operating model | Sender domain, support SLA, dispute/abuse owners | Verification/notifications |
| D10 | Capacity and operational targets | Sellers/SKUs/orders/concurrency/egress, monthly budget and team capacity; approve RPO/RTO | Sizing/forecast |

Commission rules must be effective-dated, configurable and snapshotted at purchase.
Referral rewards are platform marketing expenses, not hidden deductions from sellers.
Define processing fees, discount funding, taxes, partial refunds, reserves and chargeback
liability before implementing calculations. A provider accepting cards does not establish
marketplace custody or payout eligibility; revise the model if custody is not permitted.

## Review gates

1. Owner approves or amends architecture, separate account boundaries, design and scope.
2. Resolve D01–D06 with commercial/provider/legal evidence.
3. Complete Sprint 0 technical spikes and infrastructure approvals.
4. Implement one tested vertical slice at a time, with updated documentation and review.
5. Commercial launch requires every PRD acceptance gate, not merely a deployed website.

## Documentation index

- [architecture.md](architecture.md): stack, module ownership, transactions and recovery.
- [product-requirements.md](product-requirements.md): full scope and release acceptance.
- [database-schema.md](database-schema.md): logical schema, relationships and invariants.
- [api-documentation.md](api-documentation.md): proposed contracts, none implemented.
- [code-standards.md](code-standards.md): folder structure and engineering workflow.
- [ui-rules.md](ui-rules.md): brand tokens, components and wireframe direction.
- [security-guidelines.md](security-guidelines.md): permission matrix and threat controls.
- [storage-architecture.md](storage-architecture.md): hybrid storage and recovery.
- [testing-strategy.md](testing-strategy.md): critical test matrix and evidence policy.
- [deployment-guide.md](deployment-guide.md): environments and release runbook.
- [build-plan.md](build-plan.md): dependency-aware sprint roadmap.
- [progress-tracker.md](progress-tracker.md): evidence-based completion status.
- [sprint-backlog.md](sprint-backlog.md): Sprint 0 stories and acceptance.
- [product-backlog.md](product-backlog.md): prioritized user stories.
- [sentry-configuration.md](sentry-configuration.md): telemetry, privacy and alerts.
- [reference-research.md](reference-research.md): reviewed sources and adaptations.

## Risk register

| Risk | Response / accountable role |
| --- | --- |
| Entity/gateway cannot support digital marketplace payouts | Owner: underwriting confirmation before checkout |
| VAT/GST, consumer rights, sanctions, privacy or custody obligations missed | Legal/accounting: country-specific review, evidence and retention policy |
| Cross-realm/cross-seller data access | Engineering: scoped repositories and adversarial integration tests |
| Duplicate/out-of-order events or retries create double credits | Engineering: unique business keys, row locking, immutable journals and reconciliation |
| Malicious archives or copyright abuse | Trust/safety: quarantine, bounded scanning, moderation, takedown/appeal |
| Large-file scanning/egress exceeds budget or serverless limits | Operations: quotas, direct transfers, external worker and spend alerts |
| Chargeback after seller/reward withdrawal | Finance: holds, reserves, reversal and recovery rules |
| Lifetime-download promises conflict with takedown/deletion | Product/legal: explicit version entitlement and retention policy |
| Roadmap exceeds unknown capacity | Product: estimate after refinement; sprint sequence is not a guaranteed date |

## Controlled staff development increment

Super Admin-only local staff invitations, recipient-owned passwords/MFA, role/grant/status
changes, immediate session revocation, recent-MFA checks, transactional last-owner protection
and append-only audit now work. No default privileged accounts are provisioned and no public
staff signup exists. Production/Vercel auth remains closed pending real email, recovery and
security review. Seller approval is next, not delivered. See [staff management](staff-management.md).

## Latest owner deployment decisions

Public launch is the target; a Vercel-provided website address is preferred. After requesting
deployment the owner chose services first, so deployment/project creation is held. Budget
and email sender/provider are unconfirmed. UK registration is owner-stated. Requested
country exclusions are recorded without expanding the ambiguous “Arabic countries” label
or choosing buyer/seller/browsing scope. No country restrictions are active. See the
[service setup and offline readiness checker](service-setup.md).
