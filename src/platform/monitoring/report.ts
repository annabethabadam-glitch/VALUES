import "server-only";
import * as Sentry from "@sentry/nextjs";
export function reportCatalogFailure(): void {
  // Never forward raw database/provider exceptions: they can contain connection details.
  Sentry.captureException(new Error("Catalog operation failed"));
}
