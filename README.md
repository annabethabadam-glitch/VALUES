# VALUES

**Discover. Create. Exchange.** A digital-first multi-vendor marketplace in development.

## Current increment: glass marketplace + local creator drafts, not a commercial launch

- Responsive violet/teal glass marketplace; light/dark follows the device automatically.
- Dedicated category landing pages, hero/header search and server search/filter/sort/pagination.
- Real browser-local product files, design previews and saved metadata drafts at `/seller/products/new`.
- Canonicals, social cards, truthful JSON-LD/visible answers, production-gated sitemap/robots and an experimental `/llms.txt`.
- PostgreSQL/Prisma catalog, safe public DTOs, publication and active-seller visibility rules.
- Product details and public storefronts; original educational journal.
- Browser-local inspiration collection, not an authenticated wishlist.
- Sentry SDK/error hooks with conservative event scrubbing; disabled without configured DSNs.
- Unit, real PostgreSQL integration and desktop/mobile browser tests.

**Not implemented:** buyer/seller/staff authentication, live seller onboarding/moderation,
private cloud uploads/downloads, cart/checkout/payments, ledger/payouts/referrals and messaging.
The account and selling pages explain this instead of collecting unhandled credentials.
Both `/login` and `/signup` include “I’m a buyer” and “I’m a seller” choices, linking to
separate buyer/seller entry routes. Selection remains consistent when switching modes;
this is navigation only, not working authentication or a role/permission switch.

Preview listings are fictional concepts with original artwork and illustrative USD prices;
not real inventory, sellers, files or sales. Production excludes concept rows. There is
no fallback sample repository when PostgreSQL is unavailable. Preview indexing is blocked;
production requires explicit launch approval/configuration before public pages can be indexed.

### Preparing a digital product

Choose **Upload a design** or open `/seller/products/new`. Attach product files (PDF/ZIP/FIG/PSD/
fonts and other supported formats), optional PNG/JPG/WebP previews, a title, category and description.
Save, reopen or delete actual files and metadata using this browser’s IndexedDB. Limits: 25 MB
per file, 50 MB combined, 12 attachments per draft. Files are **not sent to a server, scanned,
published or sold**. Browser eviction, cleared site data, different origins/devices and shared
browsers affect access. Keep your originals and avoid confidential material on shared devices.
Authenticated private cloud upload/moderation remains a separate future increment.

### Discoverability and themes

Theme is pure `prefers-color-scheme`, with no preference cookie or first-paint theme script.
SEO/AEO/GEO here means technical search/answer/generative-engine discoverability, not a
ranking or AI-citation guarantee. See [discoverability operations](docs/discoverability.md).

## Run locally

Node 22.14+ (22.x), npm 11.14.1, Python 3.10+ for docs checks. Use the committed lockfile.

```sh
npm ci
npm run db:local
```

Keep the local database terminal running. On a fresh checkout this creates ignored local
credentials and `.env`, and binds PostgreSQL to loopback port 5433. Data stays in ignored
`.local/`; it is not production infrastructure and is not guaranteed across sandbox resets.
If `.env` already exists it is not overwritten; configure it deliberately or use an external DB.

In another terminal:

```sh
npm run db:migrate:local
npm run db:seed:preview
npm run dev
```

Open the live preview or http://localhost:3000. For an existing external development DB,
copy `.env.example`, configure DATABASE_URL, keep CATALOG_MODE=live for real inventory,
and apply reviewed migrations with `npm run db:migrate`. Preview seeding refuses remote
or production databases. Do not run local migration helper against a Prisma-managed DB;
use a fresh local cluster or reconcile migration history explicitly.

## Quality checks

```sh
npm run format:check
npm run lint
npm run typecheck
npm run db:validate
npm test
npm run build
npm audit --audit-level=high
python3 scripts/check_docs.py
```

With a running explicitly seeded preview and installed Chromium:

```sh
npx playwright install chromium
npm run test:e2e
```

Integration tests create/drop a separate disposable local database. They explicitly skip
without a loopback TEST_DATABASE_URL or DATABASE_URL; a skipped suite is not evidence of
DB correctness. See [deployment notes](docs/deployment-guide.md) for restricted-network
Prisma limitations and [test evidence](docs/progress-tracker.md) for actual runs.

## Project documentation

[Overview/decisions](docs/project-overview.md) · [Architecture](docs/architecture.md) ·
[Requirements](docs/product-requirements.md) · [Schema](docs/database-schema.md) ·
[API](docs/api-documentation.md) · [Design](docs/ui-rules.md) · [Roadmap](docs/build-plan.md) ·
[Progress](docs/progress-tracker.md)

Legal entity/launch markets, gateway/currency, reward economics, cloud storage and payout
policy are still owner decisions. No Vercel production resources or external paid services
have been provisioned. A successful local build is not proof of a production deployment.
