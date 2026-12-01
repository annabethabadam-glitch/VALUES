import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("theme follows device and glass pages remain accessible", async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      "/",
      "/seller/products/new",
      "/categories/fonts",
      "/marketplace",
      "/products/forme-brand-identity",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${path} ${colorScheme} overflow`,
      ).toBe(true);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations, `${path} ${colorScheme}`).toEqual([]);
    }
    const bodyColor = await page
      .locator("body")
      .evaluate((el) => getComputedStyle(el).color);
    expect(bodyColor).toBe(
      colorScheme === "dark" ? "rgb(237, 240, 255)" : "rgb(36, 36, 61)",
    );
  }
});
test("hero search and indexable category landing link work", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".hero-search input").fill("quiet days");
  await page.locator(".hero-search button").click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.goto("/categories", { waitUntil: "networkidle" });
  await page.locator('.category-browser a[href="/categories/fonts"]').click();
  await expect(page).toHaveURL(/\/categories\/fonts$/);
  await expect(page.locator("h1")).toContainText("Fonts", { timeout: 15000 });
  await expect(page.locator(".product-card")).toHaveCount(1);
});
test("files and design previews really persist locally and can be removed", async ({
  page,
}) => {
  await page.goto("/seller/products/new", { waitUntil: "networkidle" });
  await page.getByLabel("Choose digital product files").setInputFiles({
    name: "design.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF local draft test"),
  });
  await page.getByLabel("Choose design preview images").setInputFiles({
    name: "preview.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await page
    .getByRole("textbox", { name: "Product title" })
    .fill("Original design draft");
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("templates");
  await page
    .getByRole("textbox", { name: "Description", exact: true })
    .fill("An original digital design product prepared for creative projects.");
  await page.getByRole("button", { name: "Save draft on this device" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Nothing has been uploaded",
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".saved-draft-open").click();
  await expect(
    page.getByRole("textbox", { name: "Product title" }),
  ).toHaveValue("Original design draft");
  await expect(page.locator(".attachment-list")).toContainText("design.pdf");
  await expect(page.locator("canvas")).toHaveCount(1);
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("values-creator-drafts", 1);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const drafts = await new Promise<
      { files: { name: string; blob: Blob }[] }[]
    >((resolve, reject) => {
      const r = db.transaction("drafts").objectStore("drafts").getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    db.close();
    return drafts[0].files[0].blob.text();
  });
  expect(stored).toBe("%PDF local draft test");
  await page
    .getByRole("button", { name: "Delete draft Original design draft" })
    .click();
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page.locator(".saved-draft")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".saved-draft")).toHaveCount(0);
});
test("unsafe previews and unsupported files show errors without saving", async ({
  page,
}) => {
  await page.goto("/seller/products/new", { waitUntil: "networkidle" });
  await page.getByLabel("Choose design preview images").setInputFiles({
    name: "active.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg onload="alert(1)"/>'),
  });
  await expect(page.locator(".workspace-error")).toContainText("not rendered");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByLabel("Choose digital product files").setInputFiles({
    name: "unsafe.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("unsafe"),
  });
  await expect(page.locator(".workspace-error")).toContainText("not supported");
  await expect(page.locator(".saved-draft")).toHaveCount(0);
});
test("preview SEO is truthful, parseable and private routes are noindex", async ({
  page,
  request,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  const schemas = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  const parsed = schemas.map((s) => JSON.parse(s));
  expect(parsed.some((s) => s["@type"] === "FAQPage")).toBe(true);
  expect(JSON.stringify(parsed)).not.toContain("aggregateRating");
  const faq = parsed.find((s) => s["@type"] === "FAQPage");
  await expect(page.locator(".answers-grid details")).toHaveCount(
    faq.mainEntity.length,
  );
  for (const path of [
    "/seller/products/new",
    "/saved",
    "/marketplace?q=fonts",
  ]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  }
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /",
  );
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    "<loc>",
  );
  const llms = await request.get("/llms.txt");
  expect(await llms.text()).toContain("not in cloud storage");
  const og = await request.get("/opengraph-image");
  expect(og.ok()).toBe(true);
  expect(og.headers()["content-type"]).toContain("image/png");
});

test("unavailable browser storage fails clearly, never pretending to upload", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", { get: () => undefined }),
  );
  await page.goto("/seller/products/new", { waitUntil: "networkidle" });
  await expect(page.locator(".workspace-error")).toContainText(
    "cannot store local drafts",
  );
  await expect(page.locator(".saved-draft")).toHaveCount(0);
});
