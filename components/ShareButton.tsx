"use client";

import { useState } from "react";

export default function ShareButton({
  listingId,
  title,
  price,
}: {
  listingId: string;
  title: string;
  price: number;
}) {
  const [copied, setCopied] = useState(false);

  const link = () => `${window.location.origin}/listings/${listingId}`;

  function shareWhatsApp() {
    const text = `${title} - \u20A6${price.toLocaleString("en-NG")} on Despr8\n${link()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const base: React.CSSProperties = {
    padding: "8px 14px",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
  };

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button
        type="button"
        onClick={shareWhatsApp}
        style={{ ...base, background: "#25D366", color: "#062b13", border: "none" }}
      >
        Share on WhatsApp
      </button>
      <button
        type="button"
        onClick={copyLink}
        style={{ ...base, background: "transparent", color: "var(--dp-fg)", border: "1px solid var(--dp-line)" }}
      >
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}