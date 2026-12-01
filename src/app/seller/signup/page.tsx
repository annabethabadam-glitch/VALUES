import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const metadata = pageMetadata(
  "Seller sign up",
  "Choose a separate buyer or seller account on VALUES. Secure login and registration are not open in this development preview.",
  "/seller/signup",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="signup" accountType="seller" />;
}
