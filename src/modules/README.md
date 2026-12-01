# Domain modules

Status: Catalog contracts/services and original static editorial content implemented.
Public projections enforce publication, approval, active store/seller/category and preview
isolation. Other domains are not implemented; see docs/progress-tracker.md for scope.

SEO metadata/indexing/JSON-LD policies and local draft metadata/file contracts/IndexedDB adapter are implemented; there is no server upload service.

The identity module implements separate Better Auth realms, local-only mail, session/reset/MFA/permission policy and audited bootstrap; production auth is gated off.

The staff module now implements Super Admin-only local invitations, recipient acceptance, recent MFA, transactional authority/owner protection, revisions, revocation and append-only audit. No seller/commerce moderation operations are implemented. See docs/staff-management.md.
