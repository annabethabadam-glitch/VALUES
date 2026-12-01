import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Admin log in",
  "Restricted Admin login with mandatory MFA. Staff roles are assigned on the server, never by choosing a login section.",
  "/admin/login",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="login" accountType="admin" />;
}
