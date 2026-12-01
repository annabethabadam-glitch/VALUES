"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Realm } from "@/modules/identity/policy";
export function AuthForm({
  realm,
  mode,
  enabled,
  staffLabel,
}: {
  realm: Realm;
  mode: "login" | "signup" | "reset";
  enabled: boolean;
  staffLabel?: "Admin" | "Super Admin";
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [mfa, setMfa] = useState(false),
    [backup, setBackup] = useState(false),
    [recovery, setRecovery] = useState(false);
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const data = new FormData(event.currentTarget);
    let endpoint = mode === "signup" ? "sign-up/email" : "sign-in/email";
    let body: Record<string, unknown> = {
      email: data.get("email"),
      password: data.get("password"),
    };
    if (mode === "signup") body.name = data.get("name");
    if (recovery) {
      endpoint = "request-password-reset";
      body = { email: data.get("email") };
    }
    if (mode === "reset") {
      endpoint = "reset-password";
      body = {
        token: new URL(location.href).searchParams.get("token") ?? "",
        newPassword: data.get("password"),
      };
    }
    if (mfa) {
      endpoint = backup
        ? "two-factor/verify-backup-code"
        : "two-factor/verify-totp";
      body = { code: data.get("code") };
    }
    try {
      const response = await fetch(`/api/auth/${realm}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Too many attempts. Wait 15 minutes before trying again."
            : response.status === 503
              ? "Account access is unavailable. Your request could not be completed."
              : mfa
                ? "The code could not be verified. Try a current code or a recovery code."
                : "Unable to continue. Check your details and email verification, then try again.",
        );
        return;
      }
      if (recovery) {
        setNotice(
          "If an eligible account exists, password recovery instructions have been prepared. In this development environment, an operator must deliver the local email.",
        );
        return;
      }
      if (mode === "signup") {
        setNotice(
          "If this address is eligible, a verification email has been prepared. In this development environment, an operator must deliver the local email. Verify your address before logging in.",
        );
        return;
      }
      if (mode === "reset") {
        setNotice(
          "Password updated. Previous sessions have been revoked. You can now log in.",
        );
        return;
      }
      if (result.twoFactorRedirect) {
        setMfa(true);
        return;
      }
      router.push(`/${realm}`);
      router.refresh();
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="identity-access">
      <p className="identity-development">
        Development authentication · verification emails are saved locally for
        operator delivery. No external email service is connected. If the
        embedded preview blocks cookies, open the preview in a separate browser
        tab.
      </p>
      {!enabled && (
        <p className="workspace-error" role="alert">
          Account access is not configured. Please contact the operator. No
          credentials will be submitted.
        </p>
      )}
      <form className="identity-form" onSubmit={submit}>
        <fieldset disabled={!enabled || busy}>
          <legend>
            {mfa
              ? "Verify your second factor"
              : recovery
                ? "Recover your account"
                : mode === "reset"
                  ? "Set a new password"
                  : `${realm === "staff" && staffLabel ? staffLabel : realm[0].toUpperCase() + realm.slice(1)} ${mode === "signup" ? "sign up" : "log in"}`}
          </legend>
          {!mfa && mode !== "reset" && (
            <>
              {mode === "signup" && !recovery && (
                <label>
                  Name
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </label>
              )}
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                />
              </label>
            </>
          )}
          {!mfa && !recovery && (
            <label>
              <span id="password-label">
                {mode === "reset" ? "New password" : "Password"}
              </span>
              <input
                name="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                minLength={12}
                maxLength={128}
                aria-labelledby="password-label"
                aria-describedby="password-guidance"
              />
              <span id="password-guidance">
                Use 12–128 characters. A unique passphrase is recommended.
              </span>
            </label>
          )}
          {mfa && (
            <label>
              {backup ? "Recovery code" : "Authenticator code"}
              <input
                name="code"
                autoComplete="one-time-code"
                inputMode={backup ? "text" : "numeric"}
                required
                minLength={6}
                maxLength={32}
              />
            </label>
          )}
          <button className="button button-primary" type="submit">
            {busy
              ? "Please wait…"
              : mfa
                ? "Verify code"
                : recovery
                  ? "Send recovery instructions"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "reset"
                      ? "Update password"
                      : "Log in"}
          </button>
        </fieldset>
      </form>
      {error && (
        <p className="workspace-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="workspace-success" role="status">
          {notice}
        </p>
      )}
      {mode === "login" && !mfa && (
        <button
          className="identity-text-button"
          type="button"
          disabled={busy}
          onClick={() => {
            setRecovery(!recovery);
            setNotice("");
            setError("");
          }}
        >
          {recovery ? "Back to log in" : "Forgot your password?"}
        </button>
      )}
      {mfa && (
        <button
          className="identity-text-button"
          type="button"
          disabled={busy}
          onClick={() => setBackup(!backup)}
        >
          {backup ? "Use authenticator code" : "Use a recovery code"}
        </button>
      )}
      {mode === "login" && !mfa && (
        <p className="identity-help">
          Need verification again? <Resend realm={realm} enabled={enabled} />
        </p>
      )}
      {mode === "reset" && (
        <Link className="text-link" href={`/${realm}/login`}>
          Back to log in
        </Link>
      )}
    </div>
  );
}
function Resend({ realm, enabled }: { realm: Realm; enabled: boolean }) {
  const [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <button
        className="identity-text-button"
        disabled={!enabled || busy}
        type="button"
        onClick={async (event) => {
          const email = event.currentTarget
            .closest(".identity-access")
            ?.querySelector<HTMLInputElement>('input[name="email"]')?.value;
          if (!email) {
            setNotice("Enter your email address above first.");
            return;
          }
          setBusy(true);
          try {
            const r = await fetch(
              `/api/auth/${realm}/send-verification-email`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
              },
            );
            setNotice(
              r.ok
                ? "If eligible, verification instructions have been prepared for local operator delivery."
                : "Request unavailable. Please try again later.",
            );
          } catch {
            setNotice("Connection failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        Resend verification
      </button>
      {notice && <span role="status">{notice}</span>}
    </>
  );
}
