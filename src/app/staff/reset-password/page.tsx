import { AuthForm } from "@/components/auth/auth-form";
import { identityEnabled } from "@/modules/identity/page-access";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Reset password",
  "Reset your separate staff account password.",
  "/staff/reset-password",
  { private: true },
);
export default function Page() {
  return (
    <section className="container account-entry">
      <div className="account-panel glass-panel">
        <h1>Reset your staff password</h1>
        <AuthForm realm="staff" mode="reset" enabled={identityEnabled()} />
      </div>
    </section>
  );
}
