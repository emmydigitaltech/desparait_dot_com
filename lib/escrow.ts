import { createAdminClient } from "@/lib/supabase/admin";
import { createRecipient, getBanks, sendTransfer } from "@/lib/paystack";

import { PLATFORM_FEE_BPS } from "@/lib/escrow-config";

export function splitAmount(priceNaira: number) {
  const amountKobo = Math.round(priceNaira * 100);
  const platformFeeKobo = Math.round((amountKobo * PLATFORM_FEE_BPS) / 10000);
  return { amountKobo, platformFeeKobo, sellerShareKobo: amountKobo - platformFeeKobo };
}

export async function releaseOrder(orderId: string): Promise<{ ok: boolean; reason?: string }> {
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders").select("id, status, seller_id, title").eq("id", orderId).single();
  if (!order || order.status !== "completed") return { ok: false, reason: "order not completed" };

  // claim the release so two triggers can never pay twice
  const { data: claimed } = await admin
    .from("order_payments")
    .update({ status: "releasing", failure_reason: null })
    .eq("order_id", orderId)
    .in("status", ["held", "release_failed"])
    .select("seller_share_kobo")
    .maybeSingle();
  if (!claimed) return { ok: false, reason: "nothing to release" };

  // TEST ONLY: skip the bank transfer when using a test key. Remove before going live.
  if (process.env.ESCROW_SIMULATE === "1" && (process.env.PAYSTACK_SECRET_KEY ?? "").startsWith("sk_test_")) {
    await admin.from("order_payments").update({
      status: "released",
      released_at: new Date().toISOString(),
      transfer_code: "SIMULATED",
      transfer_reference: `sim_${orderId}`,
      failure_reason: null,
    }).eq("order_id", orderId);
    return { ok: true };
  }

  const fail = async (msg: string) => {
    await admin.from("order_payments")
      .update({ status: "release_failed", failure_reason: msg }).eq("order_id", orderId);
    console.error("[escrow] release failed", orderId, msg);
    return { ok: false, reason: msg };
  };

  const { data: bank } = await admin
    .from("seller_bank_details")
    .select("bank_name, account_number, account_name, bank_code, paystack_recipient_code")
    .eq("seller_id", order.seller_id).maybeSingle();
  if (!bank) return fail("seller has no bank details");

  let recipient = bank.paystack_recipient_code as string | null;
  if (!recipient) {
    let code = bank.bank_code as string | null;
    if (!code) code = (await getBanks()).find((b) => b.name === bank.bank_name)?.code ?? null;
    if (!code) return fail("bank code not found");
    recipient = await createRecipient({
      name: bank.account_name, accountNumber: bank.account_number, bankCode: code,
    });
    if (!recipient) return fail("could not create transfer recipient");
    await admin.from("seller_bank_details")
      .update({ bank_code: code, paystack_recipient_code: recipient })
      .eq("seller_id", order.seller_id);
  }

  const reference = `rel_${orderId.replace(/-/g, "")}_${Date.now().toString(36)}`;
  const t = await sendTransfer({
    amountKobo: claimed.seller_share_kobo,
    recipient,
    reference,
    reason: `Despariat: ${order.title}`.slice(0, 100),
  });
  if (!t.ok) return fail(t.message ?? "transfer failed");
  if (t.status === "otp") return fail("transfer needs OTP: turn off transfer confirmation");

  await admin.from("order_payments").update({
    transfer_code: t.code,
    transfer_reference: reference,
    ...(t.status === "success" ? { status: "released", released_at: new Date().toISOString() } : {}),
  }).eq("order_id", orderId);
  return { ok: true };
}
