# Testing strategy

Status: 39 unit, 14 real PostgreSQL/API integration and 28 desktop/mobile E2E cases
passed for the latest glass/discovery/local-draft increment (81 total). Formatting/lint/typecheck/build and audit also passed.
Full financial/auth/storage suites below remain planned, not claimed covered.
Integration tests explicitly skip without a suitable local DB; recorded run had no skips.
See [progress](progress-tracker.md) for scope and environment limitations.

## Account-entry follow-up

Four new desktop/mobile cases verify buyer/seller links in login and sign-up, selected
state after reload, keeping account type when switching modes, no credential inputs,
private noindex metadata, viewport fit and light/dark axe samples. These four plus the
16 catalog regression cases passed on the account-entry production build. The full
32-case E2E suite is authored; the 12 glass-workspace cases were last verified in the
preceding increment. Unit/integration suite remains 53 passing cases for this update.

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

Today: docs checks only. After scaffold: lint/type/unit/build per change, PostgreSQL and
critical Playwright per PR, broader security/browser/load/recovery on release/schedule.
Explicit financial/access/eligibility branch cases matter more than raw coverage percentage.
Real sandbox or permitted live evidence is necessary to claim integration success.

Story evidence includes command, environment, revision, outcome, reviewer and safe artifacts.
Hosted CI, payment/storage/Sentry/Vercel remain unverified until actual runs. No critical
flaky test is silently skipped; no unresolved critical/high security finding at launch.
