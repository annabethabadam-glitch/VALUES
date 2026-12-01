"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function StaffEnrollment() {
  const [setup, setSetup] = useState<{
      totpURI: string;
      backupCodes: string[];
    } | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const r = await fetch(
        `/api/auth/staff/two-factor/${setup ? "verify-totp" : "enable"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            setup
              ? { code: data.get("code") }
              : { password: data.get("password") },
          ),
        },
      );
      const result = await r.json();
      if (!r.ok) throw new Error();
      if (setup) {
        setSetup(null);
        router.push("/staff");
        router.refresh();
      } else setSetup(result);
    } catch {
      setError(
        "Setup could not be completed. Check your password/code or try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="identity-access">
      <p>
        Staff permissions stay locked until a valid second factor is verified.
        Use a trusted authenticator app. Do not share the setup secret or
        recovery codes.
      </p>
      {setup && (
        <div className="mfa-material">
          <h2>Authenticator setup</h2>
          <p>
            Add this setup key to your authenticator (issuer: VALUES Staff).
          </p>
          <code>{new URL(setup.totpURI).searchParams.get("secret")}</code>
          <h3>Save your recovery codes securely</h3>
          <p>
            These codes are shown only during setup and each is single-use. Keep
            them outside this browser.
          </p>
          <ul>
            {setup.backupCodes.map((code) => (
              <li key={code}>
                <code>{code}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form onSubmit={submit} className="identity-form">
        <fieldset disabled={busy}>
          <legend>
            {setup
              ? "Confirm authenticator"
              : "Set up two-factor authentication"}
          </legend>
          <label>
            {setup ? "Authenticator code" : "Current password"}
            <input
              key={setup ? "code" : "password"}
              name={setup ? "code" : "password"}
              type={setup ? "text" : "password"}
              autoComplete={setup ? "one-time-code" : "current-password"}
              required
              maxLength={setup ? 6 : 128}
              minLength={setup ? 6 : 12}
            />
          </label>
          <button className="button button-primary">
            {busy
              ? "Please wait…"
              : setup
                ? "Verify and continue"
                : "Set up authenticator"}
          </button>
        </fieldset>
      </form>
      {error && (
        <p className="workspace-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
