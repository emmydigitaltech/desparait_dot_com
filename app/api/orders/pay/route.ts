import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { initCheckout } from "@/lib/paystack";
import { splitAmount } from "@/lib/escrow";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const orderId = String(body?.orderId ?? "");
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders")
    .select("id, buyer_id, price, status, conversation_id")
    .eq("id", orderId).maybeSingle();
  if (!order || order.buyer_id !== user.id)
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "inspected")
    return NextResponse.json({ error: "Confirm you have seen the item first." }, { status: 409 });

  const { data: existing } = await admin
    .from("order_payments").select("status").eq("order_id", order.id).maybeSingle();
  if (existing && existing.status !== "initiated")
    return NextResponse.json({ error: "This order is already paid." }, { status: 409 });

  const s = splitAmount(Number(order.price));
  const reference = `ord_${crypto.randomUUID().replace(/-/g, "")}`;

  const { error } = await admin.from("order_payments").upsert({
    order_id: order.id,
    reference,
    amount_kobo: s.amountKobo,
    platform_fee_kobo: s.platformFeeKobo,
    seller_share_kobo: s.sellerShareKobo,
    status: "initiated",
  }, { onConflict: "order_id" });
  if (error) return NextResponse.json({ error: "Could not start payment" }, { status: 500 });

  const origin = new URL(req.url).origin;
  const url = await initCheckout({
    email: user.email,
    amountKobo: s.amountKobo,
    reference,
    callbackUrl: `${origin}/messages/${order.conversation_id}`,
  });
  if (!url) return NextResponse.json({ error: "Payment init failed" }, { status: 502 });
  return NextResponse.json({ url });
}
