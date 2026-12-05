import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { releaseOrder } from "@/lib/escrow";
import { AUTO_RELEASE_DAYS } from "@/lib/escrow-config";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - AUTO_RELEASE_DAYS * 86400000).toISOString();

  // buyer never confirmed and nobody disputed: complete the order
  const { data: due } = await admin
    .from("order_payments").select("order_id").eq("status", "held").lt("paid_at", cutoff);
  let completed = 0;
  for (const d of due ?? []) {
    const { data: ok } = await admin.rpc("auto_complete_order", { p_order_id: d.order_id });
    if (ok) completed++;
  }

  // retry releases that failed, or whose completion hook never arrived
  const { data: pending } = await admin
    .from("order_payments").select("order_id").in("status", ["held", "release_failed"]);
  let released = 0;
  for (const p of pending ?? []) {
    const r = await releaseOrder(p.order_id);
    if (r.ok) released++;
  }

  return NextResponse.json({ completed, released });
}
