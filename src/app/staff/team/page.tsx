import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StaffTeam } from "@/components/auth/staff-team";
import { listTeam } from "@/modules/staff/service";
import { teamQuerySchema, StaffError } from "@/modules/staff/contracts";
import { IdentityError } from "@/modules/identity/policy";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Staff access management",
  "Restricted Super Admin staff directory, invitations, permissions and audit.",
  "/staff/team",
  { private: true },
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = teamQuerySchema.safeParse(await searchParams);
  if (!q.success)
    return (
      <section className="container account-entry">
        <h1>Invalid directory page</h1>
        <Link href="/staff/team">Reset directory</Link>
      </section>
    );
  let data;
  try {
    data = await listTeam(await headers(), q.data.page);
  } catch (e) {
    if (e instanceof IdentityError && e.status === 401)
      redirect("/staff/login");
    if (e instanceof IdentityError && e.code === "MFA_REQUIRED")
      redirect("/staff/security");
    return (
      <section className="container account-entry">
        <div className="glass-panel">
          <h1>
            {e instanceof StaffError && e.code === "FORBIDDEN"
              ? "Super Admin access required"
              : "Staff management unavailable"}
          </h1>
          <p>
            Staff authority could not be authorized. No changes have been made.
          </p>
          <Link className="text-link" href="/staff">
            Back to your account
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="container staff-team-page">
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/staff">Staff account</Link>
          <span>/</span>Team access
        </div>
        <div className="eyebrow">SUPER ADMIN · ACCESS & ACCOUNTABILITY</div>
        <h1>The right access. Clear responsibility.</h1>
        <p>
          Invite staff, assign operational permissions and review security
          changes. No seller approval, product moderation or financial
          operations are enabled by this page.
        </p>
      </div>
      <StaffTeam key={data.page} initial={data} />
    </section>
  );
}
