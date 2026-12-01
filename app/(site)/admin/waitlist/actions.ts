"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";

export async function setStatus(formData: FormData) {
  const role = await getAdminRole();
  if (!can(role, ["support"])) return;
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["new", "contacted", "onboarded", "declined"].includes(status)) return;
  const admin = await createAdminClient();
  await admin.from("seller_waitlist").update({ status }).eq("id", id);
  revalidatePath("/admin/waitlist");
}