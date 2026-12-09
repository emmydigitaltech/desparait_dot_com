"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";

async function requireSuper() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  if (!can(await getAdminRole(), ["super_admin"])) throw new Error("Super admin only");
}

const dup = (e: { code?: string }) =>
  e.code === "23505" ? "That code or name is already used in this school." : null;

export type DeptInput = {
  id?: string;
  school_id: string;
  code: string;
  name: string;
  faculty: string;
  program_years: number;
};

export async function saveDepartment(input: DeptInput): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }

  const name = input.name.trim();
  const faculty = input.faculty.trim();
  const code = input.code.trim().toUpperCase();
  const years = Math.round(Number(input.program_years));
  if (!name || name.length > 120) return { error: "Department name is required." };
  if (!faculty || faculty.length > 120) return { error: "Faculty is required." };
  if (code && !/^[A-Z]{2,5}$/.test(code)) return { error: "The code is 2 to 5 letters, like CS or AUE." };
  if (!(years >= 2 && years <= 7)) return { error: "Years must be between 2 and 7." };

  const admin = await createAdminClient();
  const fields = { code: code || null, name, faculty, program_years: years };
  const { error } = input.id
    ? await admin.from("departments").update(fields).eq("id", input.id)
    : await admin.from("departments").insert({ ...fields, school_id: input.school_id });
  if (error) return { error: dup(error) ?? error.message };

  revalidatePath("/admin/departments");
  return {};
}

export async function assignCode(deptId: string, code: string): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }
  const c = code.trim().toUpperCase();
  if (!/^[A-Z]{2,5}$/.test(c)) return { error: "Invalid code." };
  const admin = await createAdminClient();
  const { error } = await admin.from("departments").update({ code: c }).eq("id", deptId);
  if (error) return { error: dup(error) ?? error.message };
  revalidatePath("/admin/departments");
  return {};
}

export async function deleteDepartment(id: string): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }
  const admin = await createAdminClient();
  const { error } = await admin.from("departments").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/departments");
  return {};
}

export async function saveSchoolDefault(schoolId: string, years: number): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }
  const y = Math.round(Number(years));
  if (!(y >= 2 && y <= 7)) return { error: "Years must be between 2 and 7." };
  const admin = await createAdminClient();
  const { error } = await admin.from("schools").update({ program_years: y }).eq("id", schoolId);
  if (error) return { error: error.message };
  revalidatePath("/admin/departments");
  return {};
}
