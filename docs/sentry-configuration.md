# Sentry configuration plan

Status: SDK 11.21.0 installed with browser/server/edge hooks and error boundaries.
Disabled unless DSNs are supplied; no project/DSN ingestion, source-map or alert delivery
has been tested. SDK 11 build wrapper is imported from `@sentry/nextjs/config`.
The current event allowlist drops request/user/context/breadcrumb/log/tag containers and
exception details including stack context/locals. This intentionally sacrifices diagnostic
detail until a dedicated privacy review; source-map symbolication is not claimed.

Use official `@sentry/nextjs` SDK and supported framework instrumentation/error boundaries;
validate compatibility when installing. Cover browser, server, edge if used, and external
workers. Separate approved development/staging/production projects or environment/access
boundaries; previews use sanitized staging data, never production secrets.

## Identity privacy boundary

Authentication handlers never log passwords, mail links, cookie tokens, MFA setup keys or
recovery codes. The Better Auth logger is disabled; external telemetry is off. Operational
identity events use a separate append-only DB audit with realm/opaque actor/event/time only.
Mail files remain ignored private local development artifacts, not Sentry context. Existing
conservative Sentry scrubbing remains unchanged; real ingestion/alerts still need validation.

## Variable inventory — names only

`NEXT_PUBLIC_SENTRY_DSN` public ingestion identifier (not administration credential),
`SENTRY_DSN` for server/worker as appropriate, `SENTRY_AUTH_TOKEN` build-only scoped source-map
credential, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_RELEASE` (immutable Git SHA),
`SENTRY_ENVIRONMENT` allowlisted environment mapping. Store values in protected configuration,
not chat or repository. Private source maps must not remain publicly downloadable.

## Coverage/privacy

Capture browser/backend/API/DB faults; upload/scan/download, payment/reconciliation/outbox,
referral/reversal/job failures. Expected validation/denial uses aggregate codes/logs, not
excessive exception noise. Correlate redacted request/job IDs and release/environment.

SDK 11 no longer accepts the older `sendDefaultPii` flag; enforce a strict event allowlist.
The future tracing policy must also scrub transaction and breadcrumb
hooks plus worker/log adapters. Remove cookies/auth/CSRF headers, passwords/reset tokens,
payment details, unnecessary email/address/IP, request bodies, webhook payloads, signed URLs,
query strings, original private filenames and file bytes. Disable Session Replay initially.
Hashing is not automatic anonymization; retention/access/legal processing review required.

## Tracing/alerts

Proposed staging synthetic trace sampling 100%; production 10% with measured overhead and
dynamic tuning. Sampling must never drop financial audit records. Monitor query latency,
search, checkout, webhook-to-entitlement delay, scan/outbox/reward lag, download failures,
provider-ledger discrepancy and p75 CWV.

| Signal | Response / owner |
| --- | --- |
| Unbalanced journal/unexpected financial transition | Critical alert; block affected path; finance/engineering |
| Valid webhook failures/backlog or provider discrepancy | Payments owner alert, reconciliation queue/DLQ |
| Scan engine unavailable or scan queue stuck | Block clean promotion; operations alert |
| Cross-tenant authorization regression | Security incident containment |
| Reward release/reversal errors | Hold releases; finance/trust review |
| Download/API failure spike | Operations alert, release/environment correlation |
| CWV/endpoint regression | Performance review and release comparison |

Assign actual thresholds/on-call channels before launch; external scheduled heartbeat checks
catch silent worker/dispatcher failure. Sentry complements structured logging, audit,
reconciliation and backups, never replaces them.

## Verification required

Staging browser/server/worker test events; fake-secret/URL injection and proof of scrubbing
across events/breadcrumbs/traces/logs; private source-map symbolication; matching release tags;
real critical test alert acknowledged by operator; heartbeat loss test. No public production
crash endpoint. Event ingestion and alerts remain unverified until evidence is recorded.
