# Development identity foundation

Status: implemented local-development foundation, **not production authentication approval**.
Better Auth 1.7.29, Prisma/PostgreSQL and Node runtime. All Vercel environments and
APP_ENV=production currently fail closed because real email delivery is not configured.
No external email/provider resources or privileged default accounts have been provisioned.

## What works

- Independent buyer/seller/staff identity, credential, verification and session tables.
  A buyer and seller can use the same normalized email without sharing credentials, resets
  or sessions. Realm-derived secrets and distinct cookie names prevent cross-realm cookies
  from authorizing access. UI choices never assign a role.
- Buyer/seller signup, required verified email, login, eligibility-neutral recovery/resend,
  expiring one-use verification tickets and hashed adapter reset/challenge identifiers.
  Reset tokens expire after 15 minutes; verification after one hour. Verification never
  auto-logs a user in. Reset revokes every existing session in that realm.
- Better Auth's vetted asynchronous scrypt password hashing (N=16384, r=16, p=1), minimum
  12/maximum 128 password characters. No app-authored password cipher or demo password.
- Signed opaque DB-backed, host-only HttpOnly SameSite=Lax cookies, Secure on HTTPS, no
  cookie session cache. Buyer/seller sessions expire after 24 hours; logout/revoke-all are
  realm-scoped. Private responses are no-store/noindex with no-referrer. No JS-persisted tokens.
- Staff ADMIN/SUPER_ADMIN are first-owner bootstrapped or privately invited by an authorized
  Super Admin; no public staff registration/role switch.
  Staff must enroll TOTP and confirm a code before protected staff access. Recovery codes are
  encrypted by the library and one-use. Staff TOTP/recovery secrets are never sent to telemetry.
  Every staff session needs its own server-only MFA proof; enabling MFA in another session
  never upgrades an old password-only session. Trust-device bypass and public MFA disabling
  are not exposed. Sessions have a fixed 30-minute lifetime, with a 15-minute protected-access idle
  timeout. Current active flag/role/grants are reread on every protected service call.
- Known permission allowlist; Admin receives only assigned permissions, Super Admin all
  defined staff permissions. Controlled staff management is now implemented (see
  [staff management](staff-management.md)); seller/commerce operations are not. Append-only
  DB audit records identity creation, verification, login/session revoke, password reset,
  successful staff second-factor verification and bootstrap, without email/password/token data.

## Enable local development deliberately

Apply the reviewed migrations to an isolated local DB (`npm run db:migrate:local` only for
helper-managed local history; normal Prisma migrate deploy for a fresh Prisma-managed DB).
Set these values in ignored `.env` or the secure runtime environment:

- `AUTH_SECRET`: >=48 characters generated from cryptographic random bytes; never reuse test
  secrets or put it in a NEXT_PUBLIC variable. Rotation invalidates cookies and affects MFA
  encryption; design managed key rotation/recovery before production.
- `AUTH_EMAIL_MODE=local`; defaults to disabled. No production SMTP/API transport exists yet.
- `AUTH_BASE_URL`: exact browser-facing origin, e.g. your current HTTPS Arena preview origin.
  Use http://localhost:3000 only for direct local browsing/tests. Configure the actual HTTPS
  preview origin so mail callbacks/cookie security are correct.
- `AUTH_TRUSTED_ORIGINS`: optional exact additional origins, comma-separated. No wildcards,
  no request-Host-derived automatic trust. Add localhost explicitly for local browser testing
  when the base origin is an HTTPS preview. Remove unused origins before real deployment.
- `AUTH_LOCAL_MAIL_DIR=.local/auth-mail`: ignored private folder; files are created mode 0600,
  directory requested 0700. These contain sensitive one-use links. Do not web-serve, commit,
  paste into chat, attach to bug reports or include in ordinary logs/backups.

An operator must privately deliver the relevant local verification/recovery link to its
intended recipient. The app never returns it through a public debug endpoint. Local file
creation is **not external email delivery** or a durable production email outbox. If a local
mail write fails, the UI reports unavailable; partial unverified signup may need resend.

Buyer: `/buyer/signup`, `/buyer/login`, `/buyer`; seller equivalents under `/seller`.
`/login` offers four sections: Buyer, Seller, Admin and Super Admin. The dedicated staff
entry aliases `/admin/login` and `/super-admin/login` use the existing staff API/session
realm, not new credentials or a role selected by the visitor. Current server-assigned roles
and MFA still govern access; an Admin choosing the Super Admin page never gains authority.
`/signup` remains buyer/seller-only. Legacy `/staff/login`, `/staff/security`
and `/staff` serve provisioned staff only. Third-party iframe cookie policies may require
opening the preview in a separate tab. Do not weaken cookie security to bypass browser policy.

## First local Super Admin

The bootstrap is deliberately not automatic and does not accept secrets in command arguments.
Create a private mode-0600 ignored file containing JSON fields `name`, `email`, `password`
and `verifiedEmail: true` only after the operator independently verifies control of that email.
Use a unique 12–128-character password from a password manager. Pass the file on stdin:

```sh
npm run auth:bootstrap < .local/staff-bootstrap.json
```

Remove the input file securely according to the device/storage policy once credentials are
in the password manager. No password is printed. Bootstrap refuses remote/production DBs,
public execution and any existing staff realm. An advisory transaction lock makes concurrent
first-owner creation safe; credentials/audit/identity are committed together. Login still
requires authenticator enrollment before staff permissions unlock. Further staff invitations,
last-owner protection, audited authority edits and revocation are available at `/staff/team`
for authorized Super Admins. Break-glass recovery remains unimplemented; there is no public
backdoor. This script is not a production provisioning procedure.

## Current HTTP surface

The only raw auth wrapper is `/api/auth/{realm}/{path}`; POST requires JSON (16 KiB bound),
an exact trusted Origin and database admission limits. No browser-provided role, verified,
active, owner or redirect fields can assign authority; known fields are parsed/projected.
Unknown realm/path and public staff signup return 404. No public raw get-session/token endpoint.

| Path | Method / scope | Behavior |
| --- | --- | --- |
| `sign-up/email` | POST buyer/seller | name/email/password; verify before login |
| `sign-in/email` | POST each realm | email/password; staff gets a short-lived MFA challenge if enrolled |
| `send-verification-email` | POST | eligible-account neutral response; local delivery |
| `verify-email?token=...` | GET | atomically consumes digest+realm+expiry, fixed local callback |
| `request-password-reset` | POST | email, fixed realm reset callback, neutral response |
| `reset-password` | POST | token/newPassword; consume once and revoke sessions |
| `sign-out`, `revoke-sessions` | POST authenticated realm | current/all realm session revocation |
| `two-factor/enable` | POST staff session | password-confirmed TOTP setup, transient setup material |
| `two-factor/verify-totp` | POST staff | code; marks only the successfully verified session |
| `two-factor/verify-backup-code` | POST staff | single-use recovery code; no trust-device shortcut |
| `/api/private/{realm}/me` | GET | safe own-account projection; staff requires current MFA proof |

Private guards return 401 unauthenticated, 403 forbidden/MFA_REQUIRED and 503 unavailable.
Rate limiting returns 429; invalid bodies 400. Adapter error payloads are not the future
commerce API error contract. Authentication fields/flows are not ad placements or offline assets.

## Rate limits, cleanup and release limitations

Atomic shared Postgres UPSERT admission: 120 requests/minute per realm globally and 20 POSTs/
15 minutes per normalized-email HMAC or stable realm auth-cookie fingerprint. No arbitrary
forwarded IP header is trusted. Changing unrelated cookies does not change the fingerprint.
Global limits deliberately trade availability for a bounded development surface and are
not a production distributed anti-abuse solution. They do not replace per-account MFA
lockout (five failed sign-in second factors, 15-minute lock) or email-provider abuse controls.
DB failures fail closed. Add vetted proxy-aware distributed limits, monitoring/capacity and
provider costs review before a public authentication release.

Expired ephemeral `AuthThrottle` and `AuthEmailTicket` rows and old local mail files need
operator cleanup; no background scheduler/retention job is claimed. Never delete security
IdentityAudit rows as part of that cleanup. Audit retention, least-privilege DB roles, purge
scheduling, real email retry/delivery, managed encryption-key recovery, session UX, CAPTCHA/
anti-abuse review if needed and independent security assessment remain production gates.

Seller identity is **not** catalog SellerAccount approval and is never auto-attached by
matching an email to a preview store. The local draft form and saved collection remain
origin/profile-scoped, not account-authorized or automatically deleted on logout. Cloud
files, seller/commerce dashboards, orders, payments and entitlements remain unimplemented.
Controlled staff invitation/authority/session management is implemented locally; see
[staff management](staff-management.md) for workflow, endpoints, locks and release limitations.

Tests use isolated disposable integration databases and temporary local mail folders. Browser
tests create then delete explicit local-only test identities; audit actor rows remain append-only.
No production delivery/indexing/performance/penetration-test evidence follows from local passes.
