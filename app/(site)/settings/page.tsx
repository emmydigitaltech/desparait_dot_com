"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Splash from "@/components/Splash";
import EnablePush from "@/components/EnablePush";

type Theme = "system" | "light" | "dark";

const input: React.CSSProperties = {
  padding: 10,
  borderRadius: 8,
  border: "1px solid var(--dp-line)",
  background: "var(--dp-soft)",
  color: "var(--dp-fg)",
  width: "100%",
};
const row: React.CSSProperties = {
  display: "block",
  padding: "12px 0",
  borderBottom: "1px solid var(--dp-line)",
  textDecoration: "none",
  color: "inherit",
};

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [theme, setTheme] = useState<Theme>("system");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return router.replace("/login?next=/settings");
      setEmail(user.email ?? "");
      try {
        const t = localStorage.getItem("dp-theme");
        if (t === "light" || t === "dark") setTheme(t);
      } catch {}
      setReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function pickTheme(t: Theme) {
    setTheme(t);
    try {
      if (t === "system") {
        localStorage.removeItem("dp-theme");
        document.documentElement.removeAttribute("data-theme");
      } else {
        localStorage.setItem("dp-theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }
    } catch {}
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (pw.length < 8) return setMsg({ ok: false, text: "Use at least 8 characters." });
    if (pw !== pw2) return setMsg({ ok: false, text: "The two passwords do not match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    setPw("");
    setPw2("");
    setMsg({ ok: true, text: "Password updated." });
  }

  if (!ready) return <Splash />;

  const themeBtn = (t: Theme, label: string) => (
    <button
      type="button"
      onClick={() => pickTheme(t)}
      style={{
        flex: 1,
        padding: 10,
        borderRadius: 8,
        fontWeight: 700,
        cursor: "pointer",
        border: "1px solid var(--dp-line)",
        background: theme === t ? "#ffd814" : "transparent",
        color: theme === t ? "#111" : "var(--dp-fg)",
      }}
    >
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-md p-4">
      <div className="dp-vcard">
        <h1>Settings</h1>
        <p className="dp-vsub">Signed in as {email}</p>

        <h2 style={{ fontWeight: 700, margin: "18px 0 4px" }}>Account</h2>
        <Link href="/dashboard/profile" style={row}>Edit profile</Link>
        <Link href="/settings/bank" style={row}>Payout account</Link>
        <Link href="/verify" style={row}>Get verified</Link>

        <h2 style={{ fontWeight: 700, margin: "22px 0 8px" }}>Appearance</h2>
        <div style={{ display: "flex", gap: 8 }}>
          {themeBtn("system", "Auto")}
          {themeBtn("light", "Light")}
          {themeBtn("dark", "Dark")}
        </div>

        <h2 style={{ fontWeight: 700, margin: "22px 0 8px" }}>Notifications</h2>
        <EnablePush />

        <h2 style={{ fontWeight: 700, margin: "22px 0 8px" }}>Change password</h2>
        <form onSubmit={changePassword} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            style={input}
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Repeat new password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            style={input}
          />
          {msg && <p className={msg.ok ? "dp-vmsg ok" : "dp-vmsg bad"}>{msg.text}</p>}
          <button disabled={busy || !pw} className="dp-vsubmit">
            {busy ? "Saving..." : "Update password"}
          </button>
        </form>
      </div>
    </main>
  );
}
