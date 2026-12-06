import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderatorEmails } from "@/lib/email/recipients";
import { sendEmail } from "@/lib/email/send";
import { notifyWelcome } from "@/lib/email/notify";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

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
  const email = au?.user?.email ?? "";
  const to = await moderatorEmails();

  const html = `<div style="background:#0a0a0a;padding:24px;font-family:Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#141414;border-radius:12px;padding:24px;color:#e5e5e5">
    <h2 style="margin:0 0 12px;color:#fff">New account</h2>
    <p><b>${esc(rec.full_name ?? "No name yet")}</b><br>${esc(email || "-")}</p>
  </div></div>`;
  await sendEmail({ to, subject: "New Despr8 signup", html });

  if (email) await notifyWelcome({ email, name: rec.full_name ?? "" });

  return NextResponse.json({ ok: true });
}
