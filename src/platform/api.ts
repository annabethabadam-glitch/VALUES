import * as Sentry from "@sentry/nextjs";
import { ZodError } from "zod";
export function apiError(error: unknown): Response {
  const requestId = crypto.randomUUID();
  if (error instanceof ZodError)
    return Response.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: "Check the search filters.",
          fields: error.flatten().fieldErrors,
        },
        requestId,
      },
      { status: 400 },
    );
  Sentry.captureException(new Error("Catalog operation failed"), {
    tags: { requestId, area: "catalog" },
  });
  return Response.json(
    {
      error: {
        code: "CATALOG_UNAVAILABLE",
        message: "The catalog is temporarily unavailable. Please try again.",
      },
      requestId,
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
