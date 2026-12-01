import { AccountEntry } from "@/components/account-entry";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Buyer sign up",
  "Choose a separate buyer or seller account on VALUES. Buyer and seller accounts use independent credentials and verified email addresses.",
  "/buyer/signup",
  { private: true },
);
export default function Page() {
  return <AccountEntry mode="signup" accountType="buyer" />;
}
