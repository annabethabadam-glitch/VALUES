# Coding standards and development workflow

Status: application toolchain installed for authorized first increment. Current code and
checks supersede initial future-tense folder notes below. See [progress](progress-tracker.md).

## Identity implementation boundary

`modules/identity` owns validated realm policy, separate vetted Better Auth adapters,
server-only delivery/repository/authorization and the only allowed public HTTP wrapper.
Never export a raw catch-all auth handler that bypasses exact Origin, body-size, endpoint
allowlist, atomic DB admission or no-store/token-projection rules. Protected route handlers,
server components/actions and future workers must invoke authorization at the service boundary.
Account-type UI selection is never authority. Staff permissions require current DB status,
a per-session MFA proof and known assigned grants. No credential fixtures outside tests.

## Established directory structure

```text
.github/workflows/        documentation CI only today
scripts/                 dependency-free documentation checks
src/app/                 future routes/layouts/transport handlers
src/components/          future branded UI/accessibility primitives
src/modules/             future domain/application services and repositories
src/platform/            future DB/auth/queue/storage/telemetry adapters
prisma/migrations/       future reviewed database migrations
workers/file-processing/ future external scanner runtime
tests/unit/              future policy/state/money tests
tests/integration/       future PostgreSQL/provider/storage tests
tests/e2e/               future Playwright journeys
docs/                    planning, decisions, progress and evidence
```

Catalog/UI/platform/test code is present alongside status READMEs. Within modules add
`domain/`, `application/`, `infrastructure/`, `contracts/`, `tests/` as needed, not unused shells.

## Engineering rules

- Strict TypeScript, no implicit any, validate all external input with typed contracts.
- UI handles presentation; pure domain functions handle money, eligibility and state changes.
- Services own transactions; repositories take authorized actor/scope. Public DTO allowlists.
- Server Components by default; client islands only for interaction. No server SDK/secrets
  in client bundles. Prefer platform APIs to unnecessary dependencies.
- Semantic accessible HTML/primitives; sanitize rich content; never trust hidden frontend fields.
- Bigint minor money/currency, integer basis points, explicit rounding; no financial JS floats.
- UTC storage/localized display; immutable price/license/rule snapshots and effective dates.
- Small provider adapters with contract tests. Mocks are isolated test fixtures only,
  never production repositories or silently successful external integrations.
- Structured errors and correlation IDs; scrub logs/telemetry. Audit independent of sampling.
- Reviewed forward-compatible migrations; no production db push/destructive seed/default admin.

## Development workflow

Story and acceptance → resolve dependencies → tests including negative/race cases → smallest
vertical slice → checks → update contracts/schema/security/tracker → review/demo → acceptance.
Commit cohesive changes to the current assigned branch; do not switch/create another branch
in this Arena session. PR from current branch when requested; no automatic production release.

Installed toolchain: supported Node 22, npm 11 with committed lockfile, Prettier, ESLint,
TypeScript, Vitest, Playwright and axe. Typecheck regenerates Next route types before tsc. Commit prefixes: docs/feat/fix/test/chore with story ID when useful.

Current CI definitions: docs validation and locked install/format/lint/typecheck/schema,
real PostgreSQL integration, audit, migration, preview seed, build and desktop/mobile
Playwright with accessibility sampling. Hosted runs and required checks are unverified;
regional performance, full security and recovery gates are still pending. Pin external action revisions;
no write permission without need. Hosted CI execution is separate evidence from a local pass.
