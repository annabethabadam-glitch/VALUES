import { z } from "zod";
export const realmSchema = z.enum(["buyer", "seller", "staff"]);
export type Realm = z.infer<typeof realmSchema>;
export const permissions = [
  "sellers.review",
  "sellers.suspend",
  "products.moderate",
  "categories.manage",
  "buyers.manage",
  "support.manage",
  "reports.read",
  "audit.read",
  "staff.manage",
  "security.manage",
] as const;
export type Permission = (typeof permissions)[number];
export function hasPermission(
  role: string,
  grants: string[],
  permission: Permission,
): boolean {
  return (
    permissions.includes(permission) &&
    (role === "SUPER_ADMIN" ||
      (role === "ADMIN" && grants.includes(permission)))
  );
}
export const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(12).max(128),
});
export const registrationSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(80),
});
export const emailSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
});
export class IdentityError extends Error {
  constructor(
    public code:
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "MFA_REQUIRED"
      | "UNAVAILABLE"
      | "RATE_LIMITED",
    public status: number,
  ) {
    super(code);
  }
}
export type IdentityEnvironment = Record<string, string | undefined>;
export function identityConfig(env: IdentityEnvironment = process.env) {
  const secret = env.AUTH_SECRET;
  if (!secret || secret.length < 48)
    throw new IdentityError("UNAVAILABLE", 503);
  // Local mail is the only delivery adapter in this increment. Production fails closed.
  if (
    env.AUTH_EMAIL_MODE !== "local" ||
    env.APP_ENV === "production" ||
    env.VERCEL
  )
    throw new IdentityError("UNAVAILABLE", 503);
  const origin = new URL(
    env.AUTH_BASE_URL ?? env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  );
  if (
    origin.username ||
    origin.password ||
    !["http:", "https:"].includes(origin.protocol) ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  )
    throw new IdentityError("UNAVAILABLE", 503);
  if (
    origin.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(origin.hostname)
  )
    throw new IdentityError("UNAVAILABLE", 503);
  const trusted = [
    origin.origin,
    ...(env.AUTH_TRUSTED_ORIGINS ?? "")
      .split(",")
      .filter(Boolean)
      .map((s) => {
        const u = new URL(s.trim());
        if (
          u.origin !== s.trim() ||
          u.username ||
          u.password ||
          !["http:", "https:"].includes(u.protocol) ||
          (u.protocol !== "https:" &&
            !["localhost", "127.0.0.1"].includes(u.hostname))
        )
          throw new IdentityError("UNAVAILABLE", 503);
        return u.origin;
      }),
  ];
  return {
    secret,
    origin: origin.origin,
    trusted,
    secure: origin.protocol === "https:",
    mailDir: env.AUTH_LOCAL_MAIL_DIR ?? ".local/auth-mail",
  };
}
