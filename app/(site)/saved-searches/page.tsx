import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { catBySlug } from "@/lib/categories";
import DeleteSavedSearch from "@/components/DeleteSavedSearch";

async function List() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/saved-searches");

  const { data } = await serviceClient()
    .from("saved_searches")
    .select("id, q, category, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const items = data ?? [];

  return (
    <>
      {items.length === 0 && (
        <p style={{ opacity: 0.7 }}>
          No saved searches yet. Search for something on <Link href="/browse" className="dp-link">Browse</Link> and tap
          Get alerts for this search.
        </p>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((s) => {
          const params = new URLSearchParams();
          if (s.q) params.set("q", s.q);
          if (s.category) params.set("cat", s.category);
          const label = [s.q ? `"${s.q}"` : null, s.category ? catBySlug(s.category)?.label ?? s.category : null]
            .filter(Boolean)
            .join(" in ");
          return (
            <div key={s.id} className="dp-panel" style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <Link href={`/browse?${params.toString()}`} className="dp-link"><strong>{label}</strong></Link>
              <DeleteSavedSearch id={s.id} />
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function SavedSearchesPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <h1 className="dp-h2" style={{ marginTop: 8 }}>Saved searches</h1>
      <p className="dp-meta" style={{ marginBottom: 12 }}>We alert you when a new listing on your campus matches.</p>
      <Suspense fallback={<p>Loading...</p>}>
        <List />
      </Suspense>
    </main>
  );
}