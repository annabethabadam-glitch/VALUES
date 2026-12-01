# Coding standards and development workflow

Status: planning rules now; application toolchain is added only after review approval.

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

Only scope READMEs are present in application directories. Within real modules add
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

Proposed toolchain: supported Node LTS pinned after compatibility check; npm committed lockfile,
Prettier, ESLint, TypeScript, Vitest and Playwright. These application commands are not installed
or claimed runnable yet. Commit prefixes: docs/feat/fix/test/chore with story ID when useful.

Current CI: Python documentation validation only, read-only permissions. After scaffold:
locked `npm ci`, lint/typecheck/unit, real PostgreSQL integration, Playwright/build and
security/accessibility/performance gates. Pin external action revisions when adding actions;
no write permission without need. Hosted CI execution is separate evidence from a local pass.
