import { describe, it, expect } from "vitest";
import {
  catalogQuerySchema,
  isPreviewCatalog,
} from "@/modules/catalog/contracts";
import { formatPrice } from "@/modules/catalog/money";
import { scrubEvent } from "@/platform/monitoring/privacy";
describe("public query contract", () => {
  it("provides bounded defaults", () =>
    expect(catalogQuerySchema.parse({})).toMatchObject({
      page: 1,
      limit: 12,
      sort: "curated",
      q: "",
    }));
  it.each([
    { limit: 25 },
    { limit: -1 },
    { page: 0 },
    { page: 101 },
    { sort: "sql" },
    { q: "a".repeat(101) },
    { category: "../private" },
    { maxPrice: -1 },
    { format: "a".repeat(21) },
    { ids: "not-a-uuid" },
  ])("rejects malformed or unbounded query %j", (query) =>
    expect(catalogQuerySchema.safeParse(query).success).toBe(false),
  );
  it("normalizes safe input and never accepts privilege fields", () => {
    const q = catalogQuerySchema.parse({
      q: "  studio ",
      page: "2",
      status: "DRAFT",
      storeId: "other",
    });
    expect(q.q).toBe("studio");
    expect(q.page).toBe(2);
    expect(q).not.toHaveProperty("status");
    expect(q).not.toHaveProperty("storeId");
  });
  it("validates public shortlist IDs", () =>
    expect(
      catalogQuerySchema.parse({ ids: "2c80559c-d9bb-4d3a-9f0d-e30ad184e95c" })
        .ids,
    ).toHaveLength(1));
});
describe("preview isolation", () => {
  it("is opt-in", () => expect(isPreviewCatalog({})).toBe(false));
  it("allows explicitly enabled non-production preview", () =>
    expect(
      isPreviewCatalog({ CATALOG_MODE: "preview", APP_ENV: "development" }),
    ).toBe(true));
  it.each([
    { CATALOG_MODE: "preview", APP_ENV: "production" },
    { CATALOG_MODE: "preview", VERCEL_ENV: "production" },
  ])("always excludes concepts in production %j", (env) =>
    expect(isPreviewCatalog(env)).toBe(false),
  );
});
describe("display money only (not financial arithmetic)", () => {
  it("formats currency minor units", () =>
    expect(formatPrice("2400", "USD")).toBe("$24.00"));
  it("uses zero-decimal currency exponent", () =>
    expect(formatPrice("500", "JPY")).toBe("¥500"));
  it("uses three-decimal currency exponent", () =>
    expect(formatPrice("1234", "KWD")).toContain("1.234"));
  it.each(["-1", "9007199254740992"])("rejects unsafe values %s", (value) =>
    expect(() => formatPrice(value, "USD")).toThrow(RangeError),
  );
});
describe("telemetry privacy", () => {
  it("discards sensitive containers and exception text", () => {
    const safe = scrubEvent({
      request: { url: "https://private/?token=secret" },
      user: { email: "private" },
      extra: { password: "secret" },
      contexts: { private: "secret" },
      breadcrumbs: [{ data: "secret" }],
      message: "signed secret",
      exception: { values: [{ value: "db credential" }] },
      event_id: "safe",
      logentry: { formatted: "secret" },
      tags: { token: "secret" },
    });
    const json = JSON.stringify(safe);
    expect(json).not.toMatch(/secret|private|credential/);
    expect(safe.event_id).toBe("safe");
  });
});
