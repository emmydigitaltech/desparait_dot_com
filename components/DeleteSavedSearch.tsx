"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteSavedSearch } from "@/lib/saved-search-actions";

export default function DeleteSavedSearch({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await deleteSavedSearch(id);
        router.refresh();
      }}
      style={{
        padding: "6px 12px", borderRadius: 8, cursor: "pointer", fontSize: 13,
        background: "transparent", color: "var(--dp-fg)", border: "1px solid var(--dp-line)",
      }}
    >
      {busy ? "..." : "Delete"}
    </button>
  );
}