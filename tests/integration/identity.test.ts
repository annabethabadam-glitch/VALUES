import { spawn } from "node:child_process";
import "dotenv/config";
import { randomUUID, randomBytes } from "node:crypto";
import { Client } from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { readdir, readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { handleAuth, admitAuthRequest } from "@/modules/identity/http";
import { requireIdentity } from "@/modules/identity/authorization";
import type { Realm, IdentityEnvironment } from "@/modules/identity/policy";
const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const run =
  base &&
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname) &&
  process.env.APP_ENV !== "production";
const password = "Only a disposable test passphrase!";
function cookie(response: Response) {
  return response.headers
    .getSetCookie()
    .map((s) => s.split(";")[0])
    .join("; ");
}
describe.skipIf(!run)(
  "independent identity realms with real PostgreSQL",
  () => {
    let db: PrismaClient,
      admin: Client,
      env: IdentityEnvironment,
      mailDir: string,
      testUrl: string;
    const name = `identity_test_${randomUUID().replaceAll("-", "")}`;
    const email = `same-${randomUUID()}@example.test`;
    let buyerCookie = "",
      sellerCookie = "",
      staffCookie = "",
      staffId = "",
      staffSecret = "",
      backupCode = "";
    beforeAll(async () => {
      const url = new URL(base!);
      url.pathname = "/postgres";
      admin = new Client({ connectionString: url.toString() });
      await admin.connect();
      await admin.query(`CREATE DATABASE "${name}"`);
      url.pathname = `/${name}`;
      const connectionString = url.toString();
      testUrl = connectionString;
      const c = new Client({ connectionString });
      await c.connect();
      try {
        for (const dir of (await readdir("prisma/migrations"))
          .filter((s) => /^\d+_/.test(s))
          .sort())
          await c.query(
            await readFile(`prisma/migrations/${dir}/migration.sql`, "utf8"),
          );
      } finally {
        await c.end();
      }
      db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
      mailDir = await mkdtemp(`${tmpdir()}/values-auth-test-`);
      env = {
        APP_ENV: "test",
        AUTH_BASE_URL: "http://localhost:3000",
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
    async function call(
      realm: Realm,
      path: string,
      body?: unknown,
      cookies = "",
      origin = "http://localhost:3000",
    ) {
      return handleAuth(
        new Request(`http://localhost:3000/api/auth/${realm}/${path}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            "content-type": "application/json",
            origin,
            cookie: cookies,
          },
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        }),
        realm,
        path.split("/"),
        env,
        db,
      );
    }
    async function latestMail(realm: Realm, kind: string, to = email) {
      const all = await Promise.all(
        (await readdir(mailDir)).map(async (f) =>
          JSON.parse(await readFile(`${mailDir}/${f}`, "utf8")),
        ),
      );
      return all
        .filter((m) => m.realm === realm && m.kind === kind && m.to === to)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    }
    async function verify(realm: Realm) {
      const mail = await latestMail(realm, "verify");
      const u = new URL(mail.url);
      return handleAuth(new Request(u), realm, ["verify-email"], env, db);
    }
    it("registers same email independently, never auto-approves or grants client roles", async () => {
      for (const realm of ["buyer", "seller"] as const) {
        const r = await call(realm, "sign-up/email", {
          email,
          password,
          name: "Test creator",
          role: "SUPER_ADMIN",
          active: true,
          emailVerified: true,
        });
        expect(r.status, await r.clone().text()).toBe(200);
        expect(cookie(r)).not.toContain("session_token=");
      }
      expect(await db.buyerIdentity.count()).toBe(1);
      expect(await db.sellerIdentity.count()).toBe(1);
      expect(await db.staffIdentity.count()).toBe(0);
      expect(await db.sellerAccount.count()).toBe(0);
      const buyer = await db.buyerIdentity.findUniqueOrThrow({
        where: { email },
      });
      expect(buyer.emailVerified).toBe(false);
      const cred = await db.buyerCredential.findFirstOrThrow();
      expect(cred.password).not.toBe(password);
    });
    it("requires email verification, one-use tickets and separate realm tokens", async () => {
      expect(
        (await call("buyer", "sign-in/email", { email, password })).status,
      ).toBe(403);
      const mail = await latestMail("buyer", "verify");
      const token = new URL(mail.url).searchParams.get("token")!;
      const wrong = await call(
        "seller",
        `verify-email?token=${encodeURIComponent(token)}`,
      );
      expect(wrong.status).toBe(404);
      const wrongRealm = await handleAuth(
        new Request(
          `http://localhost:3000/api/auth/seller/verify-email?token=${encodeURIComponent(token)}`,
        ),
        "seller",
        ["verify-email"],
        env,
        db,
      );
      expect(wrongRealm.status).toBe(400);
      expect((await verify("buyer")).status).toBe(302);
      expect((await verify("buyer")).status).toBe(400);
      expect((await verify("seller")).status).toBe(302);
    });
    it("creates separate signed HttpOnly sessions and safe projections", async () => {
      const a = await call("buyer", "sign-in/email", { email, password });
      expect(a.status, await a.clone().text()).toBe(200);
      buyerCookie = cookie(a);
      expect(a.headers.get("set-cookie")).toContain("HttpOnly");
      expect(a.headers.get("set-cookie")).toContain("SameSite=Lax");
      expect(await a.text()).not.toContain('"token"');
      const b = await call("seller", "sign-in/email", { email, password });
      expect(b.status).toBe(200);
      sellerCookie = cookie(b);
      expect(
        (
          await requireIdentity("buyer", new Headers({ cookie: buyerCookie }), {
            db,
            env,
          })
        ).realm,
      ).toBe("buyer");
      await expect(
        requireIdentity("seller", new Headers({ cookie: buyerCookie }), {
          db,
          env,
        }),
      ).rejects.toMatchObject({ status: 401 });
      await expect(
        requireIdentity("staff", new Headers({ cookie: sellerCookie }), {
          db,
          env,
        }),
      ).rejects.toMatchObject({ status: 401 });
      await expect(
        requireIdentity("buyer", new Headers({ cookie: buyerCookie }), {
          db,
          env,
          permission: "staff.manage",
        }),
      ).rejects.toMatchObject({ status: 403 });
    });
    it("rejects hostile/missing origins, overlong input, unexposed endpoints and public staff signup", async () => {
      expect(
        (
          await call(
            "buyer",
            "sign-in/email",
            { email, password },
            "",
            "https://evil.test",
          )
        ).status,
      ).toBe(403);
      expect(
        (await call("buyer", "sign-in/email", { email, password }, "", ""))
          .status,
      ).toBe(403);
      expect(
        (
          await call("buyer", "sign-up/email", {
            email,
            password: "x".repeat(17000),
            name: "test",
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await call("staff", "sign-up/email", {
            email,
            password,
            name: "attacker",
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await call(
            "buyer",
            "update-user",
            { role: "SUPER_ADMIN" },
            buyerCookie,
          )
        ).status,
      ).toBe(404);
      expect(
        (await call("staff", "two-factor/disable", { password }, staffCookie))
          .status,
      ).toBe(404);
    });
    it("recovers only the correct realm with single-use tokens and revokes previous sessions", async () => {
      expect(
        (await call("buyer", "request-password-reset", { email })).status,
      ).toBe(200);
      const mail = await latestMail("buyer", "reset");
      const token = new URL(mail.url).searchParams.get("token")!;
      expect(
        (
          await call("seller", "reset-password", {
            token,
            newPassword: "A new disposable test passphrase",
          })
        ).status,
      ).toBe(400);
      const r = await call("buyer", "reset-password", {
        token,
        newPassword: "A new disposable test passphrase",
      });
      expect(r.status, await r.clone().text()).toBe(200);
      expect(
        (
          await call("buyer", "reset-password", {
            token,
            newPassword: password,
          })
        ).status,
      ).toBe(400);
      await expect(
        requireIdentity("buyer", new Headers({ cookie: buyerCookie }), {
          db,
          env,
        }),
      ).rejects.toMatchObject({ status: 401 });
      expect(
        (await call("seller", "sign-in/email", { email, password })).status,
      ).toBe(200);
    });
    it("rechecks suspension and session revocation on every protected request", async () => {
      await db.sellerIdentity.update({
        where: { email },
        data: { active: false },
      });
      await expect(
        requireIdentity("seller", new Headers({ cookie: sellerCookie }), {
          db,
          env,
        }),
      ).rejects.toMatchObject({ status: 403 });
      expect(
        (await call("seller", "sign-in/email", { email, password })).ok,
      ).toBe(false);
      await db.sellerIdentity.update({
        where: { email },
        data: { active: true },
      });
      expect((await call("seller", "sign-out", {}, sellerCookie)).status).toBe(
        200,
      );
      await expect(
        requireIdentity("seller", new Headers({ cookie: sellerCookie }), {
          db,
          env,
        }),
      ).rejects.toMatchObject({ status: 401 });
    });
    it("atomically bounds concurrent attempts and fails closed when authentication is not configured", async () => {
      const results = await Promise.allSettled(
        Array.from({ length: 15 }, () =>
          admitAuthRequest(db, "concurrency-test", 5, 60),
        ),
      );
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
      const r = await handleAuth(
        new Request("http://localhost:3000/api/auth/buyer/verify-email"),
        "buyer",
        ["verify-email"],
        {},
        db,
      );
      expect(r.status).toBe(503);
    });
    it("blocks staff privileges until MFA is verified on that specific session", async () => {
      const staff = await db.staffIdentity.create({
        data: {
          id: randomUUID(),
          email: "staff@example.test",
          name: "Test staff",
          emailVerified: true,
          role: "ADMIN",
          grants: ["products.moderate"],
        },
      });
      staffId = staff.id;
      await db.staffCredential.create({
        data: {
          accountId: staffId,
          providerId: "credential",
          userId: staffId,
          password: await hashPassword(password),
        },
      });
      const login = await call("staff", "sign-in/email", {
        email: staff.email,
        password,
      });
      expect(login.status, await login.clone().text()).toBe(200);
      staffCookie = cookie(login);
      await expect(
        requireIdentity("staff", new Headers({ cookie: staffCookie }), {
          env,
          db,
        }),
      ).rejects.toMatchObject({ code: "MFA_REQUIRED" });
      const second = await call("staff", "sign-in/email", {
        email: staff.email,
        password,
      });
      const oldCookie = cookie(second);
      const enabled = await call(
        "staff",
        "two-factor/enable",
        { password },
        staffCookie,
      );
      expect(enabled.status, await enabled.clone().text()).toBe(200);
      const setup = await enabled.json();
      staffSecret = new URL(setup.totpURI).searchParams.get("secret")!;
      backupCode = setup.backupCodes[0];
      const verified = await call(
        "staff",
        "two-factor/verify-totp",
        { code: await totp(staffSecret) },
        staffCookie,
      );
      expect(verified.status, await verified.clone().text()).toBe(200);
      const next = cookie(verified);
      if (next.includes("session_token=")) staffCookie = next;
      const me = await requireIdentity(
        "staff",
        new Headers({ cookie: staffCookie }),
        { env, db, permission: "products.moderate" },
      );
      expect(me.role).toBe("ADMIN");
      await expect(
        requireIdentity("staff", new Headers({ cookie: oldCookie }), {
          env,
          db,
        }),
      ).rejects.toMatchObject({ code: "MFA_REQUIRED" });
      await expect(
        requireIdentity("staff", new Headers({ cookie: staffCookie }), {
          env,
          db,
          permission: "staff.manage",
        }),
      ).rejects.toMatchObject({ status: 403 });
    });
    it("staff MFA challenge, single-use recovery codes, fresh grants and idle expiry are enforced", async () => {
      const login = await call("staff", "sign-in/email", {
        email: "staff@example.test",
        password,
      });
      expect(await login.clone().json()).toMatchObject({
        twoFactorRedirect: true,
      });
      const challenge = cookie(login);
      await expect(
        requireIdentity("staff", new Headers({ cookie: challenge }), {
          env,
          db,
        }),
      ).rejects.toMatchObject({ status: 401 });
      const verified = await call(
        "staff",
        "two-factor/verify-backup-code",
        { code: backupCode },
        challenge,
      );
      expect(verified.status, await verified.clone().text()).toBe(200);
      staffCookie = cookie(verified);
      expect(
        (
          await requireIdentity("staff", new Headers({ cookie: staffCookie }), {
            env,
            db,
          })
        ).mfaReady,
      ).toBe(true);
      await db.staffIdentity.update({
        where: { id: staffId },
        data: { role: "SUPER_ADMIN", grants: [] },
      });
      expect(
        (
          await requireIdentity("staff", new Headers({ cookie: staffCookie }), {
            env,
            db,
            permission: "staff.manage",
          })
        ).role,
      ).toBe("SUPER_ADMIN");
      await db.staffIdentity.update({
        where: { id: staffId },
        data: { role: "ADMIN", grants: [] },
      });
      await expect(
        requireIdentity("staff", new Headers({ cookie: staffCookie }), {
          env,
          db,
          permission: "products.moderate",
        }),
      ).rejects.toMatchObject({ status: 403 });
      const again = await call("staff", "sign-in/email", {
        email: "staff@example.test",
        password,
      });
      expect(
        (
          await call(
            "staff",
            "two-factor/verify-backup-code",
            { code: backupCode },
            cookie(again),
          )
        ).ok,
      ).toBe(false);
      await db.staffSession.updateMany({
        where: { userId: staffId },
        data: { lastActiveAt: new Date(Date.now() - 901000) },
      });
      await expect(
        requireIdentity("staff", new Headers({ cookie: staffCookie }), {
          env,
          db,
        }),
      ).rejects.toMatchObject({ status: 401 });
    });
    it("keeps security audit rows append-only and excludes credentials", async () => {
      const rows = await db.identityAudit.findMany();
      expect(rows.length).toBeGreaterThan(0);
      expect(JSON.stringify(rows)).not.toContain(password);
      expect(JSON.stringify(rows)).not.toContain(email);
      await expect(
        db.identityAudit.update({
          where: { id: rows[0].id },
          data: { event: "tampered" },
        }),
      ).rejects.toThrow();
    });

    it("only bootstraps the first local Super Admin through stdin, never public signup", async () => {
      async function bootstrap() {
        return new Promise<{ code: number | null; text: string }>(
          (resolve, reject) => {
            const child = spawn(
              process.execPath,
              ["scripts/bootstrap-staff.mjs"],
              {
                env: { ...process.env, DATABASE_URL: testUrl, APP_ENV: "test" },
                stdio: ["pipe", "pipe", "pipe"],
              },
            );
            let text = "";
            child.stdout.on("data", (v) => (text += v));
            child.stderr.on("data", (v) => (text += v));
            child.on("error", reject);
            child.on("close", (code) => resolve({ code, text }));
            child.stdin.end(
              JSON.stringify({
                name: "Local Owner",
                email: "owner@example.test",
                password,
                verifiedEmail: true,
              }),
            );
          },
        );
      }
      expect((await bootstrap()).code).toBe(1);
      await db.staffIdentity.deleteMany();
      const result = await bootstrap();
      expect(result.code).toBe(0);
      expect(result.text).not.toContain(password);
      const owner = await db.staffIdentity.findUniqueOrThrow({
        where: { email: "owner@example.test" },
      });
      expect(owner.role).toBe("SUPER_ADMIN");
      expect(owner.twoFactorEnabled).toBe(false);
      expect((await bootstrap()).code).toBe(1);
    });
  },
);
// Independent RFC 6238 test helper: no production bypass endpoint and no persisted OTP secret.
async function totp(secret: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secret.toUpperCase().replace(/=+$/, ""))
    bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8)
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const { createHmac } = await import("node:crypto");
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = hash[19] & 15;
  return ((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000)
    .toString()
    .padStart(6, "0");
}
