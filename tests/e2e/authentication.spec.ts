import AxeBuilder from "@axe-core/playwright";
import "dotenv/config";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, readdir, unlink } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
// Only local development accounts; never connect this test to a remote or production database.
const url = process.env.DATABASE_URL;
const safe =
  !!url &&
  ["localhost", "127.0.0.1"].includes(new URL(url).hostname) &&
  process.env.APP_ENV !== "production";
test("buyer verification, login, role isolation and logout use the real backend", async ({
  page,
  request,
}) => {
  test.skip(!safe, "A disposable local development database is required");
  test.setTimeout(90000);
  const email = `browser-${randomUUID()}@example.test`;
  const password = `A test passphrase ${randomUUID()}`;
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url! }),
  });
  const files: string[] = [];
  try {
    await page.goto("/buyer/signup", { waitUntil: "networkidle" });
    await page
      .getByRole("textbox", { name: "Name", exact: true })
      .fill("Browser Test Buyer");
    await page
      .getByRole("textbox", { name: "Email address", exact: true })
      .fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "verification email has been prepared",
    );
    const dir = process.env.AUTH_LOCAL_MAIL_DIR ?? ".local/auth-mail";
    const messages = await Promise.all(
      (await readdir(dir)).map(async (f) => ({
        path: `${dir}/${f}`,
        body: JSON.parse(await readFile(`${dir}/${f}`, "utf8")),
      })),
    );
    const message = messages.find(
      (m) => m.body.to === email && m.body.kind === "verify",
    );
    expect(message).toBeTruthy();
    files.push(message!.path);
    const target = new URL(message!.body.url);
    const response = await request.get(`${target.pathname}${target.search}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(302);
    await page.goto("/buyer/login", { waitUntil: "networkidle" });
    await page
      .getByRole("textbox", { name: "Email address", exact: true })
      .fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/buyer$/);
    await expect(page.locator("h1")).toContainText("Browser Test Buyer");
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    expect((await page.request.get("/api/private/buyer/me")).status()).toBe(
      200,
    );
    expect((await page.request.get("/api/private/seller/me")).status()).toBe(
      401,
    );
    expect((await page.request.get("/api/private/staff/me")).status()).toBe(
      401,
    );
    await page.getByRole("button", { name: "Log out", exact: true }).click();
    await expect(page).toHaveURL(/\/buyer\/login$/);
    expect((await page.request.get("/api/private/buyer/me")).status()).toBe(
      401,
    );
  } finally {
    await db.buyerIdentity.deleteMany({ where: { email } });
    await db.$disconnect();
    for (const file of files) await unlink(file);
  }
});

test("staff enrollment and subsequent login require MFA before the account page", async ({
  page,
}) => {
  test.skip(!safe, "A disposable local development database is required");
  test.setTimeout(90000);
  const { hashPassword } = await import("better-auth/crypto");
  const { testTotp } = await import("../helpers/totp");
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url! }),
  });
  const email = `staff-browser-${randomUUID()}@example.test`;
  const password = `Test staff ${randomUUID()}`;
  const staff = await db.staffIdentity.create({
    data: {
      email,
      name: "Browser Test Staff",
      emailVerified: true,
      role: "ADMIN",
      grants: [],
    },
  });
  try {
    await db.staffCredential.create({
      data: {
        accountId: staff.id,
        userId: staff.id,
        providerId: "credential",
        password: await hashPassword(password),
      },
    });
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    await page
      .getByRole("textbox", { name: "Email address", exact: true })
      .fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/staff\/security$/);
    expect((await page.request.get("/api/private/staff/me")).status()).toBe(
      403,
    );
    await page.getByLabel("Current password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Set up authenticator", exact: true })
      .click();
    await expect(page.locator(".mfa-material>code")).toBeVisible();
    const secret = (await page.locator(".mfa-material>code").textContent())!;
    await page
      .getByLabel("Authenticator code", { exact: true })
      .fill(testTotp(secret));
    await page
      .getByRole("button", { name: "Verify and continue", exact: true })
      .click();
    await expect(page).toHaveURL(/\/staff$/);
    await expect(
      page.getByRole("heading", { name: "Admin access", exact: true }),
    ).toBeVisible();
    expect((await page.request.get("/api/private/staff/me")).status()).toBe(
      200,
    );
    await page.getByRole("button", { name: "Log out", exact: true }).click();
    await expect(page).toHaveURL(/\/staff\/login$/);
    // The other section is navigation, not a Super Admin role grant.
    await page.goto("/super-admin/login", { waitUntil: "networkidle" });
    await page
      .getByRole("textbox", { name: "Email address", exact: true })
      .fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(
      page.getByLabel("Authenticator code", { exact: true }),
    ).toBeVisible();
    expect((await page.request.get("/api/private/staff/me")).status()).toBe(
      401,
    );
    await page
      .getByLabel("Authenticator code", { exact: true })
      .fill(testTotp(secret));
    await page
      .getByRole("button", { name: "Verify code", exact: true })
      .click();
    await expect(page).toHaveURL(/\/staff$/);
    await expect(
      page.getByRole("heading", { name: "Admin access", exact: true }),
    ).toBeVisible();
    expect((await page.request.get("/api/staff/team")).status()).toBe(403);
  } finally {
    await db.staffIdentity.delete({ where: { id: staff.id } });
    await db.$disconnect();
  }
});
