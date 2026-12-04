"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderatorEmails } from "@/lib/email/recipients";
import { sendEmail } from "@/lib/email/send";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function announceVerificationRequest(): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const admin = await createAdminClient();
    const { data: row } = await admin
      .from("verification_requests")
      .select("id,full_name,matric_number,created_at")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (!row) return;

    const to = await moderatorEmails();
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    const html = `<div style="background:#0a0a0a;padding:24px;font-family:Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#141414;border-radius:12px;padding:24px;color:#e5e5e5">
    <h2 style="margin:0 0 12px;color:#fff">New verification request</h2>
    <p><b>${esc(row.full_name ?? "Unknown")}</b><br>Matric: ${esc(row.matric_number ?? "-")}</p>
    <p><a href="${site}/admin/verifications/${row.id}" style="display:inline-block;background:#e6007e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Review request</a></p>
  </div></div>`;
    await sendEmail({ to, subject: "New seller verification request", html });
  } catch (e) {
    console.error("[email] verification alert error:", e);
  }
}
