import { findIdentity } from "./repository";
import "server-only";
import type { PrismaClient } from "@prisma/client";
import { getDb } from "@/platform/db/client";
import { createRealmAuth } from "./auth";
import {
  hasPermission,
  IdentityError,
  type Realm,
  type Permission,
  type IdentityEnvironment,
} from "./policy";
export async function requireIdentity(
  realm: Realm,
  headers: Headers,
  options: {
    permission?: Permission;
    allowStaffSetup?: boolean;
    env?: IdentityEnvironment;
    db?: PrismaClient;
  } = {},
) {
  const db = options.db ?? getDb();
  const session = await createRealmAuth(
    realm,
    options.env ?? process.env,
    db,
  ).api.getSession({ headers });
  if (!session) throw new IdentityError("UNAUTHENTICATED", 401);
  const identity = await findIdentity(db, realm, session.user.id);
  if (!identity?.active || !identity.emailVerified)
    throw new IdentityError("FORBIDDEN", 403);
  if (realm !== "staff") {
    if (options.permission) throw new IdentityError("FORBIDDEN", 403);
    return {
      ...identity,
      realm,
      role: realm,
      grants: [] as string[],
      mfaReady: false,
      sessionId: session.session.id,
    };
  }
  const staff = await db.staffIdentity.findUniqueOrThrow({
    where: { id: identity.id },
    select: { role: true, grants: true, twoFactorEnabled: true },
  });
  const proof = await db.staffSession.findUnique({
    where: { id: session.session.id },
    select: { mfaVerifiedAt: true, lastActiveAt: true },
  });
  if (!options.allowStaffSetup) {
    if (!staff.twoFactorEnabled || !proof?.mfaVerifiedAt)
      throw new IdentityError("MFA_REQUIRED", 403);
    if (Date.now() - proof.lastActiveAt.getTime() > 900000) {
      await db.staffSession.deleteMany({ where: { id: session.session.id } });
      throw new IdentityError("UNAUTHENTICATED", 401);
    }
    await db.staffSession.update({
      where: { id: session.session.id },
      data: { lastActiveAt: new Date() },
    });
  }
  if (
    options.permission &&
    (options.allowStaffSetup ||
      !hasPermission(staff.role, staff.grants, options.permission))
  )
    throw new IdentityError("FORBIDDEN", 403);
  return {
    ...identity,
    realm,
    role: staff.role,
    grants: staff.grants,
    mfaReady: staff.twoFactorEnabled && !!proof?.mfaVerifiedAt,
    sessionId: session.session.id,
  };
}
