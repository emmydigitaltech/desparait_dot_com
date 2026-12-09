"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { can, type AdminRole } from "@/lib/admin-roles";

type Item = {
  id: string;
  user_id: string;
  full_name: string | null;
  matric_number: string | null;
  created_at: string;
  name: string;
};

export default function AdminPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [disputes, setDisputes] = useState(0);
  const [pendingListings, setPendingListings] = useState(0);
  const [pendingAppeals, setPendingAppeals] = useState(0);
  const [pendingReports, setPendingReports] = useState(0);
  const [err, setErr] = useState("");

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/");

    const { data: r } = await supabase.rpc("current_admin_role");
    if (!r) return router.replace("/");
    const myRole = r as AdminRole;
    setRole(myRole);

    const isMod = can(myRole, ["moderator"]);
    const isSupport = can(myRole, ["support"]);

    if (isSupport) {
      const { count } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "disputed");
      setDisputes(count ?? 0);
    }

    if (isMod) {
      const { count: pl } = await supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      setPendingListings(pl ?? 0);

      const { count: pa } = await supabase
        .from("appeals")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      setPendingAppeals(pa ?? 0);

      const { data: rc } = await supabase.rpc("open_report_count");
      setPendingReports((rc as number) ?? 0);

      const { data: reqs, error } = await supabase
        .from("verification_requests")
        .select("id,user_id,full_name,matric_number,created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });
      if (error) { setErr(error.message); setLoading(false); return; }

      const ids = Array.from(new Set((reqs ?? []).map((q) => q.user_id)));
      const nameOf = new Map<string, string>();
      if (ids.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id,full_name")
          .in("id", ids);
        for (const p of profs ?? []) nameOf.set(p.id, p.full_name ?? "");
      }

      setItems(
        (reqs ?? []).map((q) => ({
          ...q,
          name: q.full_name || nameOf.get(q.user_id) || q.user_id.slice(0, 8),
        }))
      );
    }
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  if (loading) return <main className="p-6">Loading...</main>;

  const isMod = can(role, ["moderator"]);
  const isSupport = can(role, ["support"]);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <nav className="mb-3 flex flex-wrap gap-4 text-sm">
        {isMod && (
          <Link href="/admin/listings" className="underline">
            Listings{pendingListings > 0 ? ` (${pendingListings})` : ""}
          </Link>
        )}
        {isMod && <Link href="/admin/users" className="underline">Manage users</Link>}
        {isMod && (
          <Link href="/admin/reports" className="underline">
            Reports{pendingReports > 0 ? ` (${pendingReports})` : ""}
          </Link>
        )}
        {isMod && <Link href="/admin/reviews" className="underline">Reviews</Link>}
        {isMod && (
          <Link href="/admin/appeals" className="underline">
            Appeals{pendingAppeals > 0 ? ` (${pendingAppeals})` : ""}
          </Link>
        )}
        {isSupport && (
          <Link href="/admin/disputes" className="underline">
            Disputes{disputes > 0 ? ` (${disputes})` : ""}
          </Link>
        )}
        {role === "super_admin" && <Link href="/admin/roles" className="underline">Admin roles</Link>}
        {role === "super_admin" && <Link href="/admin/blocklist" className="underline">Block list</Link>}
        {role === "super_admin" && <Link href="/admin/giveaway" className="underline">Giveaway</Link>}
        {role === "super_admin" && <Link href="/admin/departments" className="underline">Departments</Link>}
      </nav>

      {!isMod ? (
        <p className="text-gray-600">Use the links above to get to your queue.</p>
      ) : (
        <>
          <h1 className="mb-4 text-xl font-bold">Verification requests ({items.length})</h1>
          {err && <p className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          {items.length === 0 && <p className="text-gray-600">No pending requests.</p>}
          <div className="flex flex-col gap-2">
            {items.map((it) => (
              <Link
                key={it.id}
                href={`/admin/verifications/${it.id}`}
                className="flex items-center justify-between rounded border bg-white p-4 hover:bg-gray-50"
                style={{ color: "#111" }}
              >
                <span>
                  <span className="block font-medium">{it.name}</span>
                  <span className="block text-xs text-gray-600">
                    Matric: {it.matric_number ?? "not provided"}
                  </span>
                  <span className="block text-xs text-gray-500">
                    {new Date(it.created_at).toLocaleString()}
                  </span>
                </span>
                <span className="text-sm text-gray-500">Review &rarr;</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
