"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Phase = "checking" | "ready" | "invalid" | "done";

export default function ResetPassword() {
  const supabase = createClient();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("checking");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const hasCode = url.searchParams.has("code") || hash.get("type") === "recovery";
    const urlError = url.searchParams.get("error_description") || hash.get("error_description");
    if (urlError || !hasCode) {
      setPhase("invalid");
      return;
    }

    // the client library exchanges the link's code for a short recovery session by itself
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setPhase("ready");
    });
    const t = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      setPhase((p) => (p === "checking" ? (data.session ? "ready" : "invalid") : p));
    }, 2500);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    if (pw !== pw2) return setErr("The two passwords do not match.");
    setBusy(true);
    setErr(null);
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      setBusy(false);
      return setErr(error.message);
    }
    // sign out every other device that was using the old password
    await supabase.auth.signOut({ scope: "others" });
    setBusy(false);
    setPhase("done");
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  return (
    <main style={{ maxWidth: 420, margin: "40px auto", padding: 16 }}>
      <div className="dp-panel">
        <h1 className="dp-h2" style={{ marginTop: 0 }}>Choose a new password</h1>

        {phase === "checking" && <p className="dp-mut">Checking your link...</p>}

        {phase === "invalid" && (
          <>
            <p>
              This reset link is invalid or has expired. Links work once and for a short time, and must be opened in
              the same browser where you asked for them.
            </p>
            <Link href="/forgot-password" className="dp-btn">Get a new link</Link>
          </>
        )}

        {phase === "ready" && (
          <form onSubmit={submit} className="dp-form">
            <label>
              New password
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                minLength={8}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                minLength={8}
                required
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} style={{ width: 16, height: 16 }} />
              Show passwords
            </label>
            {err && <p className="dp-err" role="alert">{err}</p>}
            <button type="submit" className="dp-btn" disabled={busy}>
              {busy ? "Saving..." : "Save new password"}
            </button>
          </form>
        )}

        {phase === "done" && <p>&#9989; Password changed. Taking you to your dashboard...</p>}
      </div>
    </main>
  );
}
