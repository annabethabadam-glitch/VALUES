# Unit tests

Status: Catalog query validation, production preview isolation, currency display and event
redaction tests implemented. No payment or financial ledger tests yet;
those services are not implemented. Run npm run test:unit.

SEO/indexing/canonical/script-safe schema and local draft/file limits/validation tests are implemented.

Identity environment/permission/credential policies are covered; payment and financial-ledger services remain unimplemented.

Staff authority contracts also cover delegation denial, strict acceptance fields, grants, revisions, reasons and bounded directory paging.

Four-entry navigation configuration tests ensure four labels/paths, only buyer/seller public
signup, separate buyer/seller realms and shared staff realm, and no privilege conferred by
a section ID. These are navigation tests, not a substitute for real MFA/authorization tests.

Offline deployment diagnostics have subprocess tests for redaction, environment/argument
validation, no implicit dotenv, exit statuses and non-bypassable missing-capability gates.
These never connect to or provision external services.
