/** Login navigation only. Never use a selected section as authorization or an assigned staff role. */
export const loginSections = [
  {
    id: "buyer",
    label: "Buyer",
    title: "I’m a buyer",
    description:
      "Discover digital resources and find your next creative starting point.",
    realm: "buyer",
    publicSignup: true,
  },
  {
    id: "seller",
    label: "Seller",
    title: "I’m a seller",
    description:
      "Bring your digital products and original designs to a creative marketplace.",
    realm: "seller",
    publicSignup: true,
  },
  {
    id: "admin",
    label: "Admin",
    title: "I’m an Admin",
    description:
      "Invited staff access for your assigned operational responsibilities. MFA required.",
    realm: "staff",
    publicSignup: false,
  },
  {
    id: "super-admin",
    label: "Super Admin",
    title: "I’m a Super Admin",
    description:
      "Restricted owner access for staff, permissions and platform oversight. MFA required.",
    realm: "staff",
    publicSignup: false,
  },
] as const;
export type LoginSection = (typeof loginSections)[number]["id"];
