import { AccountHome } from "@/components/auth/account-home";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Seller account",
  "Your separate VALUES account.",
  "/seller",
  { private: true },
);
export default function Page() {
  return <AccountHome realm="seller" />;
}
