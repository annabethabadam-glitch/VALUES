# Security guidelines and threat model

Status: required controls, **not a completed security assessment**. First increment is
read-only public catalog: validated bounded queries, safe DTOs, publication/seller visibility,
production concept exclusion and headers are coded/tested. Separate development identity,
verification/recovery, DB session revocation, staff MFA/current-grant gates, bounded input,
exact Origin checks, database-backed atomic admission limits and append-only identity audit
are now implemented/tested. Controlled Super Admin invitation/authority/revocation with
recent MFA, in-transaction current authority, optimistic revisions, last-eligible-owner
protection and atomic append-only audit is also implemented. Staff/security delegation to
Admins is rejected. Cloud delivery, finance and seller moderation remain absent.
See [staff security and delivery limits](staff-management.md).
Production auth fails closed pending an approved real email adapter; this is not a completed
security review. See [identity development](identity-development.md) for controls and limits.

Trust boundaries: browser/application, buyer/seller/staff realms, seller A/B, provider webhook,
quarantine/master, application/external worker. Main threats: credential abuse, IDOR/BOLA,
grant escalation, CSRF/XSS, malicious archives, leaked signed URLs, duplicate financial
posting, payout races, referral fraud and operator misuse.

## Local draft and discoverability boundaries

Creator preparation is not an authenticated seller realm or a server write API. User files
stay as browser IndexedDB blobs: no cloud transmission, moderation, scanner or entitlement.
Extension/type/size limits improve UX only, not safety certification. Raster images render
to canvas; HTML/SVG are never embedded as active previews. The UI warns about shared-device
access, browser eviction and original-file backups. Same-origin XSS could expose local data;
never store credentials/signed URLs here. Save/delete must report transaction completion,
not just a successful IndexedDB request. IndexedDB unavailability fails explicitly.

JSON-LD serializes `<`, `>`, `&` and Unicode line separators safely; canonical paths reject
external/protocol-relative/backslash URLs. Indexing requires an explicit live-production
flag and real HTTPS origin. Seller/buyer/saved/filtered-search pages remain noindex.
Robots/noindex are discoverability hints, **not access control**; add real auth before cloud
workspaces hold private information. See [discoverability](discoverability.md).

## Permission baseline

| Operation | Buyer | Seller | Admin | Super Admin |
| --- | --- | --- | --- | --- |
| Public published catalog | yes | yes | yes | yes |
| Buy/library/refer/reward cashout | own buyer record | no; separate buyer registration | staff grants do not grant buyer access | same |
| Store/catalog/uploads | no | own, lifecycle restricted | explicit moderation grant | audited authorized access |
| Seller orders/finance | no | own partitions | explicit scoped report grant | audited authorized access |
| Review sellers/products | no | no | named grant only | yes |
| Refund/payout | own refund request | own withdrawal request | no default; explicit sensitive grant if allowed | step-up MFA/policy |
| Staff/security/settings | no | no | no | yes with MFA/audit |
| Audit history | no | no | scoped audit grant | yes |

Examples: `sellers.review`, `sellers.suspend`, `products.moderate`, `categories.manage`,
`buyers.manage`, `support.manage`, `reports.read`, `finance.refund`, `finance.payout`,
`audit.read`, `staff.manage`, `security.manage`. Sensitive new permissions never silently
join existing Admin roles. No self-granted escalation. Protect last active Super Admin;
bootstrap and break-glass recovery are controlled out-of-band procedures, not public signup.

## Required controls

- Vetted authentication adapter with Argon2id or approved equivalent password hashing,
  resource limits, email verification and one-use expiring hashed recovery tokens.
- Distinct realm credentials/sessions/reset tokens/cookies and route audiences; generic
  anti-enumeration responses, rate limiting and mandatory staff MFA. Current status/grants
  checked on every protected action, including Server Actions and background operations.
- HttpOnly/Secure/appropriately SameSite host-only cookies; session rotation/revocation,
  staff idle expiry, origin/CSRF protection, restrictive CORS and exact trusted origins.
- Parent-child ownership and realm scope at repository/service boundaries; IDs, hidden UI
  and client-selected seller fields confer no authority. Public DTO field allowlists.
- HTTPS/HSTS after validation; CSP (report-only rollout), frame-ancestors, nosniff,
  Referrer-Policy, Permissions-Policy; deliberate approved third-party script domains.
- Parameterized queries and validated schemas; sanitize rich HTML; safe media allowlist and
  redirect validation; prevent SSRF/private-network access and arbitrary object-key signing.
- Upload quotas including in-flight files, owner-scoped direct signatures; quarantine/type/
  checksum checks; archive expanded-byte/depth/count/time bounds; encrypted/unscannable/
  scan-failed files cannot publish. No active HTML/SVG previews or unapproved executable files.
- Private master buckets and entitlement/version checks before short-lived download grants;
  no-referrer/no-store, audit outcomes without logging raw URLs or private filenames.
- Verify raw webhook signatures, merchant/reference/captured amount/currency, replay controls;
  durable inbox, payment business keys, locks and reconciliation for retries/out-of-order events.
- Immutable double-entry journals and atomic withdrawal reservations; step-up/beneficiary
  change controls, cooling-off and dual-control policy subject to finance approval.
- Referral self-check, unique attribution/first-purchase/reward constraints; minimized consent-aware
  fraud signals, velocity/manual review and appeal. Shared IP alone cannot reject eligibility.
- Secrets in scoped secret stores only; no NEXT_PUBLIC secrets, committed environment files,
  credentials/raw bodies/files in logs or telemetry. Separate environments, least-privilege
  DB/runtime/migration/cloud identities; encryption in transit/at rest.
- Append-only audit for grants, seller/product decisions, settings, payout/refund intents and
  sensitive changes; independent of sampled Sentry telemetry. Approved retention/access policy.

## Privacy / incident response

Legal review determines age, residency, retention/erasure exceptions/export, cross-border
transfers, KYC, cookie/analytics/marketing consent, VAT evidence and digital consumer rights.
Prefer KYC provider references over retained identity documents. Anonymize permitted PII
without deleting required accounting/license history. Copyright process includes evidence,
takedown, notification, appeal and retention policy; do not promise universal lifetime delivery.

Before launch name incident/on-call owners. Triage → contain (pause payouts/revoke sessions/
quarantine files) → preserve minimized evidence → recover → reconcile financial state →
notify as legally required → postmortem/regression tests. Rotate leaked secrets through
providers. Prove DB/object restoration in isolation and record actual RPO/RTO. No unresolved
critical/high findings at launch; remaining risks need explicit owner acceptance.
