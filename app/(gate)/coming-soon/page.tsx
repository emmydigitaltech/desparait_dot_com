"use client";

import { useState } from "react";
import Link from "next/link";
import { Dela_Gothic_One, Work_Sans } from "next/font/google";
import Countdown from "../../../components/Countdown";
import { LAUNCH_AT } from "@/lib/launch";
import "@/components/ComingSoon.css";

const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin"], variable: "--font-dela", display: "swap" });
const work = Work_Sans({ subsets: ["latin"], variable: "--font-work", display: "swap" });

export default function ComingSoon() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const res = await fetch("/api/gate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setErr(j.error ?? "Something went wrong.");
    }
    window.location.assign("/");
  }

  return (
    <main className={`dpc ${dela.variable} ${work.variable}`}>
      <div className="dpc-body">
        <span className="dpc-tag">Under construction</span>
        <h1>Despariat is coming soon.</h1>
        <p className="dpc-sub">
          The student marketplace for Nigerian universities. Buy and sell on campus, safely.
        </p>

        <Countdown until={LAUNCH_AT} label="Opens in" />

        <Link href="/waitlist" className="dpc-go">
          Want to sell? Join the early sellers list
        </Link>
      </div>

      <footer className="dpc-foot">
        {!open ? (
          <button type="button" className="dpc-link" onClick={() => setOpen(true)}>
            Have access? Click here
          </button>
        ) : (
          <form onSubmit={submit} className="dpc-code">
            <input
              autoFocus
              type="password"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Access code"
              aria-label="Access code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button disabled={busy || !code}>{busy ? "Checkingâ€¦" : "Enter"}</button>
            {err && <p className="dpc-err" role="alert">{err}</p>}
          </form>
        )}
      </footer>
    </main>
  );
}
