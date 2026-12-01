# Testing strategy

Latest script/docs increment: **83 unit + 40 disposable PostgreSQL integration = 123 Vitest
cases passed**, no skips; formatting/lint/typecheck passed. Thirty new CLI subprocess cases
check offline diagnostics, safe output, strict arguments, missing/unsafe environment inputs,
explicit TLS-mode syntax, no local dotenv loading, public-secret detection and hosted-auth/
commerce gates that flags cannot clear. Configured values are never called verified. No
browser or hosted-service rerun is claimed for this non-UI change. See
[service preparation](service-setup.md). Historical UI validation follows.

Status: latest four-login UI increment passed **53 unit + 40 real PostgreSQL integration
(93 Vitest cases)**, and **10/10 targeted desktop/mobile account-entry/authentication E2E
cases** on a cold optimized build, with no skips. New browser checks cover all four dedicated
forms, selected state, private headers/noindex, absence of public staff signup, light/dark
axe/viewport samples and actual Admin login via Super Admin screen remaining Admin with
team access denied. The complete 40-case browser suite was not rerun for this UI increment.
The previous staff increment passed all 38 then-existing E2E cases (127 automated cases total).
Formatting/lint/typecheck/build/docs checks passed. See [progress](progress-tracker.md).

Staff tests exercise real Better Auth sessions and PostgreSQL, not authorization mocks:
Super Admin/verified/MFA/recent-MFA boundaries, injected Admin grants, concurrent owner removal,
revision conflicts, revoke-all/self revoke/reactivation, invitation replay/expiry/issuer loss,
concurrent acceptance versus cancellation, digest-only tokens, recipient password hashing/
mandatory MFA, delivery-failure rollback/audit, bounded lists and HTTP CSRF/payload/admission/
production fail-closed. Browser owner and separate recipient contexts cover the full local
invitation/MFA workflow, privilege denial, session invalidation, cancellation/audit and
light/dark axe/viewport samples, alongside all prior identity/marketplace/draft regressions.

Integration suites create/drop isolated local DBs and temporary mail folders. Browser tests
require an explicitly isolated local development DB with no other eligible Super Admin for
the last-owner case; test identities/invitations are cleaned up, opaque audit actors retained.
No passwords, mail links or MFA keys are logged or committed. Automated checks do not replace
manual keyboard/screen-reader review or a security assessment. Production mail/security/
financial/cloud-storage suites below remain planned, not claimed covered. See
[progress](progress-tracker.md), [staff workflow](staff-management.md) and
[identity setup](identity-development.md).

## Current additional regression coverage

Unit: explicit production indexing gates and blocked origins, safe canonical paths,
script-safe JSON-LD, metadata bounds, actual blob-size validation, raster-only previews,
per-file/aggregate/count/format limits and corrupted draft records. Real database test:
sitemap projection excludes concepts/hidden stores and selects visible live product/store/
category routes. Browser tests verify both device themes, horizontal viewport fit and axe
samples across home/workspace/category/search/detail; actual file content survives IndexedDB
reload/restore and confirmed deletion removes saved records. Unsupported formats, active SVG
preview attempts and unavailable IndexedDB report failure, not successful cloud upload.
Preview metadata/robots/empty sitemap, parseable matching FAQ and generated social PNG checked.
There is no real crawler/indexing or AI-engine citation evidence. See [discoverability](discoverability.md).

## Layers

Vitest pure domain/policy/money/state tests; real PostgreSQL integration for migrations,
constraints/locks/rollback/outbox (not SQLite); provider sandbox/storage/email/Sentry adapter
contracts; Playwright journeys with separate realm browser contexts. Mocks stay in isolated
tests and never substitute for production behavior. No public payment-bypass/test endpoints.

## Required test matrix

| Area | Positive / negative / concurrency cases |
| --- | --- |
| Identity | Buyer/seller separate registration/verification/reset/session; same-email isolation; staff MFA; anti-enumeration, revocation, CSRF and brute-force limits |
| Authorization | Grants/revocation, forbidden privilege escalation, seller A/B read/update/delete/upload isolation, foreign buyer entitlement denied, last Super Admin protected |
| Seller | Apply/review/approve/activate/reject/suspend/deactivate with reason/audit; non-active seller cannot publish even with existing session |
| Catalog | Required metadata/rights, clean-file publication, revision immutability/resubmission, suspended listing visibility, taxonomy cycles |
| Upload | Multipart interruption/resume/retry/abort/expiry; cross-owner signature; bytes/hash/MIME mismatch; quota race; malware/zip bomb/encrypted archive/scan failure fail closed |
| Discovery | Published-only search/filter/sort/pagination, tied cursors, escaped malicious query, safe DTO, empty/loading/error |
| Checkout | Multi-seller totals, changed prices/removed items, wrong currency, same/conflicting idempotency, no client-authoritative amount |
| Payments | Success/failure/cancel/duplicate/out-of-order; bad signature/replay/unknown reference/wrong merchant/amount/currency; redirect cannot pay; duplicate captures cannot double fulfill |
| Atomic finance | Crash around inbox/outbox/commit; balance-at-commit and immutability; snapshots, no partial entitlement/reward; deterministic rounding; concurrent rows locked |
| Refund/chargeback | Partial/full/cumulative bounds, duplicate events, after payout/reward cashout, compensating journals, entitlement/reward policy and reconciliation |
| Payout | Settled/available/held/reserved, KYC/beneficiary rules, two concurrent withdrawals, provider timeout/unknown/duplicate success/failure-release, no double transfer |
| Referral | Self/duplicate/late/expired attribution, consent, min/cap/fixed/percentage, simultaneous first orders, unique buyer reward, hold/fraud review and release recheck |
| Referral reversal | Full/partial refund/cancel/chargeback, duplicate reversal, withdrawn reward deficit/history; reward never silently deducted from seller |
| Download | Own paid version/file, expiry/refund/takedown, foreign file injection, direct bucket denial, fresh grant/range retry, URL absent from logs/caches |
| Offline | Explicit public allowlist, quota/eviction/stale previews, no private API/signed URLs/master cache; no previous-account leakage on logout |
| Reviews/support | Verified unique review/aggregate, moderation, participant scope, privacy/rate limits |
| Monitoring | Fake-secret scrubbing across event/trace/breadcrumb/log, private source maps, release/environment, acknowledged alert/heartbeat loss |
| Recovery | DB PITR + master versions/checksums, manifest reconciliation, buyer download, idempotent DLQ replay, rollback and provider/ledger reconciliation |

## Performance / accessibility

Target measured p75 LCP ≤2s, INP ≤200ms, CLS ≤0.1. 20ms cached/local operations are not
full website-load guarantees. Establish representative device/network, volume/concurrency
and regions after D10, including Ibadan/Nigeria and launch markets. Measure homepage,
results/product, seller dashboard, library and checkout under cold/warm cache. Separate
Lighthouse lab results from field CWV; consent-reviewed RUM and Sentry guide regressions.
EXPLAIN/query counts, N+1, image/JS/script budgets and load capacity measured before launch.

WCAG 2.2 AA: axe plus manual keyboard/screen reader/zoom/contrast/focus/dialog/form/error/
mobile target checks. Automated accessibility tests alone do not prove conformance.

## CI / acceptance evidence

Authored CI workflows run docs, lint/type/unit/integration/build and critical Playwright
checks. Hosted execution and branch protection remain unverified. Broader external security/
load/recovery acceptance remains planned, not delivered.
Explicit financial/access/eligibility branch cases matter more than raw coverage percentage.
Real sandbox or permitted live evidence is necessary to claim integration success.

Story evidence includes command, environment, revision, outcome, reviewer and safe artifacts.
Hosted CI, payment/storage/Sentry/Vercel remain unverified until actual runs. No critical
flaky test is silently skipped; no unresolved critical/high security finding at launch.
