import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const metadata = pageMetadata(
  "sign up",
  "Choose a separate buyer or seller account on VALUES. Secure login and registration are not open in this development preview.",
  "/signup",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="signup" />;
}
