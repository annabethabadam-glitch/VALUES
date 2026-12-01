"use client";
import { useState } from "react";
import Link from "next/link";
export function AcceptStaffInvitation() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [accepted, setAccepted] = useState(false);
  return (
    <>
      <p className="identity-development">
        Development staff invitation. This private link binds your email and
        assigned role. You choose your own password; staff access still requires
        authenticator enrollment after login.
      </p>
      {accepted ? (
        <div role="status">
          <p className="workspace-success">
            Invitation accepted. Log in with the email this invitation was sent
            to, then set up two-factor authentication.
          </p>
          <Link className="button button-primary" href="/staff/login">
            Go to staff log in
          </Link>
        </div>
      ) : (
        <form
          className="identity-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const d = new FormData(e.currentTarget);
            try {
              const r = await fetch("/api/staff/invitations/accept", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  token: new URL(location.href).searchParams.get("token") ?? "",
                  name: d.get("name"),
                  password: d.get("password"),
                }),
                cache: "no-store",
              });
              if (!r.ok) {
                setError(
                  r.status === 429
                    ? "Too many attempts. Try again later."
                    : "This invitation could not be accepted. It may be invalid, expired, cancelled or already used. Contact your Super Admin.",
                );
                return;
              }
              history.replaceState(null, "", "/staff/accept-invitation");
              setAccepted(true);
            } catch {
              setError("Connection failed. Try again or contact the operator.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy}>
            <legend>Accept staff invitation</legend>
            <label>
              Your name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
              />
            </label>
            <label>
              Choose a password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                aria-describedby="invite-password-guidance"
              />
            </label>
            <p id="invite-password-guidance" className="identity-help">
              Use a unique 12–128 character passphrase. Do not share the
              invitation link or your password.
            </p>
            <button className="button button-primary">
              {busy ? "Accepting…" : "Accept invitation"}
            </button>
          </fieldset>
        </form>
      )}
      {error && (
        <p className="workspace-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
