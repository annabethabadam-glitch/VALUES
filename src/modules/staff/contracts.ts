import { z } from "zod";
import { permissions } from "@/modules/identity/policy";
export const assignablePermissions = permissions.filter(
  (p) => p !== "staff.manage" && p !== "security.manage",
);
export const reasonSchema = z
  .string()
  .trim()
  .min(10, "Explain this staff action in at least 10 characters.")
  .max(500);
const authority = {
  role: z.enum(["ADMIN", "SUPER_ADMIN"]),
  grants: z
    .array(z.enum(permissions))
    .max(permissions.length)
    .refine((g) => new Set(g).size === g.length, "Permissions must be unique."),
};
function validAuthority(value: { role: string; grants: string[] }) {
  return value.role === "SUPER_ADMIN"
    ? value.grants.length === 0
    : value.grants.every(
        (g) => g !== "staff.manage" && g !== "security.manage",
      );
}
export const inviteSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    ...authority,
    reason: reasonSchema,
  })
  .strict()
  .refine(
    validAuthority,
    "Super Admin has inherent permissions. Admin cannot be assigned staff/security administration.",
  );
export const updateStaffSchema = z
  .object({
    ...authority,
    active: z.boolean(),
    expectedRevision: z.number().int().min(0),
    reason: reasonSchema,
  })
  .strict()
  .refine(validAuthority, "Invalid permissions for this staff role.");
export const revisionReasonSchema = z
  .object({ expectedRevision: z.number().int().min(0), reason: reasonSchema })
  .strict();
export const acceptInviteSchema = z
  .object({
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    name: z.string().trim().min(2).max(80),
    password: z.string().min(12).max(128),
  })
  .strict();
export const teamQuerySchema = z
  .object({ page: z.coerce.number().int().min(1).max(100).default(1) })
  .strict();
export class StaffError extends Error {
  constructor(
    public code:
      | "FORBIDDEN"
      | "RECENT_MFA_REQUIRED"
      | "LAST_SUPER_ADMIN"
      | "CONFLICT"
      | "NOT_FOUND"
      | "INVALID_INVITATION",
    public status: number,
  ) {
    super(code);
  }
}
