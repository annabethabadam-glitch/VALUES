import { describe, it, expect } from "vitest";
import { loginSections } from "@/modules/identity/entry";
import { realmSchema, hasPermission } from "@/modules/identity/policy";
describe("four login sections are navigation, not authority", () => {
  it("provides four distinct login paths and labels", () => {
    expect(loginSections.map((s) => s.id)).toEqual([
      "buyer",
      "seller",
      "admin",
      "super-admin",
    ]);
    expect(new Set(loginSections.map((s) => s.label)).size).toBe(4);
  });
  it("keeps buyer/seller credentials separate and both staff roles in the protected staff realm", () => {
    expect(loginSections.map((s) => s.realm)).toEqual([
      "buyer",
      "seller",
      "staff",
      "staff",
    ]);
    for (const s of loginSections)
      expect(realmSchema.safeParse(s.realm).success).toBe(true);
    for (const s of ["admin", "super-admin"])
      expect(realmSchema.safeParse(s).success).toBe(false);
  });
  it("allows public registration only for buyer/seller", () => {
    expect(
      loginSections.filter((s) => s.publicSignup).map((s) => s.id),
    ).toEqual(["buyer", "seller"]);
  });
  it("never treats a login section ID as a privileged role", () => {
    for (const section of loginSections)
      expect(hasPermission(section.id, [], "staff.manage")).toBe(false);
    expect(hasPermission("ADMIN", [], "staff.manage")).toBe(false);
  });
});
