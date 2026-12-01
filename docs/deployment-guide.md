# Deployment guide

Status: a local production build and live Arena preview now work. Vercel connector is
enabled; read-only team/project listing was performed and no matching VALUES project was
found. No project was created, linked or deployed; other projects were not changed. No external service
secrets were read/requested. Local database credentials are generated into ignored files.
The deployment sequence below remains pending for external infrastructure.

## Services-first hold and offline checks

The owner selected configure-services-first rather than deploy the incomplete UI. UK
business registration is owner-stated; website address preference is `.vercel.app`. Budget,
transactional-email sender/provider and exact market exclusions remain unresolved. Run
`npm run deploy:check -- staging` or `npm run deploy:check -- public-launch` for safe offline
configuration diagnostics. Exit 1 is expected: this revision cannot enable hosted auth or
commercial launch. No values/URLs/credentials are printed and no services are contacted.
See [service setup](service-setup.md) for status meanings, limitations and approval sequence.

## Environments

| Environment | Infrastructure/data | Providers / indexing |
| --- | --- | --- |
| Local | Isolated development DB/storage | sandbox; indexing blocked |
| Preview/staging | Vercel preview with isolated DB/buckets/queues | test providers; noindex/access control |
| Production | Owner-approved Vercel project and production resources | approved live providers; published public pages only |

Untrusted previews never inherit production credentials. Decide staging concurrency/reset
strategy without destructive access to production. Protect any preview containing private data.

## SEO release gate and browser-local data

Set `NEXT_PUBLIC_APP_URL` to the approved HTTPS canonical domain before building. Keep
`SEO_INDEXING_ENABLED=false` for this development preview. Public indexing requires all of:
`SEO_INDEXING_ENABLED=true`, `APP_ENV=production`, `CATALOG_MODE=live`, no preview/development
`VERCEL_ENV` and an HTTPS non-local/non-IP/non-sandbox/non-vercel custom domain. This is an
additional operator gate, not proof of legal, security or commercial launch readiness.
Rebuild/redeploy after changing these flags because root metadata/robots/editorial routes
can be generated at build time. Validate on the actual host before requesting indexing.
Buyer/seller/saved pages and filtered search stay noindex even when public indexing is on.

Local drafts belong to a browser profile and origin. Changing preview hosts/domains will
not migrate them; browser clearing/eviction can remove them. They are not a cloud backup.
No additional file-storage credentials are needed for the current local-only workspace.
Full [SEO/AEO/GEO operations and limits](discoverability.md) apply.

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

## Identity release restrictions

The identity foundation currently enables **only local non-production development** with
`AUTH_EMAIL_MODE=local`, a private >=48-character random `AUTH_SECRET`, exact `AUTH_BASE_URL`
and explicitly trusted additional origins. All Vercel environments and APP_ENV=production
fail closed until a real delivery adapter/release policy is implemented. A successful Next
optimized build does not mean production login/email is available. Follow [identity setup](identity-development.md).
No accounts are seeded automatically. Never deploy test credentials or local mail artifacts.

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

Current CI definitions cover docs, locked install, format/lint/type/unit/integration/e2e,
automated accessibility sampling, production build, audit and the first migration. Hosted
execution, broader security review and full migration/recovery rehearsal remain pending. Branch protection/required checks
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


## Local restricted-network execution (2026-12-01)

This sandbox cannot reach binaries.prisma.sh. Prisma client generation and schema validation
were run through its WASM paths with the schema-engine override set only for those commands.
The external migration binary was not tested or replaced by a successful no-op: reviewed
SQL was actually applied to real PostgreSQL via `scripts/migrate-local.mjs`, and constraints
were exercised in an independent disposable test DB. The helper refuses remote/production
databases and tracks local-only migration history. Do not apply Prisma migration deploy
to that same database without deliberately reconciling history; prefer a fresh managed DB.

The optimized web build runs at port 3000, bound to 0.0.0.0, with PostgreSQL at loopback
5433. `.env` and `.local/` are ignored; local preview data may disappear on sandbox reset.
No Vercel deployment or cloud database has been provisioned. The CI workflow defines
isolated PostgreSQL, locked install, quality checks, migrations, explicit preview seed and
Playwright-managed web server; hosted execution remains unverified.

## Staff management release gate

Local staff authority and private invitation workflows are implemented, but this does not
enable production or Vercel authentication. The local filesystem mail operation is not a
transactional external email outbox and production bootstrap/key/last-owner recovery remain
undefined. Do not expose staff test accounts or local invitation files through deployment
artifacts. Apply the reviewed staff migration on an isolated staging DB and verify issuer
FK/partial unique/lifecycle/audit constraints through the real production migration path
before any release; the restricted sandbox used local SQL application only. See
[staff workflow and limits](staff-management.md). No deployment was performed in this increment.
