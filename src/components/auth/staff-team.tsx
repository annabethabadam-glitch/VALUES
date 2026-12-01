"use client";
import { useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import {
  X,
  ShieldCheck,
  UserPlus,
  Users,
  History,
  ArrowRight,
} from "lucide-react";
import type { TeamData } from "@/modules/staff/service";
import { assignablePermissions } from "@/modules/staff/contracts";
type Pending = {
  path: string;
  body: Record<string, unknown>;
  description: string;
};
const errors: Record<string, string> = {
  RECENT_MFA_REQUIRED:
    "Verify a current authenticator or recovery code below, then try this action again.",
  LAST_SUPER_ADMIN:
    "This change would remove the last active, verified, MFA-enabled Super Admin. Prepare another eligible Super Admin first.",
  CONFLICT:
    "This record changed, already exists, or has no new changes. Reload the team and review it again.",
  UNAUTHENTICATED: "Your session ended. Log in again before continuing.",
  FORBIDDEN:
    "This action requires an active Super Admin account with verified MFA.",
  INVALID_INPUT: "Check the selected role, permissions and action reason.",
  UNAVAILABLE:
    "The change could not be completed. Reload to check the current state before retrying.",
  RATE_LIMITED: "Too many requests. Wait before trying again.",
};
export function StaffTeam({ initial }: { initial: TeamData }) {
  const [data, setData] = useState(initial),
    [selected, setSelected] = useState(initial.members[0]?.id ?? ""),
    [pending, setPending] = useState<Pending | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [formVersion, setFormVersion] = useState(0),
    [selfChanged, setSelfChanged] = useState(false);
  async function refresh() {
    const r = await fetch(`/api/staff/team?page=${data.page}`, {
      cache: "no-store",
    });
    if (!r.ok) throw new Error();
    setData((await r.json()).data);
  }
  async function confirm() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await fetch(`/api/staff/${pending.path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pending.body),
        cache: "no-store",
      });
      const result = await r.json();
      setPending(null);
      if (!r.ok) {
        setError(
          errors[result.error] ??
            "The action was not completed. Reload and try again.",
        );
        return;
      }
      if (result.selfChanged) {
        setSelfChanged(true);
        setNotice(
          "Your own access or sessions changed. Sign in again to continue.",
        );
        return;
      }
      setNotice(
        pending.path === "invitations"
          ? "Invitation prepared in the private local mail folder for operator delivery. No external email was sent."
          : "Staff action completed. Changes and session revocation were recorded in the audit log.",
      );
      setFormVersion((v) => v + 1);
      try {
        await refresh();
      } catch {
        setError(
          "The action succeeded, but the list could not be refreshed. Reload before making another change.",
        );
      }
    } catch {
      setError(
        "Connection failed. Reload to check the current state before retrying.",
      );
      setPending(null);
    } finally {
      setBusy(false);
    }
  }
  const member = data.members.find((m) => m.id === selected);
  return (
    <div className="staff-team-workspace">
      <div className="staff-team-notice">
        <ShieldCheck size={20} />
        <p>
          Super Admin only. Every change requires MFA verified within the last
          five minutes. Authority changes immediately revoke all target staff
          sessions. Invitations are local-development emails, not external
          delivery.
        </p>
      </div>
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
      {selfChanged ? (
        <Link className="button button-primary" href="/staff/login">
          Sign in again <ArrowRight size={16} />
        </Link>
      ) : (
        <>
          <RecentMfa />
          <div className="staff-team-grid" inert={busy}>
            <section
              className="glass-panel staff-directory"
              aria-labelledby="staff-directory-heading"
            >
              <div className="staff-panel-heading">
                <Users size={19} />
                <h2 id="staff-directory-heading">Staff directory</h2>
                <span>{data.total}</span>
              </div>
              <p>
                Page {data.page} of {data.pages}. Select an account to manage.
              </p>
              <div className="staff-member-list">
                {data.members.map((m) => (
                  <button
                    key={m.id}
                    className="staff-member"
                    type="button"
                    aria-pressed={m.id === selected}
                    onClick={() => setSelected(m.id)}
                  >
                    <strong>
                      {m.name}
                      {m.id === data.actorId ? " (you)" : ""}
                    </strong>
                    <span>{m.email}</span>
                    <span>
                      {m.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"} ·{" "}
                      {m.active ? "Active" : "Deactivated"} ·{" "}
                      {m.twoFactorEnabled ? "MFA enrolled" : "MFA needed"}
                    </span>
                  </button>
                ))}
              </div>
              <nav
                className="staff-pagination"
                aria-label="Staff directory pages"
              >
                {data.page > 1 && (
                  <Link href={`/staff/team?page=${data.page - 1}`}>
                    Previous
                  </Link>
                )}
                {data.page < data.pages && (
                  <Link href={`/staff/team?page=${data.page + 1}`}>
                    Next page
                  </Link>
                )}
              </nav>
            </section>
            <section
              className="glass-panel"
              aria-labelledby="staff-editor-heading"
            >
              <h2 id="staff-editor-heading">Manage staff access</h2>
              {member ? (
                <MemberEditor
                  key={`${member.id}:${member.revision}`}
                  member={member}
                  own={member.id === data.actorId}
                  request={setPending}
                />
              ) : (
                <p>No staff on this page.</p>
              )}
            </section>
            <section
              className="glass-panel staff-invite-panel"
              aria-labelledby="staff-invite-heading"
            >
              <div className="staff-panel-heading">
                <UserPlus size={19} />
                <h2 id="staff-invite-heading">Invite a team member</h2>
              </div>
              <p>
                The recipient sets their own password and must enroll MFA. No
                existing account is overwritten. A new invitation supersedes any
                pending invitation to the same email.
              </p>
              <InvitationForm key={formVersion} request={setPending} />
            </section>
            <section
              className="glass-panel"
              aria-labelledby="staff-invitations-heading"
            >
              <h2 id="staff-invitations-heading">Recent invitations</h2>
              <p>
                The latest 20 invitations. Pending links expire after 72 hours.
                No invite tokens are exposed here.
              </p>
              {!data.invitations.length ? (
                <p>No invitations yet.</p>
              ) : (
                <ul className="staff-invitation-list">
                  {data.invitations.map((i) => {
                    const state = i.status;
                    return (
                      <li key={i.id}>
                        <strong>{i.email}</strong>
                        <span>
                          {i.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"} ·{" "}
                          {state} · Expires {i.expiresAt.slice(0, 10)} UTC
                        </span>
                        {state === "Pending" && (
                          <CancelInvitation
                            id={i.id}
                            revision={i.revision}
                            email={i.email}
                            request={setPending}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
          <section
            className="glass-panel staff-audit"
            aria-labelledby="staff-audit-heading"
          >
            <div className="staff-panel-heading">
              <History size={19} />
              <h2 id="staff-audit-heading">Staff management audit</h2>
            </div>
            <p>
              Latest 30 management events, newest first. Actor and target use
              opaque IDs. Do not put passwords, invitation links or personal
              secrets in action reasons.
            </p>
            {!data.events.length ? (
              <p>No management actions recorded yet.</p>
            ) : (
              <ol>
                {data.events.map((e) => (
                  <li key={e.id}>
                    <strong>{e.event}</strong>
                    <span>
                      {e.createdAt.replace("T", " ").slice(0, 19)} UTC
                    </span>
                    <p>{e.reason}</p>
                    <details>
                      <summary>Actor, target & change details</summary>
                      <p>
                        Actor: {e.actorId}
                        <br />
                        Target: {e.targetId}
                      </p>
                      <pre>{JSON.stringify(e.changes, null, 2)}</pre>
                    </details>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
      <Dialog.Root
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !busy) setPending(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content
            className="staff-confirm glass-panel"
            onEscapeKeyDown={(e) => {
              if (busy) e.preventDefault();
            }}
            onInteractOutside={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <Dialog.Title>Confirm staff action</Dialog.Title>
            <Dialog.Description>
              {pending?.description} This action is audited. Review the target
              carefully.
            </Dialog.Description>
            <div className="draft-actions">
              <button
                type="button"
                className="button button-primary"
                disabled={busy}
                onClick={confirm}
              >
                {busy ? "Applying…" : "Confirm action"}
              </button>
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => setPending(null)}
              >
                Cancel
              </button>
            </div>
            <Dialog.Close
              disabled={busy}
              className="icon-link staff-confirm-close"
              aria-label="Close confirmation"
            >
              <X size={19} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
function AuthorityFields({
  role,
  setRole,
  grants = [],
}: {
  role: string;
  setRole: (role: string) => void;
  grants?: string[];
}) {
  return (
    <>
      <label>
        Staff role
        <select
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="ADMIN">Admin</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
      </label>
      {role === "ADMIN" ? (
        <fieldset className="staff-grants">
          <legend>Assigned operational permissions</legend>
          {assignablePermissions.map((p) => (
            <label key={p}>
              <input
                type="checkbox"
                name="grants"
                value={p}
                defaultChecked={grants.includes(p)}
              />
              <span>{p}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="identity-help">
          Super Admin receives all defined staff permissions. Only verified,
          MFA-enabled active Super Admin accounts count toward last-owner
          protection.
        </p>
      )}
    </>
  );
}
function Reason() {
  return (
    <label>
      Action reason
      <textarea
        name="reason"
        required
        minLength={10}
        maxLength={500}
        rows={3}
        placeholder="Explain why this access change is needed. No secrets or private personal details."
      />
    </label>
  );
}
function InvitationForm({ request }: { request: (p: Pending) => void }) {
  const [role, setRole] = useState("ADMIN");
  return (
    <form
      className="identity-form staff-action-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        request({
          path: "invitations",
          body: {
            email: d.get("email"),
            role,
            grants: d.getAll("grants"),
            reason: d.get("reason"),
          },
          description: `Invite ${d.get("email")} as ${role === "ADMIN" ? "Admin" : "Super Admin"}. An unaccepted Super Admin invitation does not replace an eligible owner.`,
        });
      }}
    >
      <label>
        Invitation email
        <input
          type="email"
          name="email"
          autoComplete="off"
          required
          maxLength={254}
        />
      </label>
      <AuthorityFields role={role} setRole={setRole} />
      <Reason />
      <button className="button button-primary">Prepare invitation</button>
    </form>
  );
}
function MemberEditor({
  member,
  own,
  request,
}: {
  member: TeamData["members"][number];
  own: boolean;
  request: (p: Pending) => void;
}) {
  const [role, setRole] = useState<string>(member.role);
  return (
    <form
      className="identity-form staff-action-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const action = (e.nativeEvent as SubmitEvent)
          .submitter as HTMLButtonElement;
        const revoke = action?.value === "revoke";
        request({
          path: revoke ? "revoke-sessions" : "member",
          body: {
            id: member.id,
            expectedRevision: member.revision,
            reason: d.get("reason"),
            ...(!revoke
              ? {
                  role,
                  grants: d.getAll("grants"),
                  active: d.get("active") === "on",
                }
              : {}),
          },
          description: revoke
            ? `Revoke every staff session for ${member.name}. ${own ? "This includes your current session." : ""}`
            : `Update ${member.name} (${member.email}) to ${role === "ADMIN" ? "Admin" : "Super Admin"}, ${d.get("active") === "on" ? "active" : "deactivated"}, with ${role === "ADMIN" ? d.getAll("grants").length : "all defined"} permissions. All their staff sessions will be revoked. ${own ? "Your current session will also end." : ""}`,
        });
      }}
    >
      <p className="identity-help">
        {member.name} · {member.email}
        <br />
        Revision {member.revision} ·{" "}
        {member.twoFactorEnabled ? "MFA enrolled" : "MFA not enrolled"}
      </p>
      <AuthorityFields role={role} setRole={setRole} grants={member.grants} />
      <label className="staff-inline-check">
        <input type="checkbox" name="active" defaultChecked={member.active} />
        <span>Account active</span>
      </label>
      <Reason />
      <div className="draft-actions">
        <button
          className="button button-primary"
          name="operation"
          value="update"
        >
          Review access change
        </button>
        <button
          className="button button-outline"
          name="operation"
          value="revoke"
        >
          Revoke all sessions
        </button>
      </div>
    </form>
  );
}
function CancelInvitation({
  id,
  revision,
  email,
  request,
}: {
  id: string;
  revision: number;
  email: string;
  request: (p: Pending) => void;
}) {
  return (
    <form
      className="identity-form staff-action-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        request({
          path: "cancel-invitation",
          body: { id, expectedRevision: revision, reason: d.get("reason") },
          description: `Cancel the invitation for ${email}. The existing link will no longer work.`,
        });
      }}
    >
      <Reason />
      <button className="button button-outline">Review cancellation</button>
    </form>
  );
}
function RecentMfa() {
  const [backup, setBackup] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  return (
    <section
      className="glass-panel staff-stepup"
      aria-labelledby="staff-stepup-heading"
    >
      <h2 id="staff-stepup-heading">Verify a recent second factor</h2>
      <p>
        Required for staff changes if your last MFA verification was more than
        five minutes ago.
      </p>
      <form
        className="identity-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setNotice("");
          setError("");
          const f = e.currentTarget;
          const d = new FormData(f);
          try {
            const r = await fetch(
              `/api/auth/staff/two-factor/${backup ? "verify-backup-code" : "verify-totp"}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: d.get("code") }),
              },
            );
            if (!r.ok) throw new Error();
            f.reset();
            setNotice(
              "Second factor verified. You can now submit a staff change.",
            );
          } catch {
            setError(
              "Code verification failed. Try a valid current code, a recovery code, or sign in again.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          {backup ? "Recovery code" : "Authenticator code"}
          <input
            name="code"
            autoComplete="one-time-code"
            inputMode={backup ? "text" : "numeric"}
            required
            minLength={6}
            maxLength={32}
            disabled={busy}
          />
        </label>
        <button className="button button-outline" disabled={busy}>
          {busy ? "Verifying…" : "Verify second factor"}
        </button>
      </form>
      <button
        className="identity-text-button"
        disabled={busy}
        onClick={() => setBackup((v) => !v)}
      >
        {backup ? "Use authenticator" : "Use a recovery code"}
      </button>
      {notice && (
        <p role="status" className="workspace-success">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="workspace-error">
          {error}
        </p>
      )}
    </section>
  );
}
