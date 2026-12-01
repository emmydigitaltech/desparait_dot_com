import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  const role = await getAdminRole();
  if (!can(role, ["support"])) return new Response("Forbidden", { status: 403 });

  const admin = await createAdminClient();
  const { data } = await admin.from("seller_waitlist")
    .select("full_name, whatsapp, email, school, category, sells, ref_code, status, created_at")
    .order("created_at", { ascending: false });

  const head = ["name", "whatsapp", "email", "school", "category", "sells", "ref", "status", "joined"];
  const lines = (data ?? []).map((r) =>
    [r.full_name, r.whatsapp, r.email, r.school, r.category, r.sells, r.ref_code, r.status, r.created_at].map(esc).join(",")
  );
  return new Response([head.join(","), ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=early-sellers.csv",
    },
  });
}