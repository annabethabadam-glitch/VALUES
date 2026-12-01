# End-to-end tests

Status: Playwright desktop/mobile public discovery, search/filter recovery, product/store,
local saves, journal/404 and mobile dialog/layout tests and automated axe sampling implemented. Requires a running app
with explicitly seeded local preview catalog. No payment journey is claimed; local development identity journeys are covered below.

Additional device-theme light/dark axe samples, category landing/hero search, actual local blob persistence/reload/delete, unsafe preview rejection, unavailable storage and noindex/schema checks are implemented.

Development buyer verification/login/logout and staff enrollment/subsequent MFA are exercised against the actual local backend. Test identities are cleaned up; audit actor records remain append-only.

Staff management adds desktop/mobile Super Admin and separate recipient contexts, private invitation acceptance/MFA, forbidden Admin management, last-owner denial, recent-MFA step-up, permission update/session invalidation, cancellation/audit, viewport and light/dark axe samples. These use local-only disposable test identities and remove invitation FK rows before issuer cleanup, retaining opaque append-only audit. Run only against an isolated local development DB without another eligible Super Admin for the last-owner browser case.

Four-login refinement adds explicit chooser/form routes, restricted signup, staff-alias
private headers/noindex, light/dark axe/viewport checks and real Admin login via both staff
sections with Super Admin escalation denied. Legacy common staff login remains exercised
by staff-management tests. See progress tracker for targeted versus full-suite run evidence.
