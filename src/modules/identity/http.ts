import "server-only";
import { createHmac } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { getDb } from "@/platform/db/client";
import { createRealmAuth } from "./auth";
import { tokenDigest } from "./mail";
import {
  identityConfig,
  IdentityError,
  realmSchema,
  registrationSchema,
  credentialsSchema,
  emailSchema,
  type IdentityEnvironment,
} from "./policy";
import { z } from "zod";
const commonPost = new Set([
  "sign-in/email",
  "sign-up/email",
  "sign-out",
  "request-password-reset",
  "reset-password",
  "send-verification-email",
  "revoke-sessions",
]);
const staffPost = new Set([
  "two-factor/enable",
  "two-factor/verify-totp",
  "two-factor/verify-backup-code",
]);
const safeHeaders = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};
export function identityResponse(data: unknown, status = 200) {
  return Response.json(data, { status, headers: safeHeaders });
}
export async function admitAuthRequest(
  db: PrismaClient,
  key: string,
  max: number,
  seconds: number,
) {
  const rows = await db.$queryRaw<
    { count: number }[]
  >`INSERT INTO "AuthThrottle" ("key","count","expiresAt") VALUES (${key},1,NOW()+${seconds}*INTERVAL '1 second') ON CONFLICT ("key") DO UPDATE SET "count"=CASE WHEN "AuthThrottle"."expiresAt"<=NOW() THEN 1 ELSE "AuthThrottle"."count"+1 END,"expiresAt"=CASE WHEN "AuthThrottle"."expiresAt"<=NOW() THEN NOW()+${seconds}*INTERVAL '1 second' ELSE "AuthThrottle"."expiresAt" END RETURNING "count"`;
  if (rows[0].count > max) throw new IdentityError("RATE_LIMITED", 429);
}
export async function boundedJson(request: Request) {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .match(/^application\/json(?:;|$)/)
  )
    throw new Error("INVALID_BODY");
  if (Number(request.headers.get("content-length") ?? 0) > 16384)
    throw new Error("INVALID_BODY");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_BODY");
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        throw new Error("INVALID_BODY");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
export async function handleAuth(
  request: Request,
  rawRealm: string,
  path: string[],
  env: IdentityEnvironment = process.env,
  db?: PrismaClient,
) {
  try {
    const parsed = realmSchema.safeParse(rawRealm);
    if (!parsed.success) return identityResponse({ error: "NOT_FOUND" }, 404);
    const realm = parsed.data;
    const route = path.join("/");
    const isPost = request.method === "POST";
    if (
      !(isPost
        ? commonPost.has(route) || (realm === "staff" && staffPost.has(route))
        : request.method === "GET" && route === "verify-email") ||
      (realm === "staff" && route === "sign-up/email")
    )
      return identityResponse({ error: "NOT_FOUND" }, 404);
    const config = identityConfig(env);
    db ??= getDb();
    if (isPost && !config.trusted.includes(request.headers.get("origin") ?? ""))
      return identityResponse({ error: "ORIGIN_DENIED" }, 403);
    await admitAuthRequest(db, `global:${realm}`, 120, 60);
    let body: Record<string, unknown> | undefined;
    if (isPost) {
      const input = await boundedJson(request);
      if (route === "sign-up/email")
        body = {
          ...registrationSchema.parse(input),
          callbackURL: `/${realm}/login?verified=1`,
        };
      else if (route === "sign-in/email")
        body = { ...credentialsSchema.parse(input), rememberMe: false };
      else if (route === "request-password-reset")
        body = {
          ...emailSchema.parse(input),
          redirectTo: `/${realm}/reset-password`,
        };
      else if (route === "send-verification-email")
        body = {
          ...emailSchema.parse(input),
          callbackURL: `/${realm}/login?verified=1`,
        };
      else if (route === "reset-password")
        body = z
          .object({
            token: z.string().min(1).max(512),
            newPassword: z.string().min(12).max(128),
          })
          .parse(input);
      else if (route === "two-factor/enable")
        body = {
          ...z.object({ password: z.string().min(1).max(128) }).parse(input),
          method: "totp",
        };
      else if (route.startsWith("two-factor/verify-"))
        body = {
          ...z.object({ code: z.string().min(6).max(32) }).parse(input),
          trustDevice: false,
        };
      else body = {};
      const target =
        typeof body.email === "string"
          ? body.email
          : (request.headers.get("cookie") ?? "")
              .split(";")
              .map((s) => s.trim())
              .filter(
                (s) =>
                  s.startsWith(`values-${realm}.session_token=`) ||
                  s.startsWith(`__Secure-values-${realm}.session_token=`) ||
                  s.startsWith(`values-${realm}.two_factor=`) ||
                  s.startsWith(`__Secure-values-${realm}.two_factor=`),
              )
              .sort()
              .join(";") || "anonymous";
      const digest = createHmac("sha256", config.secret)
        .update(`${realm}:${target}`)
        .digest("hex");
      await admitAuthRequest(db, `actor:${realm}:${digest}`, 20, 900);
    }
    const url = new URL(request.url);
    if (route === "verify-email") {
      const token = url.searchParams.get("token");
      if (!token || token.length > 4096)
        return identityResponse({ error: "INVALID_TOKEN" }, 400);
      const claimed = await db.authEmailTicket.updateMany({
        where: {
          digest: tokenDigest(token),
          realm,
          consumedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { consumedAt: new Date() },
      });
      if (!claimed.count)
        return identityResponse({ error: "INVALID_TOKEN" }, 400);
      url.searchParams.set(
        "callbackURL",
        `${config.origin}/${realm}/login?verified=1`,
      );
    }
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    const forwarded = new Request(url, {
      method: request.method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const auth = createRealmAuth(realm, env, db);
    const signingOut = ["sign-out", "revoke-sessions"].includes(route);
    const prior = signingOut ? await auth.api.getSession({ headers }) : null;
    const result = await auth.handler(forwarded);
    if (result.ok && prior && signingOut)
      await db.identityAudit.create({
        data: {
          realm,
          actorId: prior.user.id,
          event: route === "sign-out" ? "session.revoked" : "sessions.revoked",
        },
      });
    for (const [key, value] of Object.entries(safeHeaders))
      result.headers.set(key, value);
    // Browser sessions use HttpOnly cookies, not a token returned for JS persistence.
    if (
      result.status >= 200 &&
      result.status < 300 &&
      result.status !== 204 &&
      result.headers.get("content-type")?.includes("application/json")
    ) {
      const data = await result.json();
      if (data?.session && typeof data.session === "object")
        delete data.session.token;
      if (data && typeof data === "object") delete data.token;
      const out = new Response(JSON.stringify(data), {
        status: result.status,
        headers: result.headers,
      });
      return out;
    }
    return result;
  } catch (error) {
    if (error instanceof IdentityError)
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
