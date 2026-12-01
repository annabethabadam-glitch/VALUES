import { AcceptStaffInvitation } from "@/components/auth/accept-staff-invitation";
import { pageMetadata } from "@/modules/seo/config";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Accept staff invitation",
  "Private, one-use staff invitation. No public staff registration.",
  "/staff/accept-invitation",
  { private: true },
);
export default function Page() {
  return (
    <section className="container account-entry">
      <div className="account-intro">
        <div className="eyebrow">BY INVITATION ONLY</div>
        <h1>Your place on the team.</h1>
        <p>
          Keep this link private. It can only create the staff account specified
          by your inviter.
        </p>
      </div>
      <div className="account-panel glass-panel">
        <AcceptStaffInvitation />
      </div>
    </section>
  );
}
