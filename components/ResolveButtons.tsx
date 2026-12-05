"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { resolveDispute } from "@/app/(site)/admin/disputes/actions";

export default function ResolveButtons({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function go(decision: "release" | "refund", confirmText: string) {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setErr(null);
    const res = await resolveDispute(orderId, decision);
    setBusy(false);
    if (res.error) return setErr(res.error);
    router.refresh();
  }

  return (
    <div className="dp-dispute-actions">
      <button type="button" className="dp-btn" disabled={busy}
        onClick={() => go("release", "Release the held money to the SELLER? This completes the order.")}>
        Release to seller
      </button>
      <button type="button" className="dp-btn-o" disabled={busy}
        onClick={() => go("refund", "Refund the BUYER? The money goes back to their original payment method and the order is cancelled. Paystack keeps its processing fee.")}>
        Refund buyer
      </button>
      {err && <p className="dp-err" role="alert">{err}</p>}
    </div>
  );
}
