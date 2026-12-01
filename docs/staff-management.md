# Controlled development staff management

Implemented 2026-12-01 for V-020/V-021 on top of the separate staff identity realm.
**Development only.** Production and every Vercel environment still fail closed in the
identity configuration. There is no external mail transport, production provisioning or
break-glass recovery procedure. No default privileged users were created for this increment.
See [identity setup](identity-development.md) and [current evidence](progress-tracker.md).

## Operator workflow

1. Apply reviewed migrations, deliberately configure local auth, and bootstrap the first
   owner through the documented stdin-only procedure. Independently verify its email first.
2. Log in at `/staff/login`, enroll an authenticator and keep recovery codes private.
3. Open `/staff/team` from the Super Admin account page. Admin accounts cannot list staff,
   invite others, change authority or read this management audit, even if a database row
   mistakenly lists `staff.manage` or `security.manage` in their grant array.
4. Verify a current authenticator or recovery code when asked. Every management mutation
   requires server-recorded MFA within five minutes, not a timestamp supplied by the client.
5. Invite an exact email, choose Admin operational grants or Super Admin, and explain why.
   Review the confirmation dialog before applying. Super Admin grants are inherent; an
   Admin cannot receive staff/security delegation. Finance grants do not exist in this slice.
6. The invitation is written as an ignored, private local operator mail artifact. No actual
   email is sent. Deliver it privately to the intended recipient; never paste it into chat,
   logs, issues or public files. The token is a bearer credential proving control of that
   delivery channel. The recipient chooses their own name/password at `/staff/accept-invitation`.
7. Acceptance creates only the invited staff identity and password credential, bound to the
   invitation's email/role/grants. It creates no session and overwrites no existing account.
   The recipient must log in and enroll MFA before any protected staff authority is available.
8. Select a team member to edit role/grants/active status or revoke all sessions. Every
   authority change invalidates all of the target's existing sessions. Reactivation never
   revives old sessions. Editing/revoking your own sessions requires a new login afterward.
9. Use the latest-invitations list to cancel a pending link. A new invitation to the same
   email supersedes the old pending link; it does not resend the same token. Review the audit
   for completed management events. A network failure has an unknown outcome: reload first,
   rather than blindly repeating an action.

## Integrity and authorization

All service methods authenticate themselves. The HTTP/UI layer is not the authority.
Management transactions share a PostgreSQL advisory lock across app instances and reread
current Super Admin status, active/verified/MFA eligibility, session ownership/expiry/idle
proof and recent MFA inside that transaction. Request body actor IDs and roles cannot grant
permissions. No deletion/password-setting/email-edit/MFA-disable endpoint is provided.

A role/status change cannot remove the last active, email-verified, MFA-enrolled Super Admin.
Pending invitations, unverified or unenrolled accounts do not count as replacement owners.
Prepare and verify another owner first. Concurrent cross-owner removals are serialized;
only one can succeed. This is an application-service invariant, not protection against direct
privileged SQL, database superusers, or loss of the final owner's password/authenticator.

Updates, revocations and cancellations require `expectedRevision`. Stale or repeated requests
conflict instead of overwriting newer changes. Role/grant/status edits, revision increment,
session revocation, issuer-invitation cancellation and audit insert commit atomically.
Deactivating/demoting an issuer invalidates their pending invitations; acceptance also checks
that issuer's current eligibility. Acceptance and cancellation share the same transaction lock.
The service never trusts the issuer's old role captured at invitation time.

Invitation tokens contain 32 cryptographically random bytes (43 base64url characters); only
the SHA-256 digest is stored in PostgreSQL. Links expire after 72 hours and can be accepted
only once, including concurrent requests. A partial unique index limits each email to one
unconsumed/uncancelled invitation. Expired links can be superseded. Staff credentials use
the same vetted scrypt hashing as other identities; no inviter-selected/default passwords.

Audit rows extend the existing append-only `IdentityAudit` with opaque `targetId`, a required
10–500 character reason for management mutations, and before/after authority/session counts.
Reasons must not contain passwords, invitation links or sensitive personal details. Acceptance
uses a fixed safe reason. Audit does not contain invitation tokens, credentials or MFA secrets.
An aggregated count records invitations cancelled by issuer demotion/deactivation. The page
shows latest 30 management events and latest 20 invitations, not a full searchable audit export.
The directory uses 20 members/page, bounded to 100 pages; larger-scale pagination is future work.

## Implemented HTTP surface

These are `/api/staff` routes, not aliases for the future `/api/v1/staff` contracts.
All responses are private `no-store`, `noindex, nofollow`, `no-referrer`. Writes require an
exact trusted Origin and JSON bounded to 16 KiB. Unknown body fields are rejected.

| Route | Method | Input / access |
| --- | --- | --- |
| `/team?page=1` | GET | Current MFA-authorized Super Admin; safe member/invitation/audit projections |
| `/invitations` | POST | Super Admin + recent MFA; email, role, grants, reason; 201 local delivery receipt, no token |
| `/member` | POST | Super Admin + recent MFA; id, role, grants, active, expectedRevision, reason |
| `/revoke-sessions` | POST | Super Admin + recent MFA; id, expectedRevision, reason |
| `/cancel-invitation` | POST | Super Admin + recent MFA; id, expectedRevision, reason |
| `/invitations/accept` | POST | Anonymous bounded bearer link; token, name, password only |

Mutation success returns a safe receipt. GET returns `{data: ...}`. Errors are `{error: CODE}`:
400 invalid input/invitation; 401 expired/missing session; 403 wrong role/MFA/recent-MFA/origin;
404 unknown route/target; 409 revision/existing-account/no-change/last-owner conflict; 429
admission limit; 503 configuration/database/mail unavailable. Acceptance failures are generic;
there is no public invitation introspection endpoint returning the invited email or role.

Atomic Postgres development bounds: 120 management requests/minute globally, 30 authenticated
management mutations/15 minutes per actual Super Admin ID and 20 anonymous acceptance
attempts/minute globally. Existing identity/MFA limits still apply separately. These global
bounds can limit legitimate use and permit denial-of-service within a shared development
budget; they are not a production distributed anti-abuse system. SSR directory reads call
the authenticated service directly, not the HTTP admission counter.

## Delivery, retention and release limits

Local mail writes occur inside the invitation transaction. A write failure rolls back DB
invitation/audit changes. A later transaction commit failure can leave an unusable local mail
artifact. Filesystem and PostgreSQL are not a distributed transaction or durable email outbox.
A real production outbox, external verified email provider, retry/delivery observability,
privacy-reviewed key recovery and explicit production bootstrap/recovery are release gates.

Do not delete audit rows during test/ephemeral cleanup. Invitation history references issuers
with a Restrict FK; production retention/erasure and access policies must be defined before
real staff data. Cleanup of local link files and expired invitations/throttles is operator-only
and not claimed as an automated job. No real accounts were provisioned. This increment does
not implement seller application decisions, moderation, payments, refunds, payouts or stores.

Validation includes pure schema contracts; disposable PostgreSQL migrations/authorization/
concurrency/replay/expiry/revocation/audit/rollback tests; desktop/mobile browser operator and
recipient journeys; and light/dark axe samples. Automated checks are not a security assessment
or a full manual accessibility audit. Current pass counts and remaining gates live in the
[progress tracker](progress-tracker.md).
