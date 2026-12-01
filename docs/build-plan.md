# Agile build plan

Status: proposed. Two-week sprints; team capacity/start date/estimates unknown. Twelve
sprints are a dependency sequence, **not a guaranteed 24-week launch promise**.
Product owner approves scope; engineering estimates; name finance/legal/operations owners.

## Latest delivered dependency slice

After discovery/UI, implemented the development identity foundation: separate realm stores,
verified registration/recovery, revocable sessions, staff MFA/current grants and first-owner
bootstrap. Controlled staff administration is now also implemented locally: private invites,
recent MFA, authority/status updates, immediate session revocation, audit, revisions and
last-owner race protection. See [staff workflow](staff-management.md). Next comes seller
applications and approved store ownership. Production
mail integration and security review remain launch gates; identity screens are not complete
admin/seller/buyer business backends. See [identity setup](identity-development.md).

## Review gates

G0 owner planning approval: the owner authorized incremental frontend/backend work.
The discovery/catalog slice plus owner-requested glass/device-theme/technical-SEO/local-draft increment are implemented; this is not approval of unresolved
commercial choices or acceptance of all Sprint 0 work.
G1 Sprint 0 decisions/spikes/CI/environment evidence. G2 internal identity/catalog alpha.
G3 restricted sandbox verified commerce. G4 all commercial/legal/operational acceptance.

| Sprint | Goal | Entry / exit evidence |
| --- | --- | --- |
| 0 | Architecture, requirements, tooling/CI, Sentry/Vercel setup preparation | G0; approve policies, auth/payment/storage spikes, compatible scaffold build/staged telemetry |
| 1 | Independent identity and server authorization | Auth isolation spike; register/verify/reset/login/revoke, staff MFA, scope/CSRF/rate-limit tests |
| 2 | Admin/Super Admin and audit | Staff bootstrap/grants/revocation/suspension, no default finance grant; adversarial tests |
| 3 | Seller registration/applications/store | D01/D06; lifecycle, agreement/KYC activation, safe public storefront |
| 4 | Catalog/moderation/upload foundation | D05/D08; direct quarantine multipart, scan/version, complete listing review/publish and owner isolation |
| 5 | Public marketplace/search | Approved listings; original responsive design, dynamic categories, search/filter/detail/collections |
| 6 | Cart/orders/sandbox payments | D02/D03/financial policy; verified webhook, minimum ledger and entitlement skeleton ship together; no public paid launch |
| 7 | Delivery, commissions/earnings and payouts | Library/signed download, full finance/refunds/chargebacks/reconciliation/reservation and failure recovery |
| 8 | Buyer referrals/rewards | D04 and finance invariants; attribution, first qualifying order, hold/release/reverse/fraud/cashout |
| 9 | Reviews/notifications/support/editorial | Verified review, scoped messaging, email retry/preferences, original content/policies/SEO |
| 10 | Hybrid/offline/security/performance hardening | Public-only cache, recovery/restore, security assessment and regional measurements |
| 11 | QA and controlled production launch | All PRD gates, limited live validation, rollback, legal/provider/support/backup/owner sign-off |

Security/scanning/backups start with owning features; Sprint 10 is hardening, not permission
to delay safety. Payment accounting/entitlement invariants begin in Sprint 6, before real money.

## Scrum / definitions

Planning refines capacity, stories and dependencies. Daily coordination exposes blockers;
ongoing refinement updates decisions/estimates. Review demonstrates real evidence;
retrospective produces improvements. Re-plan carryover explicitly. Track accepted scope,
defects and unresolved launch gates, not generated file count.

Ready: named user/problem, measurable acceptance/negative cases, owner decisions resolved,
permission/data/financial impact and dependencies known; small enough for one sprint.
Spikes are timeboxed with a decision output.

Done: accepted behavior, separated domain logic, server scope, reviewed schema/contracts,
applicable unit/integration/e2e/security checks green, scrubbed telemetry/audit, accessible
responsive states, measured budgets, documentation/tracker/evidence and review acceptance.
Mocks or SDK installation alone never establish provider integration success.

Next after review: resolve priority market/payment/currency/reward/storage/payout choices,
authorize Sprint 0, run controlled spikes, then scaffold with monitoring/testing. Build
and validate one vertical slice at a time; do not generate the entire marketplace at once.
