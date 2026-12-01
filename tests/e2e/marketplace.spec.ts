import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
test("home renders original marketplace and explicit concept notice", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Good ideas/ })).toBeVisible();
  await expect(
    page.getByText(/Development preview · Original concept/),
  ).toBeVisible();
  await expect(page.locator(".product-card")).toHaveCount(8);
  await expect(page.locator("body")).not.toContainText("4.9");
});
test("server search and filter routes work", async ({ page }) => {
  await page.goto("/marketplace", { waitUntil: "networkidle" });
  await page
    .getByRole("textbox", { name: "Search", exact: true })
    .fill("quiet days");
  await page.getByRole("button", { name: "Find resources" }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.locator(".product-card h3")).toContainText("Quiet days");
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(
    page.getByRole("textbox", { name: "Search", exact: true }),
  ).toHaveValue("");
  await page.getByLabel("Category", { exact: true }).selectOption("fonts");
  await page.getByRole("button", { name: "Find resources" }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
});
test("save collection persists and can be removed", async ({ page }) => {
  await page.goto("/marketplace", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: "Save to collection", exact: true })
    .first()
    .click();
  await page
    .getByRole("link", { name: "Saved collection", exact: true })
    .first()
    .click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Remove from saved collection" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Make room for a few favourites." }),
  ).toBeVisible();
});
test("product and public storefront never offer unimplemented purchase", async ({
  page,
}) => {
  await page.goto("/products/forme-brand-identity", {
    waitUntil: "networkidle",
  });
  await expect(
    page.getByRole("heading", {
      name: "Forme — Brand identity kit",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Purchases and downloads are not open yet/),
  ).toBeVisible();
  await page.getByRole("link", { name: "By Forme Studio" }).click();
  await expect(
    page.getByRole("heading", { name: "Forme Studio", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".product-card")).toHaveCount(3);
});
test("no results and invalid filters have recovery actions", async ({
  page,
}) => {
  await page.goto("/marketplace?q=nothingmatcheszz", {
    waitUntil: "networkidle",
  });
  await expect(
    page.getByRole("heading", { name: "A fresh search might do it." }),
  ).toBeVisible();
  await page.goto("/marketplace?sort=invalid", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Reset filters" })).toBeVisible();
});
test("original journal pages and missing resource routes work", async ({
  page,
}) => {
  await page.goto("/journal/licensing-basics", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: /Personal or commercial/ }),
  ).toBeVisible();
  await page.goto("/products/not-a-listing", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Something good is still out there." }),
  ).toBeVisible();
});
test("navigation and page layout fit the viewport", async ({
  page,
  isMobile,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  if (isMobile) {
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Close navigation" }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
});

test("automated accessibility sample has no WCAG A/AA violations", async ({
  page,
}) => {
  for (const path of ["/", "/marketplace", "/products/forme-brand-identity"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations, `Accessibility sample: ${path}`).toEqual([]);
  }
});
