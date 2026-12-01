import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const metadata = pageMetadata(
  "log in",
  "Choose a separate buyer or seller account on VALUES. Secure login and registration are not open in this development preview.",
  "/login",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="login" />;
}
