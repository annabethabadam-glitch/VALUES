# Integration tests

Status: Real PostgreSQL catalog/constraint/publication/visibility/HTTP tests implemented.
Creates and drops a uniquely named local disposable database; never mutates the preview
catalog. Requires a loopback TEST_DATABASE_URL or DATABASE_URL and APP_ENV not production.
Without that configuration these tests explicitly skip; a skipped suite is not a pass.

The sitemap catalog projection additionally verifies concept exclusion and live active-store eligibility.

Isolated identity tests apply all SQL migrations, exercise real verification/reset/session/MFA/role boundaries and controlled local bootstrap.

Controlled staff tests use a separate disposable PostgreSQL database and real Better Auth sessions/MFA, not authorization mocks: concurrent owner removal/double acceptance, stale writes, revocation, expiry/replay/issuer checks, safe projections/HTTP and mail-failure rollback.
