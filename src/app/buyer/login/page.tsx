import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const metadata = pageMetadata(
  "Buyer log in",
  "Choose a separate buyer or seller account on VALUES. Secure login and registration are not open in this development preview.",
  "/buyer/login",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="login" accountType="buyer" />;
}
