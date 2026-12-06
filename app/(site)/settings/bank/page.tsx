"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getCompletion, MIN_TO_SELL, type MissingItem } from "@/lib/completion";
import BankDetailsForm from "@/components/BankDetailsForm";
import Splash from "@/components/Splash";

export default function BankSettingsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [lock, setLock] = useState<{ pct: number; missing: MissingItem[] } | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return router.replace("/login?next=/settings/bank");

      const { data: p } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, phone, campus, is_verified")
        .eq("id", user.id)
        .maybeSingle();
      const c = getCompletion(p);
      if (!c.canSell) setLock({ pct: c.pct, missing: c.missing });
      setReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <Splash />;

  if (lock) {
    return (
      <main className="dp-bank-page">
        <h1>Payout account</h1>
        <p className="dp-meta">
          Your profile is {lock.pct}% complete. It must be above {MIN_TO_SELL}% before you can add a
          payout account.
        </p>
        <ul style={{ margin: "12px 0", paddingLeft: 18, fontSize: 14 }}>
          {lock.missing.map((m) => (
            <li key={m.key}>
              {m.label} (+{m.points}%)
            </li>
          ))}
        </ul>
        <Link href="/dashboard" className="dp-sell-btn" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
          Go to my dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="dp-bank-page">
      <h1>Payout account</h1>
      <p className="dp-meta">Where buyers send your money after they inspect the item.</p>
      <BankDetailsForm />
    </main>
  );
}
