# Sprint 0 backlog

Status: **incremental implementation authorized and started**. First catalog/toolchain
slice delivered; formal sprint capacity and commercial choices remain unresolved. Two weeks proposed;
capacity unknown. Refine/estimate before committing all items to one sprint.

Goal: resolve architecture/commercial uncertainty and establish reproducible secure development.

| Item / story | Acceptance evidence | State |
| --- | --- | --- |
| S0-01 / V-001 Audit | Baseline repository/branch, specification gaps, risks and decision register | Prepared |
| S0-02 / V-001 References/design | Public-source notes, original adaptation, tokens/components/content wireframe and review limits | Prepared; approval pending |
| S0-03 / V-001 Architecture/PRD/database/modules | Cross-linked logical schema, financial/access/lifecycle invariants | Prepared; approval pending |
| S0-04 / V-001 Commercial refinement | D01–D10 decisions and provider/legal owners, including market/entity/payment/currency/reward/storage/payout | Blocked on owner |
| S0-05 / V-003 Auth spike | Same-email independent credentials/sessions/reset/verification, staff MFA, revocation, preview-origin tests | Local Better Auth realm/session/reset/MFA spike implemented/tested; production mail/review pending |
| S0-06 / V-004 Gateway/payout spike | Current provider docs/underwriting matrix; sandbox capture/refund/idempotency, actual payout eligibility evidence | Not started; D01/D02/D06 |
| S0-07 / V-005 Storage/worker spike | Private denial, scoped multipart/resume/expiry, bounded scan/signing/restore and cost envelope | Not started; D05/infrastructure approval |
| S0-08 / V-002 Scaffold/test toolchain | Supported Node/Next/Prisma/auth, lockfile, strict TS/lint/format, Vitest/Playwright/PostgreSQL baseline and CI | Scaffold/quality checks and local identity compatibility implemented; hosted CI pending |
| S0-09 / V-002 Sentry | Staging scrubbed browser/server/worker events, private source maps/release and acknowledged alert | SDK/privacy hooks coded; external projects/events/alerts pending |
| S0-10 / V-002 Vercel | Owner-selected project/team, isolated preview variables, real preview build/smoke; no automatic production | Not started; approval/scaffold |
| S0-11 / V-001 UX review | Search/product/store/checkout/library/editor/moderation wireframes reviewed with representative users | Public UI implemented; user research/remaining workspace wireframes pending |
| S0-12 / V-001 Sprint 1 refinement | Sized identity stories/negative cases, dependencies, capacity commitment and demo plan | Not started |

## Delivered additional owner-requested slice

Glass/device-theme/discovery + local product preparation: dedicated categories, prominent
search, technical SEO/answers/structured data and real IndexedDB draft blobs. Preview
indexing remains disabled. Cloud upload/moderation/auth stories are not marked complete.
Current regression evidence is maintained in [progress](progress-tracker.md).

## Identity foundation delivered

Verified development buyer/seller signup and login, one-use email links, recovery/revocation,
staff-only provisioned login, mandatory TOTP/recovery codes, current-role/grant checks,
per-session MFA assurance, 15-minute staff idle expiry and controlled stdin first-owner
bootstrap. No default privileged users. Emails are local operator-delivered artifacts only.
Staff administration delivered next: local private invitations, recipient-owned passwords,
Super Admin-only authority/status management, recent-MFA verification, immediate session
revocation, revisions, atomic management audit and concurrent last-owner protection.
Admin cannot delegate staff/security grants. See [staff workflow](staff-management.md).
Next work: seller applications and approved store ownership; production mail/recovery/
security acceptance remain open. See [setup](identity-development.md).

## Owner questions for review

1. Legal entity country and first buyer/seller markets?
2. Gateway to evaluate after eligibility checks, and one launch currency?
3. Fixed referral reward or percentage; amount/minimum/cap/hold/attribution/refund terms?
4. Approve S3 baseline or another private S3-compatible provider; limits/region/budget?
5. Scheduled settlement/hold/staff-reviewed payouts; cadence/threshold/reserve/fees?
6. Approve separate auth realms, proposed infrastructure and original design direction?

Prepared is not Accepted. No feature/provider is complete based on a mock or installed SDK.

## Services-first preparation

Owner-stated UK registration and public-launch/Vercel-address preference are recorded.
Deployment is held after the owner selected services first; budget/email/provider/market
policy remain unresolved. Offline redacted deployment diagnostics and tested fail-closed
release gates are implemented. This is preparation, not accepted external infrastructure or
a completed auth/email integration. See [service setup](service-setup.md).
