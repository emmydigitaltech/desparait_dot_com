"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { decideRequest } from "@/app/(site)/admin/actions";

export default function DecisionButtons({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  function run(approve: boolean) {
    setErr("");
    if (!approve && !note.trim()) return setErr("Add a reason for the seller.");
    start(async () => {
      try {
        const res = await decideRequest(requestId, approve, approve ? null : note.trim());
        if (res?.error) setErr(res.error);
        else {
          router.push("/admin");
          router.refresh();
        }
      } catch (e: any) {
        setErr(e?.message ?? "Something went wrong");
      }
    });
  }

  return (
    <div style={{ marginTop: 16 }}>
      {rejecting && (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason shown to the seller"
          rows={3}
          style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--dp-line)", background: "var(--dp-soft)", color: "var(--dp-fg)", marginBottom: 8 }}
        />
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(true)}
          style={{ flex: 1, padding: 10, borderRadius: 8, color: "#fff", background: "#15803d", opacity: pending ? 0.6 : 1 }}
        >
          Approve
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => (rejecting ? run(false) : setRejecting(true))}
          style={{ flex: 1, padding: 10, borderRadius: 8, color: "#fff", background: "#b91c1c", opacity: pending ? 0.6 : 1 }}
        >
          {rejecting ? "Confirm reject" : "Reject"}
        </button>
      </div>
      {err && <p style={{ color: "#e5484d", fontSize: 13, marginTop: 8 }}>{err}</p>}
    </div>
  );
}
