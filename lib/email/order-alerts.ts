import { serviceClient } from "@/lib/supabase/service";
import { notifyOrderPlaced } from "@/lib/email/notify";
import { sendPush } from "@/lib/push";

type Admin = ReturnType<typeof serviceClient>;

async function person(admin: Admin, id: string) {
  const [{ data: au }, { data: p }] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("profiles").select("full_name").eq("id", id).maybeSingle(),
  ]);
  return { email: au?.user?.email ?? "", name: p?.full_name || "a Despr8 user" };
}

// Called once, right after an order moves to paid. Never throws.
export async function announceOrderPaid(orderId: string, amountKobo: number) {
  try {
    const admin = serviceClient();
    const { data: order } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
    if (!order) return;

    const buyerId = order.buyer_id as string | undefined;
    const sellerId = order.seller_id as string | undefined;
    if (!buyerId || !sellerId) {
      console.error("[email] order has no buyer_id/seller_id column:", Object.keys(order));
      return;
    }

    let title = "your item";
    if (order.listing_id) {
      const { data: l } = await admin.from("listings").select("title").eq("id", order.listing_id).maybeSingle();
      if (l?.title) title = l.title;
    }

    const [buyer, seller] = await Promise.all([person(admin, buyerId), person(admin, sellerId)]);
    await Promise.all([
      notifyOrderPlaced({ title, amount: amountKobo / 100, buyer, seller }),
      sendPush(buyerId, { title: "Payment received", body: `Despr8 is holding your payment for ${title} until the handover.`, url: "/orders" }),
      sendPush(sellerId, { title: "You made a sale", body: `${title} was paid for. Arrange the meet-up.`, url: "/orders" }),
    ]);
  } catch (err) {
    console.error("[email] announceOrderPaid failed:", err);
  }
}