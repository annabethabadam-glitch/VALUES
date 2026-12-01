# Hybrid storage architecture

Status: proposed; AWS S3 baseline pending D05. Devices/browser copies are never authoritative.
Implemented: public original SVG previews, public saved-ID preferences and an explicit
**local creator draft** workspace. `values-creator-drafts` IndexedDB / `drafts` store holds
user-selected actual blobs and draft metadata, never cloud authorities or signed URLs.
Limits are 25 MB/file, 50 MB/draft, 12 attachments; extension/declared-type/actual-blob-size
checks are local convenience checks, not MIME inspection or malware scanning. Raster-only
canvas previews; product SVG/archives remain inert blobs. Local drafts can be saved,
restored after reload and deleted with confirmation. No automatic server upload or sync.
Browser quotas/private mode/clearing/eviction can lose drafts; keep original files.
All users of a shared browser origin/profile can potentially access these unencrypted drafts.
No cloud master, multipart upload, signed delivery or service worker is implemented.
Never mistake local drafts or public concept art for secure private product delivery.

| Data | Location/access | Retention/cache |
| --- | --- | --- |
| Local preparation drafts (implemented) | User browser IndexedDB, same-origin/profile only | Explicit save/delete; browser quota/eviction; no cloud backup or authorization |
| Seller originals | Seller device | Seller controls; not required after successful upload |
| Incomplete multipart | Private quarantine | Expiry, lifecycle abort and quota accounting |
| Unscanned uploads | Private quarantine | Never public/publishable; bounded retries/manual review |
| Approved masters | Private versioned object storage | Immutable keys/version IDs/checksums; license/legal retention |
| Previews | Separate sanitized public derivatives/CDN | Versioned keys/invalidation, never original master URLs |
| Purchase authority | PostgreSQL orders/entitlements | Durable independent of local files/browser cache |
| Buyer downloads | Buyer device | Local deletion does not change purchase record |
| Offline metadata | IndexedDB | Public-only metadata, bounded TTL/LRU, no signed URLs/PII |
| Cached resources | Cache Storage/service worker | Explicit public static/font/preview/page allowlist |
| Preferences | localStorage | Small public saved-ID preferences; theme follows device via CSS; no auth/payment secrets |

## Identity data is not an offline asset

Identity credentials, session state and MFA records are in independent PostgreSQL realm
tables. Cookies are HttpOnly/host-only/SameSite, never copied to IndexedDB/localStorage.
Sensitive local-development verification/recovery email artifacts are ignored operator files,
not public assets/CDN content or a production mail queue. Browser draft/collection storage
is origin/profile scoped, not account-owned; logging out does not transfer or authorize it.
See [identity development](identity-development.md) for cleanup/privacy limits.

## Upload lifecycle

1. Active seller/owner validation and configured file/type/size/count/quota checks including
   in-flight usage; allocate opaque quarantine key and expiring multipart session.
2. Upload parts directly with scoped short-lived signatures; progress/retry/backoff/abort;
   never proxy large bodies through Vercel or expose broad storage credentials.
3. Resume validates own upload/parts and issues fresh signatures. Re-select matching local
   file/checksum where needed; browser metadata contains no reusable credentials.
4. Complete verifies provider object bytes/checksum/type and records scan outbox job atomically.
   Uploaded ≠ clean ≠ moderated. Object promotion/DB failure is retried idempotently and reconciled.
5. External sandboxed worker scans magic bytes/archive contents with expanded-byte/count/depth/
   time limits and patched malware engine; encrypted/unscannable/errors fail closed.
   Limit CPU/memory/network and block container metadata/private endpoint access.
6. Promote clean immutable master version, sanitize derivatives, record engine/hash evidence.
   New product version does not overwrite historical purchase manifest.
7. Moderator reviews complete rights-attested revision; publish only approved clean version.

D05/D08 must define supported formats, maximum bytes/count, archive limits, quarantine TTL,
scan SLA, executable/code policy and future-version entitlement. Multipart support is not
unlimited capacity. Scanner false positives require an audited review process.

## Download lifecycle

Buyer session → paid item entitlement and owner → allowed version/file → applicable refund/
dispute/takedown checks → throttle/audit → signed GET with safe Content-Disposition.
Proposed expiry 60–120 seconds, subject to security/UX validation. Fresh authorized signing
and range requests support retry where provider/browser allow it. A signed link is a bearer
capability until expiry; absolute revocation and preventing redistribution are not promised.

No master links on public product pages or permanent raw links in email. Library can
request a new grant while eligible. Track grant requests separately from completed delivery;
use storage access logs where available rather than misleading “download” counts.

## Browser/offline rules

Implement service worker only after cache-allowlist review. Never cache auth, checkout,
dashboards, messages, private APIs, download grants or master bodies. Explicit public paths
only; bypass authenticated/private/no-store requests. Offline browsing shows freshness and
clear network state; checkout and entitlement authorization require network. Handle quota/
eviction/schema upgrades gracefully. Clear account-scoped temporary state on logout;
authoritative history remains in PostgreSQL. Do not store sensitive tokens in IndexedDB.

## CDN / recovery

Vercel CDN for eligible application/public assets; responsive optimized preview images with
reserved dimensions. Content-addressed keys, TTL/cache tags and revalidation on price,
moderation/publication/takedown. Checkout always reprices; revocation never trusts public cache.
If private file CDN becomes justified, require signed delivery/private origin, not public masters.

Proposed DB PITR RPO ≤15min/RTO ≤4h, master-backup RPO ≤24h; budget and restore proof required.
Versioning alone is not an isolated backup: use separate-account or restricted replication,
checksum inventories and matching DB/manifests. Detect orphan uploads, missing masters and
incomplete promotions. Deletion workflow revokes grants, invalidates previews, honors legal
hold/retention, deletes eligible versions and verifies result; never blindly delete sold files.

Monitor storage/egress, failed uploads, scan queue/engine, expired multipart cleanup and
checksum failures. Restore drill: isolated DB/PITR → master versions → manifest/checksum
reconciliation → buyer download test → record RPO/RTO → safely remove isolated sensitive copy.
