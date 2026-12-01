import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { identityEnabled } from "@/modules/identity/page-access";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Staff log in",
  "Restricted Admin and Super Admin access with mandatory two-factor authentication.",
  "/staff/login",
  { private: true },
);
export default function Page() {
  return (
    <section className="container account-entry">
      <div className="account-intro">
        <div className="eyebrow">RESTRICTED STAFF ACCESS</div>
        <h1>Admin & Super Admin</h1>
        <p>
          Access is provisioned by the operator. There is no public staff
          registration.
        </p>
      </div>
      <div className="account-panel glass-panel">
        <nav className="account-mode-nav" aria-label="Staff login sections">
          <Link href="/admin/login">Admin log in</Link>
          <Link href="/super-admin/login">Super Admin log in</Link>
          <Link href="/login">All login sections</Link>
        </nav>
        <h2>Staff log in</h2>
        <AuthForm realm="staff" mode="login" enabled={identityEnabled()} />
      </div>
    </section>
  );
}
