// Controlled, local-only first-owner bootstrap. JSON arrives on stdin, never argv or public HTTP.
import "dotenv/config";
import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
let db;
try {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL ||
    process.stdin.isTTY
  )
    throw new Error();
  let raw = "";
  for await (const chunk of process.stdin) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 4096) throw new Error();
  }
  const input = z
    .object({
      email: z.email().toLowerCase().max(254),
      name: z.string().trim().min(2).max(80),
      password: z.string().min(12).max(128),
      verifiedEmail: z.literal(true),
    })
    .strict()
    .parse(JSON.parse(raw));
  const hash = await hashPassword(input.password);
  db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(76829431)");
  const exists = await db.query('SELECT 1 FROM "StaffIdentity" LIMIT 1');
  if (exists.rowCount) throw new Error();
  const id = randomUUID();
  await db.query(
    'INSERT INTO "StaffIdentity" ("id","name","email","emailVerified","role","updatedAt") VALUES ($1,$2,$3,true,\'SUPER_ADMIN\',NOW())',
    [id, input.name, input.email],
  );
  await db.query(
    'INSERT INTO "StaffCredential" ("id","userId","accountId","providerId","password","updatedAt") VALUES ($1,$2,$2,\'credential\',$3,NOW())',
    [randomUUID(), id, hash],
  );
  await db.query(
    'INSERT INTO "IdentityAudit" ("id","realm","actorId","event") VALUES ($1,\'staff\',$2,\'staff.bootstrap\')',
    [randomUUID(), id],
  );
  await db.query("COMMIT");
  console.log(
    "First local Super Admin provisioned. Sign in at /staff/login and enroll an authenticator before staff access is granted.",
  );
} catch {
  if (db) await db.query("ROLLBACK").catch(() => {});
  console.error(
    "Bootstrap refused. Requires an empty staff realm, loopback development database, and valid stdin JSON with operator-verified email and a 12–128 character password. No account details were logged.",
  );
  process.exitCode = 1;
} finally {
  await db?.end();
}
