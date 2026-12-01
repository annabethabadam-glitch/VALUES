import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "log in",
  "Choose from four VALUES login sections: Buyer, Seller, Admin or Super Admin. Staff access is invitation-only with mandatory MFA.",
  "/login",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="login" />;
}
