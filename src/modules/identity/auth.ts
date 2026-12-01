import { findIdentity } from "./repository";
import "server-only";
import { createHmac } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { twoFactor } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import type { PrismaClient } from "@prisma/client";
import { getDb } from "@/platform/db/client";
import { identityConfig, type Realm, type IdentityEnvironment } from "./policy";
import { deliverIdentityMail } from "./mail";
export function createRealmAuth(
  realm: Realm,
  env: IdentityEnvironment = process.env,
  db: PrismaClient = getDb(),
) {
  const c = identityConfig(env);
  const prefix = realm[0].toUpperCase() + realm.slice(1);
  return betterAuth({
    appName: `VALUES ${prefix}`,
    baseURL: c.origin,
    basePath: `/api/auth/${realm}`,
    secret: createHmac("sha256", c.secret)
      .update(`values:auth:${realm}:v1`)
      .digest("hex"),
    trustedOrigins: c.trusted,
    telemetry: { enabled: false },
    logger: { disabled: true },
    database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
    advanced: {
      cookiePrefix: `values-${realm}`,
      useSecureCookies: c.secure,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: c.secure,
        path: "/",
      },
      database: { generateId: "uuid" },
      ipAddress: { disableIpTracking: true },
    },
    user: { modelName: `${prefix}Identity` },
    account: {
      modelName: `${prefix}Credential`,
      accountLinking: { enabled: false },
    },
    verification: {
      modelName: `${prefix}Verification`,
      storeIdentifier: "hashed",
    },
    session: {
      modelName: `${prefix}Session`,
      expiresIn: realm === "staff" ? 1800 : 86400,
      disableSessionRefresh: realm === "staff",
      updateAge: 300,
      cookieCache: { enabled: false },
      freshAge: 300,
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: realm === "staff",
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      autoSignIn: false,
      resetPasswordTokenExpiresIn: 900,
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: async ({ user }) => {
        await db.identityAudit.create({
          data: { realm, actorId: user.id, event: "password.reset" },
        });
      },
      sendResetPassword: async ({ user, token }) =>
        deliverIdentityMail(
          db,
          realm,
          "reset",
          user.email,
          `${c.origin}/${realm}/reset-password?token=${encodeURIComponent(token)}`,
          env,
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      afterEmailVerification: async (user) => {
        await db.identityAudit.create({
          data: { realm, actorId: user.id, event: "email.verified" },
        });
      },
      sendVerificationEmail: async ({ user, url }) =>
        deliverIdentityMail(db, realm, "verify", user.email, url, env),
    },
    plugins:
      realm === "staff"
        ? [
            twoFactor({
              issuer: "VALUES Staff",
              twoFactorTable: "StaffTwoFactor",
              twoFactorCookieMaxAge: 300,
              backupCodeOptions: { storeBackupCodes: "encrypted" },
              accountLockout: {
                enabled: true,
                maxFailedAttempts: 5,
                durationSeconds: 900,
              },
            }),
          ]
        : [],
    // Atomic shared PostgreSQL admission limits are applied by our only public route wrapper.
    rateLimit: { enabled: false },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await findIdentity(db, realm, session.userId);
            if (!user?.active || !user.emailVerified)
              throw new APIError("FORBIDDEN", {
                message: "Account access is unavailable.",
              });
          },
        },
      },
      user: {
        create: {
          after: async (user) => {
            await db.identityAudit.create({
              data: { realm, actorId: user.id, event: "identity.created" },
            });
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        const result = ctx.context.returned;
        if (result instanceof APIError || !result || typeof result !== "object")
          return;
        const current = ctx.context.newSession ?? ctx.context.session;
        if (
          realm === "staff" &&
          [
            "/two-factor/verify-totp",
            "/two-factor/verify-backup-code",
          ].includes(ctx.path) &&
          "token" in result &&
          current
        ) {
          await db.$transaction(async (tx) => {
            await tx.staffSession.updateMany({
              where: { id: current.session.id },
              data: { mfaVerifiedAt: new Date(), lastActiveAt: new Date() },
            });
            await tx.identityAudit.create({
              data: {
                realm,
                actorId: current.user.id,
                event: "staff.mfa.verified",
              },
            });
          });
        }
        if (
          ctx.path === "/sign-in/email" &&
          current &&
          !("twoFactorRedirect" in result)
        )
          await db.identityAudit.create({
            data: { realm, actorId: current.user.id, event: "session.created" },
          });
      }),
    },
  });
}
// No process-global auth cache: tests, secret rotations and runtime configuration are not silently reused.
export function getRealmAuth(realm: Realm) {
  return createRealmAuth(realm);
}
