# Database migrations

Status: First catalog migration implemented with UUID/FK/unique/index/price/publication
constraints. Applied and exercised on real isolated local PostgreSQL. Logical future scope
remains in docs/database-schema.md. Production Prisma migrate deployment is not verified;
the sandbox uses the documented local-only migration helper because its binary host is blocked.

The identity migration adds independent realm tables, staff MFA/session assurance, verification tickets, shared atomic admission counters and an append-only identity audit trigger. Disposable database tests exercise the actual SQL and local bootstrap.

Staff-management migration adds nonnegative revisions, digest-only invitations/issuer Restrict FK and lifecycle/partial uniqueness checks, plus management target/reason/change audit fields. Application transaction locking provides last-owner concurrency protection; it is not a database-superuser defense.
