# VALUES

**Discover. Create. Exchange.**

An independent multi-vendor marketplace for digital products, creative assets and
downloadable resources. Shopify-inspired commerce management, Etsy-inspired discovery,
original VALUES identity.

## Current stage: architecture review, not an application

This repository contains the initial planning pack and development folder structure.
There is no runnable marketplace, configured payment/storage/auth provider, Sentry
integration or Vercel deployment yet. Application implementation awaits owner approval.

**Start with [the review packet](docs/project-overview.md).**

- [System architecture](docs/architecture.md)
- [Product requirements and launch gates](docs/product-requirements.md)
- [Logical database schema](docs/database-schema.md)
- [UI/UX design direction](docs/ui-rules.md)
- [Sprint roadmap](docs/build-plan.md)
- [Sprint 0 backlog](docs/sprint-backlog.md)
- [Current progress](docs/progress-tracker.md)

The review packet indexes all sixteen required project documents plus reference research.
Commercial choices still needing approval include legal entity/launch markets, gateway,
currency, referral terms, cloud storage and seller payout structure.

## Validate the planning pack

Python 3.10+; no third-party dependencies:

```sh
python3 scripts/check_docs.py
git diff --check
```

The documentation workflow runs the same check. This is not application, payment or
security test coverage. No npm build/test commands exist before approved scaffolding.
