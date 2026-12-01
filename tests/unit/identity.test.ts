import { describe, it, expect } from "vitest";
import {
  identityConfig,
  hasPermission,
  registrationSchema,
  realmSchema,
} from "@/modules/identity/policy";
const config = {
  AUTH_SECRET: "a".repeat(64),
  AUTH_EMAIL_MODE: "local",
  AUTH_BASE_URL: "http://localhost:3000",
  APP_ENV: "test",
};
describe("identity policy", () => {
  it("fails closed without secrets, email delivery or production approval", () => {
    for (const change of [
      { AUTH_SECRET: undefined },
      { AUTH_SECRET: "weak" },
      { AUTH_EMAIL_MODE: "disabled" },
      { APP_ENV: "production" },
      { VERCEL: "1" },
      { AUTH_BASE_URL: "http://evil.test" },
      { AUTH_BASE_URL: "https://user:pass@example.com" },
      { AUTH_BASE_URL: "https://example.com/path" },
    ])
      expect(() => identityConfig({ ...config, ...change })).toThrow();
  });
  it("only trusts exact configured origins and requires secure cookies on HTTPS", () => {
    const c = identityConfig({
      ...config,
      AUTH_BASE_URL: "https://values.example",
      AUTH_TRUSTED_ORIGINS: "http://localhost:3000",
    });
    expect(c.secure).toBe(true);
    expect(c.trusted).toEqual([
      "https://values.example",
      "http://localhost:3000",
    ]);
  });
  it("denies arbitrary roles and does not allow an Admin to inherit unassigned grants", () => {
    expect(hasPermission("ADMIN", [], "staff.manage")).toBe(false);
    expect(hasPermission("buyer", ["staff.manage"], "staff.manage")).toBe(
      false,
    );
    expect(
      hasPermission("ADMIN", ["products.moderate"], "products.moderate"),
    ).toBe(true);
    expect(hasPermission("SUPER_ADMIN", [], "staff.manage")).toBe(true);
  });
  it("validates credentials and strips caller supplied role/verification flags", () => {
    const d = registrationSchema.parse({
      email: "person@example.test",
      password: "Long unique passphrase",
      name: "  New Creator  ",
      role: "SUPER_ADMIN",
      emailVerified: true,
    });
    expect(d.name).toBe("New Creator");
    expect(d).not.toHaveProperty("role");
    expect(d).not.toHaveProperty("emailVerified");
    expect(
      registrationSchema.safeParse({ ...d, password: "short" }).success,
    ).toBe(false);
    expect(realmSchema.safeParse("superadmin").success).toBe(false);
  });
});
