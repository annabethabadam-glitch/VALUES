import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { beforeAll, afterAll, describe, it, expect } from "vitest";

const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const run =
  base &&
  ["127.0.0.1", "localhost"].includes(new URL(base).hostname) &&
  process.env.APP_ENV !== "production";
describe.skipIf(!run)(
  "PostgreSQL catalog and HTTP contracts (isolated disposable database)",
  () => {
    let db: PrismaClient;
    let admin: Client;
    let testUrl: string;
    let storeId: string;
    let categoryId: string;
    let publishedId: string;
    const name = `values_test_${randomUUID().replaceAll("-", "")}`;
    const old = {
      DATABASE_URL: process.env.DATABASE_URL,
      CATALOG_MODE: process.env.CATALOG_MODE,
      APP_ENV: process.env.APP_ENV,
      VERCEL_ENV: process.env.VERCEL_ENV,
    };
    beforeAll(async () => {
      const url = new URL(base!);
      url.pathname = "/postgres";
      admin = new Client({ connectionString: url.toString() });
      await admin.connect();
      await admin.query(`CREATE DATABASE "${name}"`);
      url.pathname = `/${name}`;
      testUrl = url.toString();
      const client = new Client({ connectionString: testUrl });
      await client.connect();
      try {
        await client.query(
          readFileSync(
            "prisma/migrations/202612010001_catalog/migration.sql",
            "utf8",
          ),
        );
      } finally {
        await client.end();
      }
      process.env.DATABASE_URL = testUrl;
      process.env.CATALOG_MODE = "preview";
      process.env.APP_ENV = "test";
      delete process.env.VERCEL_ENV;
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: testUrl }),
      });
      const seller = await db.sellerAccount.create({
        data: { email: `${name}@test.invalid`, status: "ACTIVE" },
      });
      const store = await db.store.create({
        data: {
          sellerId: seller.id,
          slug: "test-studio",
          name: "Isolated test store",
          description: "Test-only store",
          active: true,
        },
      });
      storeId = store.id;
      const cat = await db.category.create({
        data: {
          slug: "test-templates",
          name: "Templates",
          description: "Test-only category",
        },
      });
      categoryId = cat.id;
      const common = {
        categoryId,
        storeId,
        description: "Test product",
        priceMinor: 2000n,
        currency: "USD",
        previewPath: "/art/brand.svg",
        formats: ["FIG"],
        compatibility: ["Figma"],
        license: "Test-only",
        isPreview: true,
      };
      const p = await db.product.create({
        data: {
          ...common,
          slug: "published-test",
          title: "Visible template",
          status: "PUBLISHED",
          approvedAt: new Date(),
          publishedAt: new Date(),
        },
      });
      publishedId = p.id;
      await db.product.create({
        data: {
          ...common,
          slug: "private-draft",
          title: "Draft secret",
          status: "DRAFT",
        },
      });
      await db.product.create({
        data: {
          ...common,
          slug: "cheaper-test",
          title: "Affordable template",
          priceMinor: 1000n,
          status: "PUBLISHED",
          approvedAt: new Date(),
          publishedAt: new Date(),
        },
      });
    });
    afterAll(async () => {
      await db?.$disconnect();
      const { getDb } = await import("@/platform/db/client");
      if (process.env.DATABASE_URL === testUrl) await getDb().$disconnect();
      delete (globalThis as { valuesDb?: PrismaClient }).valuesDb;
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      if (admin) {
        await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
        await admin.end();
      }
    });
    it("returns only approved published products", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const r = await searchCatalog({});
      expect(r.total).toBe(2);
      expect(r.products.every((p) => p.slug !== "private-draft")).toBe(true);
    });
    it("searches and sorts on the server", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const r = await searchCatalog({ q: "template", sort: "price-asc" });
      expect(r.products.map((p) => p.priceMinor)).toEqual(["1000", "2000"]);
    });
    it("filters by format and maximum price", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      expect((await searchCatalog({ format: "pdf" })).total).toBe(0);
      expect((await searchCatalog({ maxPrice: 1000 })).total).toBe(1);
    });
    it("provides bounded consistent pages", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const a = await searchCatalog({ limit: 1, page: 1 });
      const b = await searchCatalog({ limit: 1, page: 2 });
      expect(a.pages).toBe(2);
      expect(a.products[0].id).not.toBe(b.products[0].id);
    });
    it("only resolves visible shortlisted IDs", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const r = await searchCatalog({ ids: publishedId });
      expect(r.total).toBe(1);
      expect(r.products[0].id).toBe(publishedId);
    });
    it("never returns private seller email/identifiers or native bigint", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const json = JSON.stringify(await searchCatalog({}));
      expect(json).not.toContain("@test.invalid");
      expect(json).not.toContain("sellerId");
      expect(json).not.toContain('"storeId"');
    });
    it("hides drafts, invalid slugs and unknown stores", async () => {
      const { getProduct, getStore } =
        await import("@/modules/catalog/service");
      expect(await getProduct("private-draft")).toBeNull();
      expect(await getProduct("../private")).toBeNull();
      expect(await getStore("unknown")).toBeNull();
    });
    it("counts only visible products in categories", async () => {
      const { getCategories } = await import("@/modules/catalog/service");
      expect((await getCategories())[0].count).toBe(2);
    });
    it("suspended sellers cannot expose products", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      const store = await db.store.findUniqueOrThrow({
        where: { id: storeId },
      });
      await db.sellerAccount.update({
        where: { id: store.sellerId },
        data: { status: "SUSPENDED" },
      });
      try {
        expect((await searchCatalog({})).total).toBe(0);
      } finally {
        await db.sellerAccount.update({
          where: { id: store.sellerId },
          data: { status: "ACTIVE" },
        });
      }
    });
    it("hides all concept inventory in production", async () => {
      const { searchCatalog } = await import("@/modules/catalog/service");
      process.env.APP_ENV = "production";
      try {
        expect((await searchCatalog({})).total).toBe(0);
      } finally {
        process.env.APP_ENV = "test";
      }
    });
    it("sitemap projection excludes concepts and hidden inventory", async () => {
      const { getIndexableCatalogPaths } =
        await import("@/modules/catalog/service");
      expect(await getIndexableCatalogPaths()).toEqual([]);
      await db.product.update({
        where: { id: publishedId },
        data: { isPreview: false },
      });
      try {
        expect(
          (await getIndexableCatalogPaths()).map((p) => p.path).sort(),
        ).toEqual([
          "/categories/test-templates",
          "/products/published-test",
          "/stores/test-studio",
        ]);
        await db.store.update({
          where: { id: storeId },
          data: { active: false },
        });
        expect(await getIndexableCatalogPaths()).toEqual([]);
      } finally {
        await db.store.update({
          where: { id: storeId },
          data: { active: true },
        });
        await db.product.update({
          where: { id: publishedId },
          data: { isPreview: true },
        });
      }
    });
    it("database rejects negative money and unapproved publication", async () => {
      await expect(
        db.product.update({
          where: { id: publishedId },
          data: { priceMinor: -1n },
        }),
      ).rejects.toThrow();
      await expect(
        db.product.update({
          where: { id: publishedId },
          data: { approvedAt: null },
        }),
      ).rejects.toThrow();
    });
    it("HTTP returns public JSON and rejects invalid query", async () => {
      const { GET } = await import("@/app/api/v1/products/route");
      const ok = await GET(
        new Request("http://test/api/v1/products?q=visible"),
      );
      expect(ok.status).toBe(200);
      expect((await ok.json()).data).toHaveLength(1);
      const bad = await GET(
        new Request("http://test/api/v1/products?limit=9999"),
      );
      expect(bad.status).toBe(400);
    });
    it("missing configuration fails closed rather than falling back to fixtures", async () => {
      const { GET } = await import("@/app/api/v1/products/route");
      delete process.env.DATABASE_URL;
      try {
        const r = await GET(new Request("http://test/api/v1/products"));
        expect(r.status).toBe(503);
        expect(await r.text()).not.toContain("postgresql");
      } finally {
        process.env.DATABASE_URL = testUrl;
      }
    });
  },
);
