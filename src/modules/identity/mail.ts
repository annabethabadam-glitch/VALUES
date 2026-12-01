import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { identityConfig, type Realm, type IdentityEnvironment } from "./policy";
export function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function deliverIdentityMail(
  db: PrismaClient,
  realm: Realm,
  kind: "verify" | "reset",
  email: string,
  url: string,
  env: IdentityEnvironment,
) {
  identityConfig(env);
  if (kind === "verify") {
    const token = new URL(url).searchParams.get("token");
    if (!token) throw new Error("VERIFICATION_UNAVAILABLE");
    await db.authEmailTicket.upsert({
      where: { digest: tokenDigest(token) },
      create: {
        digest: tokenDigest(token),
        realm,
        expiresAt: new Date(Date.now() + 3600000),
      },
      update: {},
    });
  }
  await deliverLocalMail(realm, kind, email, url, env);
}
/** Private development artifacts only. Never use this inside a production email transport. */
export async function deliverLocalMail(
  realm: Realm,
  kind: "verify" | "reset" | "staff-invitation",
  email: string,
  url: string,
  env: IdentityEnvironment,
) {
  const config = identityConfig(env);
  await mkdir(config.mailDir, { recursive: true, mode: 0o700 });
  await writeFile(
    `${config.mailDir}/${randomUUID()}.json`,
    JSON.stringify({
      realm,
      kind,
      to: email,
      url,
      createdAt: new Date().toISOString(),
    }),
    { mode: 0o600, flag: "wx" },
  );
}
