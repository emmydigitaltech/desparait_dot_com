"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";
import { refundTransaction } from "@/lib/paystack";
import { releaseOrder } from "@/lib/escrow";

export async function resolveDispute(
  orderId: string,
  decision: "release" | "refund"
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };
  if (!can(await getAdminRole(), ["support"])) return { error: "Not allowed" };

  const admin = createAdminClient();
  const { data: pay } = await admin
    .from("order_payments").select("reference, status").eq("order_id", orderId).maybeSingle();

  if (decision === "release") {
    const { error } = await supabase.rpc("admin_resolve_order", {
      p_order_id: orderId, p_resolution: "completed",
    });
    if (error) return { error: error.message };
    if (pay) await releaseOrder(orderId);
    revalidatePath("/admin/disputes");
    return {};
  }

  // refund the buyer
  if (pay) {
    if (pay.status !== "held") return { error: `The payment is "${pay.status}", not held.` };
    const { data: claimed } = await admin
      .from("order_payments").update({ status: "refunding" })
      .eq("order_id", orderId).eq("status", "held").select("order_id").maybeSingle();
    if (!claimed) return { error: "This refund is already being processed." };

    const ok = await refundTransaction(pay.reference);
    if (!ok) {
      await admin.from("order_payments")
        .update({ status: "held", failure_reason: "refund failed" }).eq("order_id", orderId);
      return { error: "Paystack could not process the refund. Nothing was changed." };
    }
    await admin.from("order_payments")
      .update({ status: "refunded", refunded_at: new Date().toISOString(), failure_reason: null })
      .eq("order_id", orderId);
  }

  const { error } = await supabase.rpc("admin_resolve_order", {
    p_order_id: orderId, p_resolution: "cancelled",
  });
  if (error) return { error: `Refund was sent, but the order status did not update: ${error.message}` };

  revalidatePath("/admin/disputes");
  return {};
}
