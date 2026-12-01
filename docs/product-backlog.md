# Product backlog

Backlog baseline; first increment partially addresses V-002/V-050/V-051/V-052/V-092.
These stories are not all accepted: local saves are not an account wishlist, static guides
are not a CMS, and catalog reads are not a complete moderated marketplace. See progress.
A subsequent owner-requested discovery/design increment adds native device themes,
glassmorphism, category landing pages, technical SEO/answers/schema and real local file
drafts. V-040 remains incomplete: local attachment is not authenticated cloud upload.
V-092 remains partial: no legal/CMS/production indexing approval or ranking evidence.
Identity increment partially addresses V-003/V-010/V-011/V-012: local verification/recovery,
revocable realm sessions, mandatory staff MFA and current grants, plus controlled first-owner
bootstrap. V-020 controlled local staff management now includes invitations, recent-MFA
authority edits, immediate revocation/audit and concurrent last-owner protection; V-021
includes Super Admin-only management denial even for injected Admin delegation grants.
See [staff evidence and limitations](staff-management.md). Production mail/recovery,
independent security review, legal agreement capture and seller applications remain open. No commercial story is marked complete from these protected account shells.
P0 foundation/integrity; P1 required commercial scope,
not permission to omit at launch. Refine stories before coding; full criteria in the PRD.

| Story | Priority / sprint | User story | Acceptance / dependency |
| --- | --- | --- | --- |
| V-001 | P0 / 0 | As owner I can approve explicit requirements/architecture | D01–D10 assigned, G0 approval recorded; no inferred consent |
| V-002 | P0 / 0 | As engineer I can reproduce a validated build | Locked scaffold, CI, staging/Sentry evidence after authorization |
| V-003 | P0 / 0 | As reviewer I can verify independent authentication | Same-email credentials/sessions/reset isolated; staff MFA/revocation spike |
| V-004 | P0 / 0 | As finance owner I can select an eligible gateway/payout | Current underwriting/country/currency matrix and sandbox evidence |
| V-005 | P0 / 0 | As operator I can approve safe storage costs/limits | Real private multipart/scan/sign/restore spike, region/egress estimate |
| V-010 | P0 / 1 | As buyer I can independently register/verify/recover | No seller/staff access, rate limits/secure cookies/anti-enumeration |
| V-011 | P0 / 1 | As seller I can separately register/accept agreement | Required fields/versioned acceptance; no automatic buyer privileges |
| V-012 | P0 / 1 | As staff I can authenticate into authorized scope | No public signup, MFA, realm/current-status enforcement |
| V-020 | P0 / 2 | As Super Admin I can manage staff/grants | Step-up, immediate revocation/audit, last-owner protection, no implicit finance grant |
| V-021 | P0 / 2 | As Admin I can only perform assigned tasks | Forbidden operations and cross-account access denied server-side |
| V-030 | P0 / 3 | As reviewer I can decide seller applications | Lifecycle/reason/history, activation prerequisites; inactive cannot publish |
| V-031 | P1 / 3 | As seller I can customize my own storefront | Scoped logo/cover/slug/description/collections/policies, safe public projection |
| V-040 | P0 / 4 | As seller I can upload/version files safely | Direct multipart/resume, quota/checksum/quarantine/scan; no cross-store access |
| V-041 | P0 / 4 | As moderator I can approve a complete rights-attested listing | PR04 metadata, clean files, immutable approved revision, edits resubmitted |
| V-042 | P1 / 4 | As authorized staff I can manage taxonomy | Hierarchy/slug integrity, no cycles, dynamic public navigation |
| V-050 | P1 / 5 | As buyer I can find suitable resources | Required homepage modules, category/search/filter/sort/pagination, honest empty states |
| V-051 | P1 / 5 | As buyer I can evaluate products/creators/licenses | Detail/store/gallery/formats/software/price/license and real reviews |
| V-052 | P1 / 5 | As buyer I can save favourites | Own persisted wishlist, unauthorized access denied |
| V-060 | P0 / 6 | As buyer I can check out a multi-seller cart | Server pricing, parent/partitions/snapshots, idempotency, price reconfirmation |
| V-061 | P0 / 6 | As buyer only verified payment unlocks my order | Signature/merchant/reference/amount/currency, retry/order/duplicate tests, no redirect authority |
| V-062 | P0 / 6–7 | As finance owner all allocations are auditable | Balanced immutable per-currency ledger, configurable commission snapshots, deterministic allocation/reconciliation |
| V-070 | P0 / 7 | As buyer I can access a secure purchase library | Own entitlement/version, signed expiry/retry/revocation; no public masters |
| V-071 | P0 / 7 | As support I can resolve refunds/chargebacks | Partial/cumulative bounds, provider evidence, entitlement/reward compensating journals |
| V-072 | P0 / 7 | As seller I can request eligible payouts | Settled/held/reserved funds, beneficiary/KYC, race/idempotency/failure recovery |
| V-080 | P0 / 8 | As buyer I can refer an eligible new buyer | Unique link/code, consent-aware timely attribution, one referrer, no self-referral |
| V-081 | P0 / 8 | As buyer I earn one compliant first-purchase reward | Locked eligibility, min/cap/hold/fraud/refund/reversal, platform expense not seller deduction |
| V-082 | P1 / 8 | As buyer I can inspect/cash out available rewards | Own history, pending/held/available/reversed states, threshold/concurrent reserve |
| V-090 | P1 / 9 | As verified buyer I can review/report | Unique purchase review, true aggregates, moderation/copyright/appeal |
| V-091 | P1 / 9 | As participant I can receive notifications/support | Scoped messages/tickets, email retries/preferences/privacy |
| V-092 | P1 / 9 | As reader I can use original editorial/policies | Company/contact/policies, useful reviewed content, SEO/schema/sitemap and ad exclusions |
| V-100 | P1 / 10 | As visitor I can browse public cached content offline | Allowlist/TTL/eviction, no private auth/API/master/signed-URL caching |
| V-101 | P0 / 10 | As operator I can detect/restore failures | Scrubbed Sentry/alerts, DB/object recovery proof, rollback/DLQ/reconciliation |
| V-102 | P0 / 10 | As mobile visitor I can use accessible fast pages | Keyboard/screen reader/WCAG review, regional p75 CWV and actual measurements |
| V-110 | P0 / 11 | As owner I can approve a commercially safe launch | All PRD evidence, no critical/high findings, legal/provider/support/backup sign-off |

Future discovery: FX/multi-currency, native apps, subscriptions, made-to-order, advanced
search, team licensing and additional markets/providers. Physical commerce and Shopify/
Etsy integrations are outside this specification. No future capability is silently promised.

## Account entry refinement

Owner-requested four login sections are implemented at `/login` with Buyer, Seller, Admin
and Super Admin form routes. Public signup stays buyer/seller-only. Both staff sections
reuse the protected staff realm and existing MFA/current-role services: section selection
never assigns authority. The prior buyer/seller-only choice UI is superseded for login.
The identity and staff-management increments implement local verified credentials/sessions/
MFA/authority, but production email/recovery/security acceptance and seller business policies
remain open. This UI refinement does not complete the remaining V-010/V-011/V-012 gates.
