import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const metadata = pageMetadata(
  "Buyer sign up",
  "Choose a separate buyer or seller account on VALUES. Secure login and registration are not open in this development preview.",
  "/buyer/signup",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="signup" accountType="buyer" />;
}
