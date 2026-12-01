import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Super Admin log in",
  "Restricted Super Admin login with mandatory MFA. Staff roles are assigned on the server, never by choosing a login section.",
  "/super-admin/login",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="login" accountType="super-admin" />;
}
