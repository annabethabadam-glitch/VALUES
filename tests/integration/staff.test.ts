import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { Client } from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { beforeAll, afterAll, beforeEach, describe, it, expect } from "vitest";
import { handleAuth } from "@/modules/identity/http";
import { handleStaff } from "@/modules/staff/http";
import {
  listTeam,
  inviteStaff,
  updateStaff,
  revokeStaffSessions,
  cancelStaffInvitation,
  acceptStaffInvitation,
} from "@/modules/staff/service";
import { requireIdentity } from "@/modules/identity/authorization";
import { tokenDigest } from "@/modules/identity/mail";
import type { IdentityEnvironment } from "@/modules/identity/policy";
import { testTotp } from "../helpers/totp";
const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const safe =
  base &&
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname) &&
  process.env.APP_ENV !== "production";
const password = "A disposable staff test passphrase!",
  reason = "Reviewed access for this controlled test.";
const origin = "http://localhost:3000";
function cookies(r: Response) {
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
describe.skipIf(!safe)("controlled staff management on real PostgreSQL", () => {
  let db: PrismaClient,
    admin: Client,
    env: IdentityEnvironment,
    mailDir: string;
  const name = `staff_test_${randomUUID().replaceAll("-", "")}`;
  beforeAll(async () => {
    const u = new URL(base!);
    u.pathname = "/postgres";
    admin = new Client({ connectionString: u.toString() });
    await admin.connect();
    await admin.query(`CREATE DATABASE "${name}"`);
    u.pathname = `/${name}`;
    const c = new Client({ connectionString: u.toString() });
    await c.connect();
    try {
      for (const d of (await readdir("prisma/migrations"))
        .filter((s) => /^\d+_/.test(s))
        .sort())
        await c.query(
          await readFile(`prisma/migrations/${d}/migration.sql`, "utf8"),
        );
    } finally {
      await c.end();
    }
    db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: u.toString() }),
    });
    mailDir = await mkdtemp(`${tmpdir()}/values-staff-test-`);
    env = {
      APP_ENV: "test",
      AUTH_BASE_URL: origin,
      AUTH_SECRET: randomBytes(48).toString("hex"),
      AUTH_EMAIL_MODE: "local",
      AUTH_LOCAL_MAIL_DIR: mailDir,
    };
  });
  afterAll(async () => {
    await db?.$disconnect();
    if (admin) {
      await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
      await admin.end();
    }
    if (mailDir) await rm(mailDir, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await db.staffInvitation.deleteMany();
    await db.staffIdentity.deleteMany();
    await db.authThrottle.deleteMany();
  });
  function options() {
    return { db, env };
  }
  async function auth(path: string, body: unknown, cookie = "") {
    return handleAuth(
      new Request(`${origin}/api/auth/staff/${path}`, {
        method: "POST",
        headers: { origin, "content-type": "application/json", cookie },
        body: JSON.stringify(body),
      }),
      "staff",
      path.split("/"),
      env,
      db,
    );
  }
  async function staff(
    role: "ADMIN" | "SUPER_ADMIN" = "SUPER_ADMIN",
    enroll = true,
  ) {
    const user = await db.staffIdentity.create({
      data: {
        email: `${randomUUID()}@example.test`,
        name: "Test team member",
        emailVerified: true,
        role,
      },
    });
    await db.staffCredential.create({
      data: {
        accountId: user.id,
        userId: user.id,
        providerId: "credential",
        password: await hashPassword(password),
      },
    });
    const login = await auth("sign-in/email", { email: user.email, password });
    expect(login.status, await login.clone().text()).toBe(200);
    let cookie = cookies(login),
      secret = "";
    if (enroll) {
      const r = await auth("two-factor/enable", { password }, cookie);
      expect(r.status).toBe(200);
      secret = new URL((await r.json()).totpURI).searchParams.get("secret")!;
      const v = await auth(
        "two-factor/verify-totp",
        { code: testTotp(secret) },
        cookie,
      );
      expect(v.status, await v.clone().text()).toBe(200);
      if (cookies(v).includes("session_token=")) cookie = cookies(v);
    }
    return { ...user, headers: new Headers({ cookie }), cookie, secret };
  }
  async function invitation(
    owner: Awaited<ReturnType<typeof staff>>,
    email = `${randomUUID()}@example.test`,
    role: "ADMIN" | "SUPER_ADMIN" = "ADMIN",
  ) {
    const i = await inviteStaff(
      owner.headers,
      { email, role, grants: [], reason },
      options(),
    );
    const messages = await Promise.all(
      (await readdir(mailDir)).map(async (f) =>
        JSON.parse(await readFile(`${mailDir}/${f}`, "utf8")),
      ),
    );
    const m = messages
      .filter((m) => m.to === email)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    return { ...i, token: new URL(m.url).searchParams.get("token")!, email };
  }
  const change = {
    role: "ADMIN",
    grants: [],
    active: true,
    expectedRevision: 0,
    reason,
  };
  it("requires a current Super Admin and session MFA, not injected grants", async () => {
    await expect(listTeam(new Headers(), 1, options())).rejects.toMatchObject({
      status: 401,
    });
    const adminUser = await staff("ADMIN");
    await db.staffIdentity.update({
      where: { id: adminUser.id },
      data: { grants: ["staff.manage", "security.manage"] },
    });
    await expect(
      listTeam(adminUser.headers, 1, options()),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const setup = await staff("SUPER_ADMIN", false);
    await expect(listTeam(setup.headers, 1, options())).rejects.toMatchObject({
      code: "MFA_REQUIRED",
    });
  });
  it("requires recent MFA and successfully steps up the existing session", async () => {
    const owner = await staff();
    await db.staffSession.updateMany({
      where: { userId: owner.id },
      data: { mfaVerifiedAt: new Date(Date.now() - 301000) },
    });
    await expect(
      inviteStaff(
        owner.headers,
        { email: "denied@example.test", role: "ADMIN", grants: [], reason },
        options(),
      ),
    ).rejects.toMatchObject({ code: "RECENT_MFA_REQUIRED" });
    expect((await listTeam(owner.headers, 1, options())).total).toBe(1);
    const v = await auth(
      "two-factor/verify-totp",
      { code: testTotp(owner.secret) },
      owner.cookie,
    );
    expect(v.status, await v.clone().text()).toBe(200);
    const proof = await db.staffSession.findFirstOrThrow({
      where: { userId: owner.id },
    });
    expect(Date.now() - proof.mfaVerifiedAt!.getTime()).toBeLessThan(10000);
    await invitation(owner);
  });
  it("protects the last eligible owner, including pending and unenrolled replacements", async () => {
    const owner = await staff();
    await invitation(owner, undefined, "SUPER_ADMIN");
    await staff("SUPER_ADMIN", false);
    for (const input of [
      change,
      { ...change, role: "SUPER_ADMIN", active: false },
    ])
      await expect(
        updateStaff(owner.headers, owner.id, input, options()),
      ).rejects.toMatchObject({ code: "LAST_SUPER_ADMIN" });
    expect(
      await db.identityAudit.count({
        where: { event: "staff.authority.updated" },
      }),
    ).toBe(0);
  });
  it("serializes concurrent cross-owner removal so exactly one owner survives", async () => {
    const a = await staff(),
      b = await staff();
    const results = await Promise.allSettled([
      updateStaff(a.headers, b.id, change, options()),
      updateStaff(b.headers, a.id, change, options()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(
      await db.staffIdentity.count({
        where: { role: "SUPER_ADMIN", active: true, twoFactorEnabled: true },
      }),
    ).toBe(1);
    expect(await db.staffSession.count()).toBe(1);
  });
  it("revokes sessions, cancels issuer invitations, audits atomically and rejects stale edits", async () => {
    const owner = await staff(),
      target = await staff();
    const i = await invitation(target);
    const result = await updateStaff(
      owner.headers,
      target.id,
      { ...change, grants: ["products.moderate"] },
      options(),
    );
    expect(result.revision).toBe(1);
    expect(await db.staffSession.count({ where: { userId: target.id } })).toBe(
      0,
    );
    expect(
      (await db.staffInvitation.findUniqueOrThrow({ where: { id: i.id } }))
        .cancelledAt,
    ).not.toBeNull();
    await expect(
      requireIdentity("staff", target.headers, options()),
    ).rejects.toMatchObject({ status: 401 });
    await expect(
      updateStaff(
        owner.headers,
        target.id,
        { ...change, active: false },
        options(),
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    const event = await db.identityAudit.findFirstOrThrow({
      where: { event: "staff.authority.updated", targetId: target.id },
    });
    expect(event.actorId).toBe(owner.id);
    expect(event.changes).toMatchObject({
      before: { role: "SUPER_ADMIN" },
      after: { grants: ["products.moderate"] },
      revokedSessions: 1,
      cancelledInvitations: 1,
    });
  });
  it("deactivates and reactivates accounts without resurrecting old sessions", async () => {
    const owner = await staff(),
      target = await staff("ADMIN");
    await updateStaff(
      owner.headers,
      target.id,
      { ...change, active: false },
      options(),
    );
    expect(
      (await auth("sign-in/email", { email: target.email, password })).ok,
    ).toBe(false);
    await updateStaff(
      owner.headers,
      target.id,
      { ...change, expectedRevision: 1 },
      options(),
    );
    await expect(
      requireIdentity("staff", target.headers, options()),
    ).rejects.toMatchObject({ status: 401 });
  });
  it("permits explicit revoke-all including self, and increments revisions", async () => {
    const owner = await staff(),
      target = await staff("ADMIN");
    const r = await revokeStaffSessions(
      owner.headers,
      target.id,
      { expectedRevision: 0, reason },
      options(),
    );
    expect(r.count).toBe(1);
    expect(r.selfChanged).toBe(false);
    await expect(
      revokeStaffSessions(
        owner.headers,
        target.id,
        { expectedRevision: 0, reason },
        options(),
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(
      (
        await revokeStaffSessions(
          owner.headers,
          owner.id,
          { expectedRevision: 0, reason },
          options(),
        )
      ).selfChanged,
    ).toBe(true);
    await expect(listTeam(owner.headers, 1, options())).rejects.toMatchObject({
      status: 401,
    });
  });
  it("accepts an exact-email invitation once, hashes recipient password and requires MFA", async () => {
    const owner = await staff(),
      i = await invitation(owner);
    const row = await db.staffInvitation.findUniqueOrThrow({
      where: { id: i.id },
    });
    expect(row.digest).toBe(tokenDigest(i.token));
    expect(row.digest).not.toBe(i.token);
    await acceptStaffInvitation(
      { token: i.token, name: "Invited staff", password },
      options(),
    );
    const member = await db.staffIdentity.findUniqueOrThrow({
      where: { email: i.email },
    });
    expect(member).toMatchObject({
      role: "ADMIN",
      grants: [],
      emailVerified: true,
      twoFactorEnabled: false,
    });
    const cred = await db.staffCredential.findFirstOrThrow({
      where: { userId: member.id },
    });
    expect(cred.password).not.toBe(password);
    expect(await verifyPassword({ hash: cred.password!, password })).toBe(true);
    expect(await db.staffSession.count({ where: { userId: member.id } })).toBe(
      0,
    );
    await expect(
      acceptStaffInvitation(
        { token: i.token, name: "Replay staff", password },
        options(),
      ),
    ).rejects.toMatchObject({ code: "INVALID_INVITATION" });
    const login = await auth("sign-in/email", { email: i.email, password });
    expect(login.status).toBe(200);
    await expect(
      requireIdentity(
        "staff",
        new Headers({ cookie: cookies(login) }),
        options(),
      ),
    ).rejects.toMatchObject({ code: "MFA_REQUIRED" });
  });
  it("rejects expired, cancelled, superseded and revoked-issuer links", async () => {
    const owner = await staff();
    const expired = await invitation(owner);
    await db.staffInvitation.update({
      where: { id: expired.id },
      data: {
        createdAt: new Date(Date.now() - 800000),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    const cancelled = await invitation(owner);
    await cancelStaffInvitation(
      owner.headers,
      cancelled.id,
      { expectedRevision: 0, reason },
      options(),
    );
    const superseded = await invitation(owner);
    await invitation(owner, superseded.email);
    const revoked = await invitation(owner);
    await db.staffIdentity.update({
      where: { id: owner.id },
      data: { active: false },
    });
    for (const i of [expired, cancelled, superseded, revoked])
      await expect(
        acceptStaffInvitation(
          { token: i.token, name: "Rejected staff", password },
          options(),
        ),
      ).rejects.toMatchObject({ code: "INVALID_INVITATION" });
    expect(await db.staffIdentity.count()).toBe(1);
  });
  it("serializes double acceptance and never overwrites an existing account", async () => {
    const owner = await staff(),
      i = await invitation(owner);
    const results = await Promise.allSettled(
      [1, 2].map(() =>
        acceptStaffInvitation(
          { token: i.token, name: "Concurrent recipient", password },
          options(),
        ),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const other = await invitation(owner);
    await db.staffIdentity.create({
      data: { email: other.email, name: "Existing staff" },
    });
    await expect(
      acceptStaffInvitation(
        { token: other.token, name: "Overwrite attempt", password },
        options(),
      ),
    ).rejects.toMatchObject({ code: "INVALID_INVITATION" });
    expect(
      (
        await db.staffIdentity.findUniqueOrThrow({
          where: { email: other.email },
        })
      ).name,
    ).toBe("Existing staff");
  });
  it("rolls back invitation and audit changes on local delivery failure", async () => {
    const owner = await staff();
    await invitation(owner);
    // An existing regular mail file cannot become a directory.
    const f = (await readdir(mailDir)).find((f) => f.endsWith(".json"))!;
    const before = await db.staffInvitation.count(),
      audits = await db.identityAudit.count();
    await expect(
      inviteStaff(
        owner.headers,
        { email: "rollback@example.test", role: "ADMIN", grants: [], reason },
        { db, env: { ...env, AUTH_LOCAL_MAIL_DIR: `${mailDir}/${f}` } },
      ),
    ).rejects.toThrow();
    expect(await db.staffInvitation.count()).toBe(before);
    expect(await db.identityAudit.count()).toBe(audits);
  });
  it("serializes acceptance versus cancellation into one terminal state", async () => {
    const owner = await staff(),
      i = await invitation(owner);
    const results = await Promise.allSettled([
      acceptStaffInvitation(
        { token: i.token, name: "Racing recipient", password },
        options(),
      ),
      cancelStaffInvitation(
        owner.headers,
        i.id,
        { expectedRevision: 0, reason },
        options(),
      ),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const row = await db.staffInvitation.findUniqueOrThrow({
      where: { id: i.id },
    });
    expect(Number(!!row.acceptedAt) + Number(!!row.cancelledAt)).toBe(1);
    expect(await db.staffIdentity.count({ where: { email: i.email } })).toBe(
      row.acceptedAt ? 1 : 0,
    );
  });
  it("bounds mutation admission by actual owner and anonymous acceptance globally", async () => {
    const owner = await staff();
    await db.authThrottle.create({
      data: {
        key: `staff-management:actor:${owner.id}`,
        count: 30,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await expect(
      inviteStaff(
        owner.headers,
        { email: "limited@example.test", role: "ADMIN", grants: [], reason },
        options(),
      ),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(await db.staffInvitation.count()).toBe(0);
    await db.authThrottle.create({
      data: {
        key: "staff-invitations:accept",
        count: 20,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    const r = await handleStaff(
      new Request(`${origin}/api/staff/invitations/accept`, {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({
          token: "a".repeat(43),
          name: "Bounded recipient",
          password,
        }),
      }),
      ["invitations", "accept"],
      env,
      db,
    );
    expect(r.status).toBe(429);
  });
  it("bounds list output and excludes credentials, tokens and MFA material", async () => {
    const owner = await staff();
    await invitation(owner);
    const team = await listTeam(owner.headers, 1, options());
    const json = JSON.stringify(team);
    for (const key of ["digest", "password", "token", "secret", "backupCodes"])
      expect(json).not.toContain(`\"${key}\"`);
    expect(team.members).toHaveLength(1);
    expect(team.invitations).toHaveLength(1);
    await db.staffIdentity.createMany({
      data: Array.from({ length: 23 }, (_, n) => ({
        email: `page-${n}@example.test`,
        name: "Paging test staff",
      })),
    });
    await db.staffInvitation.createMany({
      data: Array.from({ length: 23 }, (_, n) => ({
        email: `page-invite-${n}@example.test`,
        digest: randomBytes(32).toString("hex"),
        invitedBy: owner.id,
        expiresAt: new Date(Date.now() + 60000),
      })),
    });
    await db.identityAudit.createMany({
      data: Array.from({ length: 35 }, () => ({
        realm: "staff",
        actorId: owner.id,
        targetId: owner.id,
        event: "staff.paging.test",
        reason,
      })),
    });
    const page1 = await listTeam(owner.headers, 1, options()),
      page2 = await listTeam(owner.headers, 2, options());
    expect(page1.members).toHaveLength(20);
    expect(page1.total).toBe(24);
    expect(page1.pages).toBe(2);
    expect(page2.members).toHaveLength(4);
    expect(page1.invitations).toHaveLength(20);
    expect(page1.events).toHaveLength(30);
    expect(
      page2.members.some((m) => page1.members.some((p) => p.id === m.id)),
    ).toBe(false);
    await expect(listTeam(owner.headers, 101, options())).rejects.toMatchObject(
      { status: 404 },
    );
  });
  it("HTTP enforces origins, strict payloads, safe headers, private reads and production gates", async () => {
    const owner = await staff();
    async function call(path: string, body?: unknown, o = origin) {
      return handleStaff(
        new Request(`${origin}/api/staff/${path}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            origin: o,
            "content-type": "application/json",
            cookie: owner.cookie,
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
        path.split("?")[0].split("/"),
        env,
        db,
      );
    }
    expect((await call("invitations", {}, "https://evil.example")).status).toBe(
      403,
    );
    for (const extra of [
      { grants: ["staff.manage"] },
      { grants: ["security.manage"] },
      { ownerId: owner.id },
      { reason: "short" },
    ])
      expect(
        (
          await call("invitations", {
            email: "strict@example.test",
            role: "ADMIN",
            grants: [],
            reason,
            ...extra,
          })
        ).status,
      ).toBe(400);
    const read = await call("team");
    expect(read.status).toBe(200);
    expect(read.headers.get("cache-control")).toContain("no-store");
    expect(read.headers.get("x-robots-tag")).toContain("noindex");
    expect(read.headers.get("referrer-policy")).toBe("no-referrer");
    expect((await call("team?page=101")).status).toBe(400);
    const unauth = await handleStaff(
      new Request(`${origin}/api/staff/team`),
      ["team"],
      env,
      db,
    );
    expect(unauth.status).toBe(401);
    const prod = await handleStaff(
      new Request(`${origin}/api/staff/team`),
      ["team"],
      { ...env, VERCEL: "1" },
      db,
    );
    expect(prod.status).toBe(503);
    const oversized = await handleStaff(
      new Request(`${origin}/api/staff/invitations`, {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          cookie: owner.cookie,
        },
        body: JSON.stringify({ reason: "x".repeat(17000) }),
      }),
      ["invitations"],
      env,
      db,
    );
    expect(oversized.status).toBe(400);
  });
});
