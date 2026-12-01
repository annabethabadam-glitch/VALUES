"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Realm } from "@/modules/identity/policy";
export function Logout({ realm }: { realm: Realm }) {
  const router = useRouter();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function revoke(all: boolean) {
    setBusy(true);
    setError("");
    try {
      if (all) {
        const r = await fetch(`/api/auth/${realm}/revoke-sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (!r.ok) throw new Error();
      }
      const r = await fetch(`/api/auth/${realm}/sign-out`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!r.ok) throw new Error();
      router.push(`/${realm}/login`);
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="draft-actions">
        <button
          className="button button-outline"
          disabled={busy}
          onClick={() => revoke(false)}
        >
          Log out
        </button>
        <button
          className="button button-outline"
          disabled={busy}
          onClick={() => revoke(true)}
        >
          Log out all {realm} sessions
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
