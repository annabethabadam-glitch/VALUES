import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "./src/platform/monitoring/privacy";
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN),
  environment: process.env.SENTRY_ENVIRONMENT ?? "development",
  tracesSampleRate: 0,
  beforeSend: scrubEvent,
  beforeBreadcrumb: () => null,
});
