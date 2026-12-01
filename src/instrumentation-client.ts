import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "./platform/monitoring/privacy";
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  tracesSampleRate: 0,
  beforeSend: scrubEvent,
  beforeBreadcrumb: () => null,
});
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
