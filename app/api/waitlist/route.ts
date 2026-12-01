import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BUSINESS_TYPES = ["Selling my own items", "Reselling products", "Providing a service", "Registered business"];

function normPhone(raw: string) {
  let n = raw.replace(/\D/g, "");
  if (n.startsWith("0")) n = "234" + n.slice(1);
  return n;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || b.website) return NextResponse.json({ ok: true }); // honeypot: bots fill this

  const full_name = String(b.full_name ?? "").trim().slice(0, 100);
  const school = String(b.school ?? "").trim().slice(0, 100);
  const whatsapp = normPhone(String(b.whatsapp ?? ""));
  const matric_number = String(b.matric_number ?? "").replace(/\s+/g, "").toUpperCase().slice(0, 30);
  const email = String(b.email ?? "").trim().slice(0, 150) || null;
  const category = String(b.category ?? "").trim().slice(0, 60) || null;
  const business_type = BUSINESS_TYPES.includes(b.business_type) ? b.business_type : null;
  const sells = String(b.sells ?? "").trim().slice(0, 300) || null;

  if (full_name.length < 2) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
  if (school.length < 2) return NextResponse.json({ error: "Enter your school" }, { status: 400 });
  if (matric_number.length < 4) return NextResponse.json({ error: "Enter your matric number" }, { status: 400 });
  if (!/^\d{10,15}$/.test(whatsapp)) return NextResponse.json({ error: "Enter a valid WhatsApp number" }, { status: 400 });
  if (!business_type) return NextResponse.json({ error: "Choose what kind of seller you are" }, { status: 400 });

  const admin = await createAdminClient();

  let ref_code: string | null = null;
  const ref = String(b.ref ?? "").trim().toUpperCase();
  if (ref) {
    const { data: m } = await admin.from("marketers").select("code").eq("code", ref).maybeSingle();
    ref_code = m?.code ?? null;
  }

  const { error } = await admin.from("seller_waitlist").insert({
    full_name, whatsapp, matric_number, email, school, category, business_type, sells, ref_code,
  });

  if (error) {
    if (error.code === "23505") {
      // same matric number from a different phone: don't pretend it worked
      if (error.message.includes("matric")) {
        return NextResponse.json({ error: "This matric number is already on the list." }, { status: 409 });
      }
      return NextResponse.json({ ok: true }); // same WhatsApp number, already signed up
    }
    return NextResponse.json({ error: "Could not save. Try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}