"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const KEY = "dp_fy_popup";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export default function FinalYearPopup({ canSell }: { canSell: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (/^\/(listings\/new|verify|admin)/.test(pathname)) return;
    try {
      const last = Number(localStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < WEEK) return;
      const t = setTimeout(() => {
        setOpen(true);
        localStorage.setItem(KEY, String(Date.now()));
      }, 2500);
      return () => clearTimeout(t);
    } catch {
      /* storage blocked: skip the popup */
    }
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dp-fy-title"
      onClick={() => setOpen(false)}
      style={{
        position: "fixed", inset: 0, zIndex: 9000, display: "grid", placeItems: "center",
        padding: 16, background: "rgba(0,0,0,.6)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 400, padding: 24, borderRadius: 16,
          background: "var(--dp-bg)", color: "var(--dp-fg)", border: "1px solid var(--dp-line)",
        }}
      >
        <h2 id="dp-fy-title" style={{ margin: "0 0 8px", fontSize: 20 }}>Graduating this year?</h2>
        <p style={{ margin: "0 0 16px", lineHeight: 1.5, opacity: 0.85 }}>
          Sell what you won&apos;t carry home. List your items as a Final year sale and juniors can find them in one
          place. Your payment is held safely until the handover.
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link
            href={canSell ? "/listings/new?final=1" : "/verify"}
            className="dp-sell-btn"
            style={{ textDecoration: "none", padding: "10px 18px" }}
            onClick={() => setOpen(false)}
          >
            {canSell ? "List a final year item" : "Get verified to sell"}
          </Link>
          <button type="button" className="dp-btn-o" onClick={() => setOpen(false)}>Not now</button>
        </div>
      </div>
    </div>
  );
}
