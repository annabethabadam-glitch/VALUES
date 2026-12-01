import { describe, it, expect } from "vitest";
import {
  inviteSchema,
  updateStaffSchema,
  acceptInviteSchema,
  teamQuerySchema,
  assignablePermissions,
} from "@/modules/staff/contracts";
const reason = "Approved operational responsibility.";
describe("staff authority contracts", () => {
  it("normalizes recipient email and strips no unrecognized authority fields", () => {
    const v = {
      email: " Admin@Example.test ",
      role: "ADMIN",
      grants: [],
      reason,
    };
    expect(inviteSchema.parse(v).email).toBe("admin@example.test");
    expect(inviteSchema.safeParse({ ...v, active: true }).success).toBe(false);
  });
  it("never assigns staff or security delegation to an Admin", () => {
    expect(assignablePermissions).not.toContain("staff.manage");
    expect(assignablePermissions).not.toContain("security.manage");
    for (const grants of [
      ["staff.manage"],
      ["security.manage"],
      ["unknown"],
      ["products.moderate", "products.moderate"],
    ])
      expect(
        inviteSchema.safeParse({
          email: "a@example.test",
          role: "ADMIN",
          grants,
          reason,
        }).success,
      ).toBe(false);
  });
  it("makes Super Admin permissions inherent, not a second grant list", () => {
    expect(
      inviteSchema.safeParse({
        email: "a@example.test",
        role: "SUPER_ADMIN",
        grants: [],
        reason,
      }).success,
    ).toBe(true);
    expect(
      inviteSchema.safeParse({
        email: "a@example.test",
        role: "SUPER_ADMIN",
        grants: ["products.moderate"],
        reason,
      }).success,
    ).toBe(false);
  });
  it("requires exact revisions, boolean status and a meaningful bounded reason", () => {
    const v = {
      role: "ADMIN",
      grants: [],
      active: true,
      expectedRevision: 0,
      reason,
    };
    expect(updateStaffSchema.safeParse(v).success).toBe(true);
    for (const patch of [
      { expectedRevision: -1 },
      { expectedRevision: 1.5 },
      { active: "true" },
      { reason: "short" },
      { reason: "x".repeat(501) },
      { actorId: "injected" },
    ])
      expect(updateStaffSchema.safeParse({ ...v, ...patch }).success).toBe(
        false,
      );
  });
  it("rejects client-supplied identity/email/role on invitation acceptance", () => {
    const v = {
      token: "a".repeat(43),
      name: "Team member",
      password: "A unique test passphrase",
    };
    expect(acceptInviteSchema.safeParse(v).success).toBe(true);
    for (const patch of [
      { email: "other@example.test" },
      { role: "SUPER_ADMIN" },
      { token: "too short" },
      { password: "short" },
    ])
      expect(acceptInviteSchema.safeParse({ ...v, ...patch }).success).toBe(
        false,
      );
  });
  it("bounds directory paging and rejects unknown filters", () => {
    expect(teamQuerySchema.parse({})).toEqual({ page: 1 });
    expect(teamQuerySchema.parse({ page: "100" })).toEqual({ page: 100 });
    for (const v of [
      { page: 0 },
      { page: 101 },
      { page: 1.5 },
      { page: "nope" },
      { role: "SUPER_ADMIN" },
    ])
      expect(teamQuerySchema.safeParse(v).success).toBe(false);
  });
});
