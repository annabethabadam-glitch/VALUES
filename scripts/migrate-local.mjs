// Local restricted-network alternative when Prisma's binary host is unreachable.
import "dotenv/config";
import { Client } from "pg";
import { readFileSync, readdirSync } from "node:fs";
const url = new URL(
  process.env.DATABASE_URL ?? "postgresql://unconfigured@invalid/none",
);
if (
  !["localhost", "127.0.0.1"].includes(url.hostname) ||
  process.env.APP_ENV === "production"
)
  throw new Error("Local migration helper refuses remote/production databases");
const db = new Client({ connectionString: url.toString() });
await db.connect();
try {
  await db.query("BEGIN");
  await db.query(
    "CREATE TABLE IF NOT EXISTS _values_local_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  );
  for (const name of readdirSync("prisma/migrations")
    .filter((n) => /^\d+_/.test(n))
    .sort()) {
    const applied = await db.query(
      "SELECT 1 FROM _values_local_migrations WHERE name=$1",
      [name],
    );
    if (!applied.rowCount) {
      await db.query(
        readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8"),
      );
      await db.query("INSERT INTO _values_local_migrations(name) VALUES($1)", [
        name,
      ]);
    }
  }
  await db.query("COMMIT");
  console.log("Local migrations applied (idempotent).");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
