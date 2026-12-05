import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderatorEmails } from "@/lib/email/recipients";
import { sendEmail } from "@/lib/email/send";
import { emailLayout } from "@/lib/email/template";

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const rec = body?.record;
  if (body?.type !== "INSERT" || !rec?.id) return NextResponse.json({ ok: true });

  const admin = await createAdminClient();
  const { data: au } = await admin.auth.admin.getUserById(rec.id);
  const email = au?.user?.email ?? "-";
  const to = await moderatorEmails();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://despr8.com.ng";

  const html = emailLayout({
    heading: "New account created",
    preheader: `${rec.full_name ?? email} just joined Despariat`,
    intro: "Someone just signed up on Despariat.",
    rows: [
      ["Name", rec.full_name ?? "No name yet"],
      ["Email", email],
    ],
    button: { label: "Open admin", url: `${site}/admin` },
  });

  await sendEmail({ to, subject: "New Despariat signup", html });
  return NextResponse.json({ ok: true });
}
