import crypto from "crypto";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { refundTransaction } from "@/lib/paystack";
import { announceOrderPaid } from "@/lib/email/order-alerts";

export async function POST(req: Request) {
  const raw = await req.text(); // raw body is required for the signature check
  const sig = req.headers.get("x-paystack-signature") ?? "";
  const hash = crypto.createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(raw).digest("hex");
  if (hash !== sig) return new Response("bad signature", { status: 401 });

  const event = JSON.parse(raw);
  const admin = createAdminClient();

  if (event.event === "charge.success") {
    const { reference, amount, currency } = event.data;

    // 1) escrow order payment
    const { data: op } = await admin
      .from("order_payments")
      .select("order_id, amount_kobo, status")
      .eq("reference", reference).maybeSingle();
    if (op) {
      if (op.status === "initiated" && op.amount_kobo === amount && currency === "NGN") {
        await admin.from("order_payments")
          .update({ status: "held", paid_at: new Date().toISOString() })
          .eq("order_id", op.order_id);
        const { data: moved } = await admin
          .from("orders")
          .update({ status: "paid_claimed", updated_at: new Date().toISOString() })
          .eq("id", op.order_id).eq("status", "inspected")
          .select("id, conversation_id, buyer_id");
        if (moved?.length) {
          await admin.from("messages").insert({
            conversation_id: moved[0].conversation_id,
            sender_id: moved[0].buyer_id,
            body: "Payment received. Despr8 is holding the money until the handover is confirmed.",
            kind: "system",
          });
          // runs once: only the request that actually moved the order gets here
          const orderId = op.order_id;
          after(() => announceOrderPaid(orderId, amount));
        } else {
          // order was cancelled or changed while the buyer was paying: give the money back
          if (await refundTransaction(reference)) {
            await admin.from("order_payments")
              .update({ status: "refunded", failure_reason: "order no longer payable" })
              .eq("order_id", op.order_id);
          } else {
            console.error("[escrow] auto-refund failed", reference);
          }
        }
      }
      return new Response("ok");
    }

    // 2) boost purchases (unchanged)
    const { data: p } = await admin.from("purchases")
      .select("amount_kobo,status").eq("reference", reference).single();
    if (p && p.status === "pending" && p.amount_kobo === amount && currency === "NGN") {
      await admin.rpc("fulfil_purchase", { p_reference: reference });
    }
  }

  if (event.event === "transfer.success") {
    await admin.from("order_payments")
      .update({ status: "released", released_at: new Date().toISOString() })
      .eq("transfer_reference", event.data.reference);
  }
  if (event.event === "transfer.failed" || event.event === "transfer.reversed") {
    await admin.from("order_payments")
      .update({ status: "release_failed", failure_reason: event.data?.reason ?? event.event })
      .eq("transfer_reference", event.data.reference);
  }

  return new Response("ok");
}
