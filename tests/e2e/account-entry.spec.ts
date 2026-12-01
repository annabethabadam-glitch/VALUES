import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("login and sign-up keep buyer and seller choices separate", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page
    .getByRole("link", { name: "Log in or sign up", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login$/);
  const choices = page.getByRole("navigation", {
    name: "Choose your account type",
  });
  await expect(
    choices.getByRole("link", { name: /I’m a buyer/ }),
  ).toHaveAttribute("href", "/buyer/login");
  await expect(
    choices.getByRole("link", { name: /I’m a seller/ }),
  ).toHaveAttribute("href", "/seller/login");
  await choices.getByRole("link", { name: /I’m a seller/ }).click();
  await expect(page).toHaveURL(/\/seller\/login$/);
  await expect(
    choices.getByRole("link", { name: /I’m a seller/ }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("textbox", { name: "Email address", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Account access" })
    .getByRole("link", { name: "Sign up", exact: true })
    .click();
  await expect(page).toHaveURL(/\/seller\/signup$/);
  await expect(
    choices.getByRole("link", { name: /I’m a seller/ }),
  ).toHaveAttribute("aria-current", "page");
  await choices.getByRole("link", { name: /I’m a buyer/ }).click();
  await expect(page).toHaveURL(/\/buyer\/signup$/);
  await expect(
    page.getByRole("textbox", { name: "Name", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    choices.getByRole("link", { name: /I’m a buyer/ }),
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("navigation", { name: "Account access" })
    .getByRole("link", { name: "Log in", exact: true })
    .click();
  await expect(page).toHaveURL(/\/buyer\/login$/);
  await expect(
    page.locator('input[type="password"], input[type="email"]'),
  ).toHaveCount(2);
});

test("both entry modes and realm pages are accessible, responsive and non-indexable", async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const path of [
      "/login",
      "/signup",
      "/buyer/login",
      "/seller/signup",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const choices = page.getByRole("navigation", {
        name: "Choose your account type",
      });
      await expect(
        choices.getByRole("link", { name: /I’m a buyer/ }),
      ).toBeVisible();
      await expect(
        choices.getByRole("link", { name: /I’m a seller/ }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, `${path} ${colorScheme}`).toEqual([]);
    }
  }
});
