"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { can, type AdminRole } from "@/lib/admin-roles";
import { notifyVerificationDecision } from "@/lib/email/verification";

export async function decideRequest(
  requestId: string,
  approve: boolean,
  note: string | null
): Promise<{ error?: string }> {
  if (!requestId) return { error: "Missing request id" };
  if (!approve && !note) return { error: "A rejection reason is required" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data: role } = await supabase.rpc("current_admin_role");
  if (!can(role as AdminRole | null, ["moderator"])) {
    return { error: "Forbidden: not allowed" };
  }

  // Check status server-side so a stale page can't re-decide a request
  const admin = await createAdminClient();
  const { data: reqRow, error: e0 } = await admin
    .from("verification_requests")
    .select("id,status,user_id,full_name,headshot_path")
    .eq("id", requestId)
    .single();
  if (e0 || !reqRow) return { error: e0?.message ?? "Request not found" };
  if (reqRow.status !== "pending") return { error: "Request already handled" };
  if (reqRow.headshot_path) {
    await admin.storage.from("verification-docs").remove([reqRow.headshot_path]);
  }

  // Runs as the signed-in admin; the SQL function enforces the role again
  const { error } = await supabase.rpc("review_verification", {
    req_id: requestId,
    approve,
    reviewer_note: approve ? null : note,
  });
  if (error) return { error: error.message };

  const { data: au } = await admin.auth.admin.getUserById(reqRow.user_id);
  const email = au?.user?.email;
  if (email) {
    after(() => notifyVerificationDecision(email, reqRow.full_name, approve, note));
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return {};
}
