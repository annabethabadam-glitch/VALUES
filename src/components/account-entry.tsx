import { AuthForm } from "./auth/auth-form";
import { identityEnabled } from "@/modules/identity/page-access";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ShoppingBag,
  Store,
  ShieldCheck,
  Shield,
  KeyRound,
} from "lucide-react";

import { loginSections, type LoginSection } from "@/modules/identity/entry";

type AccountEntryProps =
  | { mode: "login"; accountType?: LoginSection }
  | { mode: "signup"; accountType?: "buyer" | "seller" };
const sectionIcons = {
  buyer: ShoppingBag,
  seller: Store,
  admin: Shield,
  "super-admin": KeyRound,
};

/** Account navigation never grants a role; server endpoints authenticate each realm separately. */
export function AccountEntry({ mode, accountType }: AccountEntryProps) {
  const signingUp = mode === "signup";
  const selected = loginSections.find((s) => s.id === accountType);
  const staffSection = selected?.realm === "staff";
  const sections = signingUp
    ? loginSections.filter((s) => s.publicSignup)
    : loginSections;
  const otherMode = signingUp ? "login" : "signup";
  const modePath = (nextMode: string) =>
    accountType ? `/${accountType}/${nextMode}` : `/${nextMode}`;
  return (
    <section
      className="container account-entry"
      aria-labelledby="account-heading"
    >
      <div className="account-intro">
        <div className="eyebrow">
          {staffSection
            ? "RESTRICTED STAFF ACCESS"
            : "YOUR NEXT CREATIVE CHAPTER"}
        </div>
        <h1 id="account-heading">
          {staffSection
            ? `${selected.label} log in.`
            : signingUp
              ? "Make room for possibility."
              : "Good to see you here."}
        </h1>
        <p>
          {staffSection
            ? "For invited staff only. Your assigned role and verified second factor determine your access—not the section you choose."
            : signingUp
              ? "How would you like to join VALUES? A place for the people who create, and the people who make it their own."
              : "Four login sections. Choose Buyer, Seller, Admin or Super Admin to continue with your existing account."}
        </p>
      </div>
      <div className="account-panel glass-panel">
        <nav className="account-mode-nav" aria-label="Account access">
          <Link
            href={modePath("login")}
            aria-current={!signingUp ? "page" : undefined}
          >
            Log in
          </Link>
          {!staffSection && (
            <Link
              href={modePath("signup")}
              aria-current={signingUp ? "page" : undefined}
            >
              Sign up
            </Link>
          )}
          {staffSection && <Link href="/login">All login sections</Link>}
        </nav>
        <h2>
          {staffSection
            ? `${selected.label} log in`
            : signingUp
              ? "Sign up as a buyer or seller"
              : "Choose your login section"}
        </h2>
        <p className="account-choice-hint">
          {signingUp
            ? "Public registration is for buyers and sellers only."
            : "Buyer and seller accounts are independent. Admin and Super Admin are assigned staff roles, not public registration options."}
        </p>
        <nav
          className="account-type-grid"
          aria-label="Choose your account type"
        >
          {sections.map(({ id: type, title, description, publicSignup }) => {
            const Icon = sectionIcons[type];
            return (
              <Link
                key={type}
                href={`/${type}/${mode}`}
                className="account-type-card"
                aria-current={accountType === type ? "page" : undefined}
              >
                <span className="account-type-icon">
                  <Icon size={24} strokeWidth={1.5} />
                </span>
                <span className="account-type-copy">
                  <strong>{title}</strong>
                  <span>{description}</span>
                  {!publicSignup && (
                    <span className="account-staff-badge">Invitation only</span>
                  )}
                </span>
                {accountType === type ? (
                  <Check size={20} aria-label="Selected" />
                ) : (
                  <ArrowRight size={19} aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </nav>
        {selected ? (
          <AuthForm
            key={accountType}
            realm={selected.realm}
            staffLabel={selected.realm === "staff" ? selected.label : undefined}
            mode={mode}
            enabled={identityEnabled()}
          />
        ) : (
          <p className="account-preview-note">
            {signingUp
              ? "Choose Buyer or Seller to create a separate account."
              : "Choose one of the four sections above to open its login form. Staff access is invitation-only; no default credentials are provided."}
          </p>
        )}
        {!staffSection && (
          <p className="account-switch-note">
            {signingUp ? "Already have an account?" : "New to VALUES?"}{" "}
            <Link href={modePath(otherMode)}>
              {signingUp ? "Log in" : "Sign up"}
            </Link>
          </p>
        )}
      </div>
      <p className="account-boundary-note">
        <ShieldCheck size={16} aria-hidden="true" />
        Buyer and seller accounts are separate. Staff roles are assigned
        securely. Choosing a login section never grants or upgrades permissions.
      </p>
    </section>
  );
}
