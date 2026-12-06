"use client";

import { useState } from "react";
import Link from "next/link";
import { saveSearch } from "@/lib/saved-search-actions";

export default function SaveSearchButton({ q, cat }: { q?: string; cat?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  const [msg, setMsg] = useState("");
  const [signedOut, setSignedOut] = useState(false);

  async function click() {
    setState("busy");
    setMsg("");
    const r = await saveSearch(q, cat);
    if (r.ok) return setState("saved");
    setSignedOut(!!r.signedOut);
    setMsg(r.error ?? "Could not save.");
    setState("idle");
  }

  if (state === "saved") {
    return (
      <p style={{ margin: "8px 0", fontSize: 14 }}>
        Alerts on. We will notify you when a match is listed.{" "}
        <Link href="/saved-searches" className="dp-link">Manage</Link>
      </p>
    );
  }

  return (
    <div style={{ margin: "8px 0" }}>
      <button
        type="button"
        disabled={state === "busy"}
        onClick={click}
        style={{
          padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: "pointer",
          background: "#ffd814", color: "#111", border: "none",
        }}
      >
        {state === "busy" ? "Saving..." : "Get alerts for this search"}
      </button>
      {msg && (
        <p style={{ margin: "6px 0 0", fontSize: 13, opacity: 0.85 }}>
          {msg} {signedOut && <Link href="/login?next=/browse" className="dp-link">Sign in</Link>}
        </p>
      )}
    </div>
  );
}