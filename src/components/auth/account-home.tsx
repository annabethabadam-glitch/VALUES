import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireIdentity } from "@/modules/identity/authorization";
import { IdentityError, type Realm } from "@/modules/identity/policy";
import { Logout } from "./logout";
export async function AccountHome({ realm }: { realm: Realm }) {
  let user;
  try {
    user = await requireIdentity(realm, await headers());
  } catch (e) {
    if (e instanceof IdentityError && e.code === "MFA_REQUIRED")
      redirect("/staff/security");
    if (e instanceof IdentityError && e.status === 401)
      redirect(`/${realm}/login`);
    return (
      <section className="container account-entry">
        <div className="glass-panel">
          <h1>Account access unavailable</h1>
          <p>
            Account access could not be authorized. Try logging in again or
            contact the operator.
          </p>
          <Link href={`/${realm}/login`}>Back to log in</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="container account-entry">
      <div className="account-intro">
        <div className="eyebrow">YOUR {realm.toUpperCase()} ACCOUNT</div>
        <h1>Welcome, {user.name}.</h1>
        <p>Signed in to your separate {realm} account.</p>
      </div>
      <div className="account-panel glass-panel">
        <h2>
          {realm === "staff"
            ? user.role === "SUPER_ADMIN"
              ? "Super Admin access"
              : "Admin access"
            : realm === "seller"
              ? "Your creator account"
              : "Your buyer account"}
        </h2>
        <p className="identity-help">{user.email} · Email verified</p>
        {realm === "staff" ? (
          <>
            <p>
              Your session has completed two-factor verification. Permissions
              are checked on the server, not granted by a page or menu choice.
            </p>
            {user.role === "SUPER_ADMIN" && (
              <Link className="button button-primary" href="/staff/team">
                Manage staff & permissions
              </Link>
            )}
            <h3>Assigned permissions</h3>
            <p>
              {user.role === "SUPER_ADMIN"
                ? "Super Admin scope (all defined staff permissions)"
                : user.grants.length
                  ? user.grants.join(", ")
                  : "No operational permissions assigned."}
            </p>
            <p>
              Seller review, product moderation and financial operations are not
              implemented in this increment.
            </p>
          </>
        ) : realm === "seller" ? (
          <>
            <p>
              Your login does not approve a seller application or grant access
              to the fictional preview stores. Cloud product management,
              publication, orders and payouts are not open yet.
            </p>
            <Link className="button button-primary" href="/seller/products/new">
              Prepare a local product draft
            </Link>
          </>
        ) : (
          <>
            <p>
              Your buyer account is ready for the next development phase.
              Orders, checkout and purchased downloads are not implemented yet.
              The saved inspiration collection is still browser-local, not
              account-synced.
            </p>
            <Link className="button button-primary" href="/marketplace">
              Explore digital resources
            </Link>
          </>
        )}
        <Logout realm={realm} />
      </div>
    </section>
  );
}
