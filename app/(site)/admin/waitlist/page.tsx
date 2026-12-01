import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";
import Splash from "@/components/Splash";
import { setStatus } from "./actions";

type Row = {
  id: string; full_name: string; whatsapp: string; matric_number: string | null;
  school: string; category: string | null; business_type: string | null;
  sells: string | null; ref_code: string | null;
  status: string; created_at: string;
};

async function Loader() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/waitlist");
  const role = await getAdminRole();
  if (!can(role, ["support"])) redirect("/");

  const admin = await createAdminClient();
  const [{ data }, { data: marketers }] = await Promise.all([
    admin.from("seller_waitlist")
      .select("id, full_name, whatsapp, matric_number, school, category, business_type, sells, ref_code, status, created_at")
      .order("created_at", { ascending: false }).limit(1000),
    admin.from("marketers").select("code, name"),
  ]);
  const rows = (data ?? []) as Row[];

  const byRef: Record<string, number> = {};
  for (const r of rows) byRef[r.ref_code ?? "(no code)"] = (byRef[r.ref_code ?? "(no code)"] ?? 0) + 1;
  const names = Object.fromEntries((marketers ?? []).map((m) => [m.code, m.name]));

  return (
    <main className="dp-wl-admin">
      <h1>Early sellers · {rows.length}</h1>
      <p><a href="/admin/waitlist/export">Download CSV</a></p>

      <h2>By marketer</h2>
      <ul>
        {Object.entries(byRef).sort((a, b) => b[1] - a[1]).map(([code, n]) => (
          <li key={code}><b>{names[code] ?? code}</b>: {n}</li>
        ))}
      </ul>

      <h2>Signups</h2>
      {rows.map((r) => (
        <section key={r.id} className="dp-wl-row">
          <div>
            <strong>{r.full_name}</strong> · {r.school}
            <br />
            <small>
              {r.matric_number ?? "-"} · {r.business_type ?? "-"} · {r.category ?? "-"}
              {r.sells ? ` · ${r.sells}` : ""} · via {names[r.ref_code ?? ""] ?? r.ref_code ?? "direct"} · {new Date(r.created_at).toLocaleDateString()}
            </small>
            <br />
            <a href={`https://wa.me/${r.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {r.whatsapp}</a>
          </div>
          <form action={setStatus} className="dp-wl-status">
            <input type="hidden" name="id" value={r.id} />
            {["new", "contacted", "onboarded", "declined"].map((s) => (
              <button key={s} name="status" value={s} className={r.status === s ? "on" : ""}>{s}</button>
            ))}
          </form>
        </section>
      ))}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Splash />}>
      <Loader />
    </Suspense>
  );
}