# Deployment guide

Status: planned. Vercel connector is enabled; no project has been inspected, created,
linked or deployed. No secrets read/requested. A docs-only repository is not a Next.js app.

## Environments

| Environment | Infrastructure/data | Providers / indexing |
| --- | --- | --- |
| Local | Isolated development DB/storage | sandbox; indexing blocked |
| Preview/staging | Vercel preview with isolated DB/buckets/queues | test providers; noindex/access control |
| Production | Owner-approved Vercel project and production resources | approved live providers; published public pages only |

Untrusted previews never inherit production credentials. Decide staging concurrency/reset
strategy without destructive access to production. Protect any preview containing private data.

## Approved execution sequence (not performed yet)

1. Owner selects Vercel team/project, canonical domain, region, spend and release authority.
   List/select real resources before changing; do not invent IDs/domains or auto-create projects.
2. Validate supported Node/Next/Prisma/auth compatibility; scaffold locked app, tests and Sentry.
3. Provision approved pooled PostgreSQL/direct migration connection, least-privilege roles,
   PITR; run migrations on disposable DB before staging.
4. Provision private quarantine/master and isolated backup storage, sanitized public derivatives,
   encryption/lifecycle, exact-origin CORS and restricted cloud/worker identities.
5. Provision SQS/DLQ, external dispatcher/scheduled tasks and scanner container; resource/network
   limits, patched malware engine, heartbeat, retries, spend alerts and operational owner.
6. Approve auth/email/payment accounts. Set secrets via protected provider configuration,
   never chat or committed files. Runtime cannot access build-only migration/source-map secrets.
7. Configure Sentry release/private source maps/redaction/alerts and verify staging events.
8. Prove sandbox capture/signature/idempotency/refund/chargeback/payout/reconciliation flows.
9. Preview from approved source on current assigned branch; smoke/e2e, accessibility/security,
   regional performance and backup/rollback rehearsal.
10. Owner authorizes production only after PRD gates; controlled expand/contract migration,
    compatible web/worker deployment, smoke test, monitoring and release record.

## Configuration inventory

Database pooled/direct URLs; separate realm auth secrets/base URLs; trusted app origins;
email server credential/sender domain; payment server key/webhook secret/merchant identifier;
storage region/buckets/role identities; queue/worker configuration; Redis credentials;
Sentry configuration from its runbook. Exact names follow approved adapters. Only genuinely
public values use NEXT_PUBLIC_. Add a names-only .env.example when adapters exist.

## Preview and CI

Development server binds 0.0.0.0 and accepts exact Arena preview host/origin where required.
Browser calls relative /api paths, never localhost for a separate service. Verify callbacks,
cookies and CSRF with actual preview URL; do not weaken production policy to fix previews.
No speculative vercel.json or placeholder app is added in the planning phase.

Current CI validates docs only. Later require locked install, lint/type/unit/integration/e2e,
production build, security scan and migration rehearsal. Branch protection/required checks
need owner/admin configuration; YAML does not prove those are enabled. No automatic
production release from this planning branch.

## Rollback/recovery

Keep prior immutable deployment. On financial uncertainty pause posting/payout paths;
route to compatible known-good web release. Do not blindly reverse DB migrations: use
expand/contract, forward repair, or tested PITR with reconciliation. Worker/event payload
versions remain compatible during rollout. Replay DLQ/outbox with original business keys.
Reconcile provider/ledger/entitlements before resuming payouts.

Record release SHA, schema/worker/provider versions, tests, operator approval, acknowledged
alerts and measured restore RPO/RTO. Domain/TLS, policy/company pages, email verification,
limited permitted live transaction and backup proof remain launch gates.
