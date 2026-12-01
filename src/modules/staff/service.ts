import "server-only";
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { getDb } from "@/platform/db/client";
import { requireIdentity } from "@/modules/identity/authorization";
import {
  identityConfig,
  IdentityError,
  type IdentityEnvironment,
} from "@/modules/identity/policy";
import { admitAuthRequest } from "@/modules/identity/http";
import { tokenDigest, deliverLocalMail } from "@/modules/identity/mail";
import {
  inviteSchema,
  updateStaffSchema,
  revisionReasonSchema,
  acceptInviteSchema,
  StaffError,
} from "./contracts";
type Options = { env?: IdentityEnvironment; db?: PrismaClient };
const staffSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  grants: true,
  active: true,
  emailVerified: true,
  twoFactorEnabled: true,
  revision: true,
  createdAt: true,
} as const;
const invitationSelect = {
  id: true,
  email: true,
  role: true,
  grants: true,
  invitedBy: true,
  revision: true,
  createdAt: true,
  expiresAt: true,
  acceptedAt: true,
  cancelledAt: true,
} as const;
const eligible = {
  role: "SUPER_ADMIN" as const,
  active: true,
  emailVerified: true,
  twoFactorEnabled: true,
};
function snapshot(u: { role: string; grants: string[]; active: boolean }) {
  return { role: u.role, grants: u.grants, active: u.active };
}
async function audit(
  tx: Prisma.TransactionClient,
  actorId: string,
  event: string,
  targetId: string,
  reason: string,
  changes?: Prisma.InputJsonValue,
) {
  await tx.identityAudit.create({
    data: {
      realm: "staff",
      actorId,
      event,
      targetId,
      reason,
      ...(changes ? { changes } : {}),
    },
  });
}
// Every public service authenticates itself. No caller-supplied actor/owner/role is authority.
async function authorized<T>(
  headers: Headers,
  recent: boolean,
  options: Options,
  action: (tx: Prisma.TransactionClient, actorId: string) => Promise<T>,
): Promise<T> {
  const db = options.db ?? getDb();
  const actor = await requireIdentity("staff", headers, {
    db,
    env: options.env,
  });
  if (actor.role !== "SUPER_ADMIN") throw new StaffError("FORBIDDEN", 403);
  if (recent)
    await admitAuthRequest(db, `staff-management:actor:${actor.id}`, 30, 900);
  return db.$transaction(
    async (tx) => {
      // Serializes role changes, accepts, cancellations and owner-count checks across app instances.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(76829432)`;
      const fresh = await tx.staffIdentity.findUnique({
        where: { id: actor.id },
      });
      const proof = await tx.staffSession.findUnique({
        where: { id: actor.sessionId },
      });
      if (
        !fresh?.active ||
        fresh.role !== "SUPER_ADMIN" ||
        !fresh.emailVerified ||
        !fresh.twoFactorEnabled
      )
        throw new StaffError("FORBIDDEN", 403);
      if (
        !proof ||
        proof.userId !== actor.id ||
        proof.expiresAt <= new Date() ||
        !proof.mfaVerifiedAt ||
        Date.now() - proof.lastActiveAt.getTime() > 900000
      )
        throw new IdentityError("UNAUTHENTICATED", 401);
      if (recent && Date.now() - proof.mfaVerifiedAt.getTime() > 300000)
        throw new StaffError("RECENT_MFA_REQUIRED", 403);
      return action(tx, actor.id);
    },
    { timeout: 10000 },
  );
}
export async function listTeam(
  headers: Headers,
  page = 1,
  options: Options = {},
) {
  if (!Number.isInteger(page) || page < 1 || page > 100)
    throw new StaffError("NOT_FOUND", 404);
  return authorized(headers, false, options, async (tx, actorId) => {
    const [members, total, invitations, events] = await Promise.all([
      tx.staffIdentity.findMany({
        select: staffSelect,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        skip: (page - 1) * 20,
        take: 20,
      }),
      tx.staffIdentity.count(),
      tx.staffInvitation.findMany({
        select: invitationSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 20,
      }),
      tx.identityAudit.findMany({
        where: { realm: "staff", targetId: { not: null } },
        select: {
          id: true,
          actorId: true,
          event: true,
          targetId: true,
          reason: true,
          changes: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 30,
      }),
    ]);
    return {
      actorId,
      members: members.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / 20)),
      invitations: invitations.map((i) => ({
        ...i,
        status: i.acceptedAt
          ? "Accepted"
          : i.cancelledAt
            ? "Cancelled"
            : i.expiresAt <= new Date()
              ? "Expired"
              : "Pending",
        createdAt: i.createdAt.toISOString(),
        expiresAt: i.expiresAt.toISOString(),
        acceptedAt: i.acceptedAt?.toISOString() ?? null,
        cancelledAt: i.cancelledAt?.toISOString() ?? null,
      })),
      events: events.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  });
}
export type TeamData = Awaited<ReturnType<typeof listTeam>>;
export async function inviteStaff(
  headers: Headers,
  input: unknown,
  options: Options = {},
) {
  const data = inviteSchema.parse(input);
  const env = options.env ?? process.env;
  const c = identityConfig(env);
  return authorized(headers, true, options, async (tx, actorId) => {
    if (
      await tx.staffIdentity.findUnique({
        where: { email: data.email },
        select: { id: true },
      })
    )
      throw new StaffError("CONFLICT", 409);
    const prior = await tx.staffInvitation.findMany({
      where: { email: data.email, acceptedAt: null, cancelledAt: null },
      select: { id: true },
    });
    for (const p of prior) {
      await tx.staffInvitation.update({
        where: { id: p.id },
        data: { cancelledAt: new Date(), revision: { increment: 1 } },
      });
      await audit(
        tx,
        actorId,
        "staff.invitation.superseded",
        p.id,
        data.reason,
      );
    }
    const token = randomBytes(32).toString("base64url");
    const invitation = await tx.staffInvitation.create({
      data: {
        digest: tokenDigest(token),
        email: data.email,
        role: data.role,
        grants: data.grants,
        invitedBy: actorId,
        expiresAt: new Date(Date.now() + 72 * 3600000),
      },
      select: invitationSelect,
    });
    await audit(
      tx,
      actorId,
      "staff.invitation.created",
      invitation.id,
      data.reason,
      { role: data.role, grants: data.grants },
    );
    // The only transport is a private local file. On write failure DB changes roll back.
    // A commit failure can leave an unusable local artifact; production needs a real outbox.
    await deliverLocalMail(
      "staff",
      "staff-invitation",
      data.email,
      `${c.origin}/staff/accept-invitation?token=${token}`,
      env,
    );
    return { id: invitation.id, delivery: "local-operator" as const };
  });
}
export async function updateStaff(
  headers: Headers,
  targetId: string,
  input: unknown,
  options: Options = {},
) {
  const data = updateStaffSchema.parse(input);
  return authorized(headers, true, options, async (tx, actorId) => {
    const target = await tx.staffIdentity.findUnique({
      where: { id: targetId },
      select: staffSelect,
    });
    if (!target) throw new StaffError("NOT_FOUND", 404);
    if (target.revision !== data.expectedRevision)
      throw new StaffError("CONFLICT", 409);
    const losesOwner =
      target.role === "SUPER_ADMIN" &&
      target.active &&
      target.emailVerified &&
      target.twoFactorEnabled &&
      (data.role !== "SUPER_ADMIN" || !data.active);
    if (losesOwner && (await tx.staffIdentity.count({ where: eligible })) <= 1)
      throw new StaffError("LAST_SUPER_ADMIN", 409);
    const before = snapshot(target);
    const after = snapshot(data);
    if (JSON.stringify(before) === JSON.stringify(after))
      throw new StaffError("CONFLICT", 409);
    const updated = await tx.staffIdentity.update({
      where: { id: targetId },
      data: {
        role: data.role,
        grants: data.grants,
        active: data.active,
        revision: { increment: 1 },
      },
      select: staffSelect,
    });
    const revoked = await tx.staffSession.deleteMany({
      where: { userId: targetId },
    });
    let cancelled = 0;
    if (!data.active || data.role !== "SUPER_ADMIN")
      cancelled = (
        await tx.staffInvitation.updateMany({
          where: { invitedBy: targetId, acceptedAt: null, cancelledAt: null },
          data: { cancelledAt: new Date(), revision: { increment: 1 } },
        })
      ).count;
    await audit(tx, actorId, "staff.authority.updated", targetId, data.reason, {
      before,
      after,
      revokedSessions: revoked.count,
      cancelledInvitations: cancelled,
    });
    return {
      id: updated.id,
      revision: updated.revision,
      selfChanged: targetId === actorId,
    };
  });
}
export async function revokeStaffSessions(
  headers: Headers,
  targetId: string,
  input: unknown,
  options: Options = {},
) {
  const data = revisionReasonSchema.parse(input);
  return authorized(headers, true, options, async (tx, actorId) => {
    const target = await tx.staffIdentity.findUnique({
      where: { id: targetId },
      select: { revision: true },
    });
    if (!target) throw new StaffError("NOT_FOUND", 404);
    if (target.revision !== data.expectedRevision)
      throw new StaffError("CONFLICT", 409);
    const revoked = await tx.staffSession.deleteMany({
      where: { userId: targetId },
    });
    await tx.staffIdentity.update({
      where: { id: targetId },
      data: { revision: { increment: 1 } },
    });
    await audit(tx, actorId, "staff.sessions.revoked", targetId, data.reason, {
      count: revoked.count,
    });
    return { count: revoked.count, selfChanged: targetId === actorId };
  });
}
export async function cancelStaffInvitation(
  headers: Headers,
  id: string,
  input: unknown,
  options: Options = {},
) {
  const data = revisionReasonSchema.parse(input);
  return authorized(headers, true, options, async (tx, actorId) => {
    const i = await tx.staffInvitation.findUnique({
      where: { id },
      select: { revision: true, acceptedAt: true, cancelledAt: true },
    });
    if (!i) throw new StaffError("NOT_FOUND", 404);
    if (i.revision !== data.expectedRevision || i.acceptedAt || i.cancelledAt)
      throw new StaffError("CONFLICT", 409);
    await tx.staffInvitation.update({
      where: { id },
      data: { cancelledAt: new Date(), revision: { increment: 1 } },
    });
    await audit(tx, actorId, "staff.invitation.cancelled", id, data.reason);
    return { id };
  });
}
export async function acceptStaffInvitation(
  input: unknown,
  options: Options = {},
) {
  const data = acceptInviteSchema.parse(input);
  const db = options.db ?? getDb();
  identityConfig(options.env ?? process.env);
  const digest = tokenDigest(data.token);
  const candidate = await db.staffInvitation.findUnique({
    where: { digest },
    select: { expiresAt: true, acceptedAt: true, cancelledAt: true },
  });
  if (
    !candidate ||
    candidate.acceptedAt ||
    candidate.cancelledAt ||
    candidate.expiresAt <= new Date()
  )
    throw new StaffError("INVALID_INVITATION", 400);
  const password = await hashPassword(data.password);
  return db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(76829432)`;
      const invitation = await tx.staffInvitation.findUnique({
        where: { digest },
      });
      if (
        !invitation ||
        invitation.acceptedAt ||
        invitation.cancelledAt ||
        invitation.expiresAt <= new Date()
      )
        throw new StaffError("INVALID_INVITATION", 400);
      const issuer = await tx.staffIdentity.findUnique({
        where: { id: invitation.invitedBy },
      });
      if (
        !issuer?.active ||
        issuer.role !== "SUPER_ADMIN" ||
        !issuer.emailVerified ||
        !issuer.twoFactorEnabled ||
        (await tx.staffIdentity.findUnique({
          where: { email: invitation.email },
          select: { id: true },
        }))
      )
        throw new StaffError("INVALID_INVITATION", 400);
      // Link possession confirms this exact email only. It never modifies an existing account.
      const identity = await tx.staffIdentity.create({
        data: {
          name: data.name,
          email: invitation.email,
          emailVerified: true,
          role: invitation.role,
          grants: invitation.grants,
        },
        select: { id: true },
      });
      await tx.staffCredential.create({
        data: {
          providerId: "credential",
          accountId: identity.id,
          userId: identity.id,
          password,
        },
      });
      await tx.staffInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date(), revision: { increment: 1 } },
      });
      await audit(
        tx,
        identity.id,
        "staff.invitation.accepted",
        invitation.id,
        "Recipient accepted the invitation and set their own password.",
        { role: invitation.role, grants: invitation.grants },
      );
      return { status: "accepted" as const };
    },
    { timeout: 10000 },
  );
}
