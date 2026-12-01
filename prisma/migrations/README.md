# Database migrations

Status: First catalog migration implemented with UUID/FK/unique/index/price/publication
constraints. Applied and exercised on real isolated local PostgreSQL. Logical future scope
remains in docs/database-schema.md. Production Prisma migrate deployment is not verified;
the sandbox uses the documented local-only migration helper because its binary host is blocked.
