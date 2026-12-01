import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StaffEnrollment } from "@/components/auth/staff-enrollment";
import { Logout } from "@/components/auth/logout";
import { requireIdentity } from "@/modules/identity/authorization";
import { IdentityError } from "@/modules/identity/policy";
export const dynamic = "force-dynamic";
export default async function Page() {
  let user;
  try {
    user = await requireIdentity("staff", await headers(), {
      allowStaffSetup: true,
    });
  } catch (e) {
    if (e instanceof IdentityError && e.status === 401)
      redirect("/staff/login");
    return (
      <section className="container account-entry">
        <h1>Staff access unavailable</h1>
        <p>Contact the operator to restore access.</p>
      </section>
    );
  }
  if (user.mfaReady) redirect("/staff");
  return (
    <section className="container account-entry">
      <div className="account-panel glass-panel">
        <h1>Secure your staff account</h1>
        <StaffEnrollment />
        <Logout realm="staff" />
      </div>
    </section>
  );
}
