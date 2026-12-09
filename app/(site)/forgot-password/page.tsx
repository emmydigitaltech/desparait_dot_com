"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPassword() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const addr = email.trim().toLowerCase();
    if (!addr) return setErr("Enter your email address.");
    setBusy(true);
    setErr(null);
    const { error } = await supabase.auth.resetPasswordForEmail(addr, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (error.status === 429 || m.includes("rate") || m.includes("seconds"))
        return setErr("Too many requests. Wait a few minutes and try again.");
      return setErr("We could not send the email right now. Try again shortly.");
    }
    // same message whether or not the account exists, so nobody can probe for accounts
    setSent(true);
    setWait(60);
  }

  return (
    <main style={{ maxWidth: 420, margin: "40px auto", padding: 16 }}>
      <div className="dp-panel">
        <h1 className="dp-h2" style={{ marginTop: 0 }}>Reset your password</h1>

        {sent ? (
          <>
            <p>
              If an account exists for <b>{email.trim()}</b>, we have sent a link to reset your password. Check your
              inbox and your spam folder. The link works for a short time and only once.
            </p>
            <p className="dp-meta">
              The link must be opened in the same browser you used here.
            </p>
            <button
              type="button"
              className="dp-btn-o"
              disabled={wait > 0 || busy}
              onClick={() => setSent(false)}
            >
              {wait > 0 ? `Send again in ${wait}s` : "Send again"}
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="dp-form">
            <p className="dp-mut" style={{ marginTop: 0 }}>
              Enter the email you signed up with and we will send you a reset link.
            </p>
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            {err && <p className="dp-err" role="alert">{err}</p>}
            <button type="submit" className="dp-btn" disabled={busy}>
              {busy ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}

        <p style={{ marginTop: 16, fontSize: 14 }}>
          <Link href="/login" className="dp-link">&larr; Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
