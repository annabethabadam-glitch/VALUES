// Development only. PostgreSQL binds loopback; never expose this database as a preview.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (process.env.APP_ENV === "production" || process.env.VERCEL)
  throw new Error("Local database is development-only");
mkdirSync(".local", { recursive: true });
const configPath = ".local/db-config.json";
const config = existsSync(configPath)
  ? JSON.parse(readFileSync(configPath, "utf8"))
  : { password: randomBytes(32).toString("hex") };
if (!existsSync(configPath))
  writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
const pg = new EmbeddedPostgres({
  databaseDir: ".local/postgres",
  user: "values_dev",
  password: config.password,
  port: 5433,
  persistent: true,
  autoRehydrateSymlinks: true,
  authMethod: "scram-sha-256",
  postgresFlags: ["-h", "127.0.0.1"],
  onLog: () => {},
  onError: () => {},
});
if (!existsSync(".local/postgres/PG_VERSION")) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
const result = await client.query(
  "SELECT 1 FROM pg_database WHERE datname = 'values_dev'",
);
if (!result.rows.length) await pg.createDatabase("values_dev");
await client.end();
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    `DATABASE_URL=postgresql://values_dev:${config.password}@127.0.0.1:5433/values_dev\nCATALOG_MODE=preview\nAPP_ENV=development\nNEXT_PUBLIC_APP_URL=http://localhost:3000\n`,
    { mode: 0o600 },
  );
console.log(
  "Local PostgreSQL ready on loopback port 5433. Credentials remain in ignored local files.",
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    await pg.stop();
    process.exit(0);
  });
setInterval(() => {}, 60_000);
