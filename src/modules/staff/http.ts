import "server-only";
import { z } from "zod";
import { getDb } from "@/platform/db/client";
import type { PrismaClient } from "@prisma/client";
import {
  identityConfig,
  IdentityError,
  type IdentityEnvironment,
} from "@/modules/identity/policy";
import {
  identityResponse,
  boundedJson,
  admitAuthRequest,
} from "@/modules/identity/http";
import { StaffError, teamQuerySchema } from "./contracts";
import {
  listTeam,
  inviteStaff,
  updateStaff,
  revokeStaffSessions,
  cancelStaffInvitation,
  acceptStaffInvitation,
} from "./service";
export async function handleStaff(
  request: Request,
  path: string[],
  env: IdentityEnvironment = process.env,
  db?: PrismaClient,
) {
  try {
    const route = path.join("/");
    const get = request.method === "GET",
      post = request.method === "POST";
    if (!(
      (get && route === "team") ||
      (post &&
        [
          "invitations",
          "invitations/accept",
          "member",
          "revoke-sessions",
          "cancel-invitation",
        ].includes(route))
    ))
      return identityResponse({ error: "NOT_FOUND" }, 404);
    const config = identityConfig(env);
    db ??= getDb();
    if (post && !config.trusted.includes(request.headers.get("origin") ?? ""))
      return identityResponse({ error: "ORIGIN_DENIED" }, 403);
    await admitAuthRequest(db, "staff-management:global", 120, 60);
    const options = { db, env };
    if (get) {
      const q = teamQuerySchema.parse(
        Object.fromEntries(new URL(request.url).searchParams),
      );
      return identityResponse({
        data: await listTeam(request.headers, q.page, options),
      });
    }
    const body = await boundedJson(request);
    if (route === "invitations/accept") {
      await admitAuthRequest(db, "staff-invitations:accept", 20, 60);
      return identityResponse(await acceptStaffInvitation(body, options));
    }
    // Authentication and current authority are rechecked inside each service transaction.
    if (route === "invitations")
      return identityResponse(
        await inviteStaff(request.headers, body, options),
        201,
      );
    const { id, ...input } = z
      .object({ id: z.uuid() })
      .passthrough()
      .parse(body);
    if (route === "member")
      return identityResponse(
        await updateStaff(request.headers, id, input, options),
      );
    if (route === "revoke-sessions")
      return identityResponse(
        await revokeStaffSessions(request.headers, id, input, options),
      );
    return identityResponse(
      await cancelStaffInvitation(request.headers, id, input, options),
    );
  } catch (error) {
    if (error instanceof IdentityError || error instanceof StaffError)
      return identityResponse({ error: error.code }, error.status);
    if (
      error instanceof z.ZodError ||
      error instanceof SyntaxError ||
      (error instanceof Error && error.message === "INVALID_BODY")
    )
      return identityResponse({ error: "INVALID_INPUT" }, 400);
    return identityResponse({ error: "UNAVAILABLE" }, 503);
  }
}
