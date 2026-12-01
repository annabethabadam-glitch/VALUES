import { AuthForm } from "./auth/auth-form";
import { identityEnabled } from "@/modules/identity/page-access";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ShoppingBag,
  Store,
  ShieldCheck,
} from "lucide-react";

type AccountEntryProps = {
  mode: "login" | "signup";
  accountType?: "buyer" | "seller";
};

/** Account navigation never grants a role; server endpoints authenticate each realm separately. */
export function AccountEntry({ mode, accountType }: AccountEntryProps) {
  const signingUp = mode === "signup";
  const otherMode = signingUp ? "login" : "signup";
  const modePath = (nextMode: string) =>
    accountType ? `/${accountType}/${nextMode}` : `/${nextMode}`;
  return (
    <section
      className="container account-entry"
      aria-labelledby="account-heading"
    >
      <div className="account-intro">
        <div className="eyebrow">YOUR NEXT CREATIVE CHAPTER</div>
        <h1 id="account-heading">
          {signingUp ? "Make room for possibility." : "Good to see you here."}
        </h1>
        <p>
          {signingUp
            ? "How would you like to join VALUES?"
            : "Choose your account type to log in."}{" "}
          A place for the people who create, and the people who make it their
          own.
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
          <Link
            href={modePath("signup")}
            aria-current={signingUp ? "page" : undefined}
          >
            Sign up
          </Link>
        </nav>
        <h2>
          {signingUp
            ? "Sign up as a buyer or seller"
            : "Log in as a buyer or seller"}
        </h2>
        <p className="account-choice-hint">
          Choose the account that fits what you’re here to do.
        </p>
        <nav
          className="account-type-grid"
          aria-label="Choose your account type"
        >
          {(
            [
              {
                type: "buyer",
                title: "I’m a buyer",
                description:
                  "Discover digital resources and find your next creative starting point.",
                Icon: ShoppingBag,
              },
              {
                type: "seller",
                title: "I’m a seller",
                description:
                  "Bring your digital products and original designs to a creative marketplace.",
                Icon: Store,
              },
            ] as const
          ).map(({ type, title, description, Icon }) => (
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
              </span>
              {accountType === type ? (
                <Check size={20} aria-label="Selected" />
              ) : (
                <ArrowRight size={19} aria-hidden="true" />
              )}
            </Link>
          ))}
        </nav>
        {accountType ? (
          <AuthForm
            realm={accountType}
            mode={mode}
            enabled={identityEnabled()}
          />
        ) : (
          <p className="account-preview-note">
            Choose a buyer or seller account. Each has separate credentials and
            sessions.
          </p>
        )}
        <p className="account-switch-note">
          {signingUp ? "Already have an account?" : "New to VALUES?"}{" "}
          <Link href={modePath(otherMode)}>
            {signingUp ? "Log in" : "Sign up"}
          </Link>
        </p>
      </div>
      <p className="account-boundary-note">
        <ShieldCheck size={16} aria-hidden="true" />
        Buyer and seller accounts are separate. Choosing one here does not grant
        access to the other.
      </p>
    </section>
  );
}
