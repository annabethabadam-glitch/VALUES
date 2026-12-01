import "dotenv/config";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { readdir, readFile, unlink } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { testTotp } from "../helpers/totp";
const url = process.env.DATABASE_URL;
const safe =
  !!url &&
  ["localhost", "127.0.0.1"].includes(new URL(url).hostname) &&
  process.env.APP_ENV !== "production";
async function loginAndEnroll(page: Page, email: string, password: string) {
  await page.goto("/staff/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/staff\/security$/);
  await page.getByLabel("Current password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Set up authenticator", exact: true })
    .click();
  const secret = (await page.locator(".mfa-material>code").textContent())!;
  await page
    .getByLabel("Authenticator code", { exact: true })
    .fill(testTotp(secret));
  await page
    .getByRole("button", { name: "Verify and continue", exact: true })
    .click();
  await expect(page).toHaveURL(/\/staff$/);
  return secret;
}
test("Super Admin team invitation, last-owner guard, step-up, permissions, revocation and audit", async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  test.skip(!safe, "Requires an isolated local development database");
  test.setTimeout(150000);
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url! }),
  });
  const id = randomUUID(),
    email = `owner-${id}@example.test`,
    recipient = `invited-${id}@example.test`,
    cancelledEmail = `cancelled-${id}@example.test`,
    password = `Disposable browser ${randomUUID()}`;
  const user = await db.staffIdentity.create({
    data: {
      email,
      name: "Browser Owner",
      emailVerified: true,
      role: "SUPER_ADMIN",
    },
  });
  const recipientContext = await browser.newContext({
    baseURL,
    viewport: page.viewportSize() ?? undefined,
  });
  const recipientPage = await recipientContext.newPage();
  const files: string[] = [];
  const mailDir = process.env.AUTH_LOCAL_MAIL_DIR ?? ".local/auth-mail";
  async function message(to: string) {
    const all = await Promise.all(
      (await readdir(mailDir)).map(async (f) => ({
        path: `${mailDir}/${f}`,
        data: JSON.parse(await readFile(`${mailDir}/${f}`, "utf8")),
      })),
    );
    const m = all
      .filter((m) => m.data.to === to && m.data.kind === "staff-invitation")
      .sort((a, b) => b.data.createdAt.localeCompare(a.data.createdAt))[0];
    expect(m).toBeTruthy();
    files.push(m.path);
    return new URL(m.data.url);
  }
  try {
    await db.staffCredential.create({
      data: {
        accountId: user.id,
        userId: user.id,
        providerId: "credential",
        password: await hashPassword(password),
      },
    });
    const secret = await loginAndEnroll(page, email, password);
    await page
      .getByRole("link", { name: "Manage staff & permissions" })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "The right access. Clear responsibility.",
      }),
    ).toBeVisible();
    const editor = page.getByRole("region", { name: "Manage staff access" });
    // The only eligible owner cannot be demoted or deactivated.
    await editor.getByLabel("Account active", { exact: true }).uncheck();
    await editor
      .getByLabel("Action reason", { exact: true })
      .fill("Testing last active owner protection.");
    await editor.getByRole("button", { name: "Review access change" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(
      page.locator(".staff-team-workspace>.workspace-error"),
    ).toContainText("last active");
    await editor.getByLabel("Account active", { exact: true }).check();
    // Refresh the exact existing session proof, not a browser-provided timestamp.
    await db.staffSession.updateMany({
      where: { userId: user.id },
      data: { mfaVerifiedAt: new Date(Date.now() - 301000) },
    });
    const invite = page.getByRole("region", { name: "Invite a team member" });
    await invite
      .getByLabel("Invitation email", { exact: true })
      .fill(recipient);
    await invite.getByLabel("products.moderate", { exact: true }).check();
    await invite
      .getByLabel("Action reason", { exact: true })
      .fill("Assign product review to a new staff member.");
    await invite.getByRole("button", { name: "Prepare invitation" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(
      page.locator(".staff-team-workspace>.workspace-error"),
    ).toContainText("current authenticator");
    const step = page.getByRole("region", {
      name: "Verify a recent second factor",
    });
    await step
      .getByLabel("Authenticator code", { exact: true })
      .fill(testTotp(secret));
    await step
      .getByRole("button", { name: "Verify second factor", exact: true })
      .click();
    await expect(step.getByRole("status")).toContainText(
      "Second factor verified",
    );
    await invite.getByRole("button", { name: "Prepare invitation" }).click();
    await expect(page.getByRole("dialog")).toContainText(recipient);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await invite.getByRole("button", { name: "Prepare invitation" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(
      page.locator(".staff-team-workspace>.workspace-success"),
    ).toContainText("No external email was sent");
    const target = await message(recipient);
    await recipientPage.goto(`${target.pathname}${target.search}`, {
      waitUntil: "networkidle",
    });
    await expect(
      recipientPage.getByRole("heading", { name: "Your place on the team." }),
    ).toBeVisible();
    expect(
      (
        await new AxeBuilder({ page: recipientPage })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await recipientPage
      .getByLabel("Your name", { exact: true })
      .fill("Invited Browser Admin");
    await recipientPage
      .getByLabel("Choose a password", { exact: true })
      .fill(password);
    await recipientPage
      .getByRole("button", { name: "Accept invitation", exact: true })
      .click();
    await expect(recipientPage.getByRole("status")).toContainText(
      "Invitation accepted",
    );
    await expect(recipientPage).toHaveURL(/\/staff\/accept-invitation$/);
    await loginAndEnroll(recipientPage, recipient, password);
    await expect(
      recipientPage.getByRole("heading", { name: "Admin access", exact: true }),
    ).toBeVisible();
    await expect(
      recipientPage.getByRole("link", { name: "Manage staff & permissions" }),
    ).toHaveCount(0);
    expect((await recipientPage.request.get("/api/staff/team")).status()).toBe(
      403,
    );
    await recipientPage.goto("/staff/team");
    await expect(
      recipientPage.getByRole("heading", {
        name: "Super Admin access required",
      }),
    ).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Invited Browser Admin/ }).click();
    await editor.getByLabel("products.moderate", { exact: true }).uncheck();
    await editor.getByLabel("support.manage", { exact: true }).check();
    await editor
      .getByLabel("Action reason", { exact: true })
      .fill("Move this staff member from moderation to support.");
    await editor.getByRole("button", { name: "Review access change" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(
      page.locator(".staff-team-workspace>.workspace-success"),
    ).toContainText("Staff action completed");
    expect(
      (await recipientPage.request.get("/api/private/staff/me")).status(),
    ).toBe(401);
    const member = await db.staffIdentity.findUniqueOrThrow({
      where: { email: recipient },
    });
    expect(member.grants).toEqual(["support.manage"]);
    expect(await db.staffSession.count({ where: { userId: member.id } })).toBe(
      0,
    );
    // Invitation cancellation is confirmed and audited without ever exposing its token.
    await invite
      .getByLabel("Invitation email", { exact: true })
      .fill(cancelledEmail);
    await invite
      .getByLabel("Action reason", { exact: true })
      .fill("Prepare invitation for a cancelled test assignment.");
    await invite.getByRole("button", { name: "Prepare invitation" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(
      page.locator(".staff-team-workspace>.workspace-success"),
    ).toContainText("No external email was sent");
    const cancelledTarget = await message(cancelledEmail);
    const item = page
      .locator(".staff-invitation-list>li")
      .filter({ hasText: cancelledEmail });
    await item
      .getByLabel("Action reason", { exact: true })
      .fill("The assignment was cancelled before onboarding.");
    await item.getByRole("button", { name: "Review cancellation" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm action" })
      .click();
    await expect(item).toContainText("Cancelled");
    const invalid = await recipientPage.request.post(
      "/api/staff/invitations/accept",
      {
        headers: { origin: baseURL! },
        data: {
          token: cancelledTarget.searchParams.get("token"),
          name: "Cancelled recipient",
          password,
        },
      },
    );
    expect(invalid.status()).toBe(400);
    await expect(
      page.getByRole("region", { name: "Staff management audit" }),
    ).toContainText("staff.authority.updated");
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations,
      ).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.screenshot({
      path: testInfo.outputPath("staff-team-dark.png"),
      fullPage: true,
    });
  } finally {
    await recipientContext.close();
    const identities = await db.staffIdentity.findMany({
      where: { email: { in: [email, recipient, cancelledEmail] } },
      select: { id: true },
    });
    await db.staffInvitation.deleteMany({
      where: { invitedBy: { in: identities.map((i) => i.id) } },
    });
    await db.staffIdentity.deleteMany({
      where: { id: { in: identities.map((i) => i.id) } },
    });
    await db.$disconnect();
    for (const f of files) await unlink(f);
  }
});
