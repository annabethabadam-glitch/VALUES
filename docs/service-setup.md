# Hosted service setup and deployment readiness

Status: **preparation only; deployment held at the owner's request**. Updated 2026-12-01.
The owner initially requested deployment, then selected “Configure services first” instead
of creating a project/deploying an incomplete UI. No VALUES project, deployment, hosted DB,
email account or paid resource has been created by this work.

## Decisions recorded, not silently expanded

- Target is a public marketplace, not merely a private demo. Current code is not ready for it.
- Owner states the business is registered in the **United Kingdom**. This is not independently
  verified and does not establish marketplace payment, custody, tax or payout eligibility.
- Owner prefers a Vercel-provided `.vercel.app` website address. No project name/hostname has
  been reserved or approved for creation. A website address is not an email sender domain.
- Budget was not supplied. Do not infer free-only or permission to purchase, upgrade or
  attach paid integrations. Review actual hosting-plan eligibility before commercial use.
- Requested exclusions: Nigeria, Pakistan, Bangladesh, India and “Arabic countries.” The
  last group has no confirmed country list, and buyer/seller/browsing scope is unresolved.
  No geography, language, ethnicity or nationality blocking has been implemented. A safe
  market policy needs exact country codes, provider/legal coverage and an approved scope.
- Read-only inspection found the INTEGRITY team and no project matching “values” at that
  time. Other projects were not changed or reused. No hosted secrets were requested/read.

## Offline checker

```sh
npm run deploy:check -- staging
npm run deploy:check -- public-launch
npm run --silent deploy:check -- public-launch --json
```

The checker reads **only its process environment**, never automatically loads `.env`, and
never makes network/DNS/provider/database requests. It creates no resources, runs no SQL,
performs no migration and cannot deploy. It outputs static check IDs/messages and statuses,
not environment values, credentials, origins, connection URLs or secret-like key names.
Do not attach actual environment files to reports. For intentional local diagnosis only,
Node's explicit `--env-file=.env` option can load a private file; local URLs will still fail
hosted checks. Never reuse local development credentials for hosted staging/production.

Exit codes: **1** blocked or manual evidence outstanding (expected today); **2** invalid
arguments/internal diagnostic failure; **0** reserved for a future genuinely ready policy.
In this revision the hosted-auth gate always blocks; flags such as `DEPLOYMENT_READY=true`
or claiming an external mail mode cannot bypass actual missing capabilities.

Status meanings:

- `configured`: syntax/presence check only; not a verified integration or owner approval.
- `blocked`: required configuration is absent/unsafe, or code capability is unimplemented.
- `manual`: provider/operational/owner evidence cannot be established by an offline command.

The checker validates target label (`APP_ENV=staging` or `production`), a real-shaped HTTPS
app origin, matching auth origin, exact HTTPS additional-origin syntax, secret minimum
length, live catalog policy, explicit indexing-off and recognized public-secret leakage.
Remote PostgreSQL configuration needs a DNS hostname, database/credentials and explicit
`sslmode=require`, `verify-ca` or `verify-full`. Local/IP/placeholder names and duplicate
SSL-mode parameters are rejected. These are syntax checks, **not DNS/SSRF protection,
certificate verification, a secrets audit, or evidence of database availability**. Provider
TLS/CA/pool settings and least-privilege roles need actual connection testing. The checker
does not change runtime database/TLS behavior or claim that `sslmode=require` proves trust.

`.vercel.app` is accepted as a hosted-origin syntax, but the separate current indexing
policy remains disabled for those addresses. Public indexing is not silently enabled by
this command or by selecting `public-launch`.

## Provisioning sequence after explicit approval

1. Confirm budget, provider accounts, owner/team/project, hosting plan, region and spend
   limits. Do not reuse another application's database, project, credentials or live data.
2. Select a hosted PostgreSQL service. Neon is a proposal, not a provisioned integration.
   Create isolated staging/production databases, secure pooled runtime/direct migration
   access as the approved provider requires, TLS verification and least-privilege roles.
   Set secrets through protected provider settings, not chat, command arguments or Git.
3. Exercise all reviewed migrations on a disposable hosted test database, then staging.
   Verify schema constraints, staff invitation/owner races, real realm/MFA/session flows,
   restoration and rollback. Local SQL tests do not prove hosted Prisma migration deployment.
4. Select transactional email and a verified sender. Confirm whether a sender domain is
   needed and who controls its DNS. Do not assume permission to send as `vercel.app` or as
   an unverified personal address. Confirm provider test-recipient restrictions and delivery
   limits before using it for real registrations, recovery or invitations.
5. Implement/test the selected server-only email adapter and durable outbox/retry/expiry/
   retention controls. Do not replace local files with an untested provider call and remove
   the production auth gate. Verify actual delivery and the public HTTPS callback domain.
6. Design managed production first-owner bootstrap, key rotation/MFA recovery and last-owner
   break-glass. No default passwords, public signup or reuse of local test accounts.
7. Verify monitoring with scrubbed events/alerts and recoverable database backups. Configure
   exact origins, secure cookies and environment isolation. Run hosted smoke/E2E tests.
8. Ask for project-creation/deployment approval again after the services are ready. Keep
   staging non-indexable and appropriately access-controlled. Do not claim a commercial
   launch until the remaining seller, commerce, private delivery and legal gates are met.

## Current hard blockers

`identityConfig` intentionally rejects every Vercel environment and APP_ENV=production.
Only local email files exist; there is no supported external email adapter/outbox or
production staff bootstrap/key recovery. The checker tests this fail-closed reality rather
than offering an environment-only override. Public launch also lacks seller applications/
approved store ownership, private uploads/moderation, verified payments/ledger, purchased
downloads and payouts. Assigning a permission name or deploying a successful build does
not implement those workflows. See [progress](progress-tracker.md),
[identity setup](identity-development.md), [staff controls](staff-management.md) and
[deployment runbook](deployment-guide.md).
