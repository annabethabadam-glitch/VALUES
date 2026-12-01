# End-to-end tests

Status: Playwright desktop/mobile public discovery, search/filter recovery, product/store,
local saves, journal/404 and mobile dialog/layout tests and automated axe sampling implemented. Requires a running app
with explicitly seeded local preview catalog. No payment/auth journey is claimed.

Additional device-theme light/dark axe samples, category landing/hero search, actual local blob persistence/reload/delete, unsafe preview rejection, unavailable storage and noindex/schema checks are implemented.

Development buyer verification/login/logout and staff enrollment/subsequent MFA are exercised against the actual local backend. Test identities are cleaned up; audit actor records remain append-only.
