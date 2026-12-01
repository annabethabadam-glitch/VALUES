import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const globalDb = globalThis as unknown as { valuesDb?: PrismaClient };
export function getDb(): PrismaClient {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_UNAVAILABLE");
  const db =
    globalDb.valuesDb ??
    new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      log: [],
    });
  globalDb.valuesDb = db;
  return db;
}
