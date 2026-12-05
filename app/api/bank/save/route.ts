import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBanks, resolveAccount } from "@/lib/paystack";
import { getCompletion, MIN_TO_SELL } from "@/lib/completion";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  // payout accounts are locked until the profile is above MIN_TO_SELL
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, phone, campus, is_verified")
    .eq("id", user.id)
    .maybeSingle();
  const c = getCompletion(profile);
  if (!c.canSell) {
    return NextResponse.json(
      {
        error: `Your profile is ${c.pct}% complete. It must be above ${MIN_TO_SELL}% before you can add a payout account.`,
        pct: c.pct,
        missing: c.missing.map((m) => m.label),
      },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const number = String(body?.account_number ?? "");
  const code = String(body?.bank_code ?? "");
  if (!/^\d{10}$/.test(number) || !/^\d{3,8}$/.test(code)) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // never trust the client: re-resolve the name and look up the bank here
  const [banks, r] = await Promise.all([getBanks(), resolveAccount(number, code)]);
  const bank = banks.find((b) => b.code === code);
  if (!bank) return NextResponse.json({ error: "Unknown bank" }, { status: 400 });
  if (!r.ok) return NextResponse.json({ error: "Could not verify this account." }, { status: 422 });

  const { error } = await createAdminClient()
    .from("seller_bank_details")
    .upsert(
      {
        seller_id: user.id,
        bank_name: bank.name,
        bank_code: code,
        paystack_recipient_code: null, // a changed account needs a fresh recipient
        account_number: number,
        account_name: r.name,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "seller_id" }
    );
  if (error) return NextResponse.json({ error: "Could not save." }, { status: 500 });

  return NextResponse.json({ ok: true, bank_name: bank.name, account_name: r.name });
}
