import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";
import Splash from "@/components/Splash";
import DepartmentsEditor from "./DepartmentsEditor";

const CODE = /^U\d{2}[\/ -]?([A-Z]{2,5})[\/ -]?\d+/;
const codeOf = (m: string | null) => (m ? CODE.exec(m.trim().toUpperCase())?.[1] ?? null : null);

async function Loader() {
  await connection();
  if (!can(await getAdminRole(), ["super_admin"])) redirect("/admin");

  const admin = await createAdminClient();
  const [{ data: schools }, { data: depts }, { data: pp }, { data: vr }] = await Promise.all([
    admin.from("schools").select("id, name, program_years").eq("active", true).order("name"),
    admin
      .from("departments")
      .select("id, school_id, code, name, faculty, program_years")
      .order("faculty")
      .order("name"),
    admin.from("profile_private").select("user_id, matric_number").not("matric_number", "is", null).limit(5000),
    admin.from("verification_requests").select("user_id, matric_number").not("matric_number", "is", null).limit(5000),
  ]);

  const mapped = new Set((depts ?? []).map((d) => d.code).filter(Boolean) as string[]);
  const byCode = new Map<string, Set<string>>();
  const unreadable = new Set<string>();
  for (const r of [...(pp ?? []), ...(vr ?? [])]) {
    if (!r.matric_number?.trim()) continue;
    const c = codeOf(r.matric_number);
    if (!c) { unreadable.add(r.user_id); continue; }
    if (!byCode.has(c)) byCode.set(c, new Set());
    byCode.get(c)!.add(r.user_id);
  }
  const unmapped = [...byCode.entries()]
    .filter(([c]) => !mapped.has(c))
    .map(([code, users]) => ({ code, students: users.size }))
    .sort((a, b) => b.students - a.students);

  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: 16 }}>
      <p style={{ marginBottom: 8 }}><Link href="/admin" className="dp-link">&larr; Admin</Link></p>
      <h1 className="dp-h2" style={{ marginTop: 0 }}>Departments and degree lengths</h1>
      <p className="dp-mut" style={{ marginBottom: 16 }}>
        The department code in a matric number (the letters after the year, like CS in U23CS1070) decides which
        faculty a student belongs to and how many years their degree runs. That drives who counts as a final-year
        student. Changes apply straight away.
      </p>
      <DepartmentsEditor
        schools={(schools ?? []) as { id: string; name: string; program_years: number }[]}
        departments={(depts ?? []) as { id: string; school_id: string; code: string | null; name: string; faculty: string; program_years: number }[]}
        unmapped={unmapped}
        unreadable={unreadable.size}
      />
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
