import { AccountHome } from "@/components/auth/account-home";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Buyer account",
  "Your separate VALUES account.",
  "/buyer",
  { private: true },
);
export default function Page() {
  return <AccountHome realm="buyer" />;
}
