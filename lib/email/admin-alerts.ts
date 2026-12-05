"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderatorEmails } from "@/lib/email/recipients";
import { sendEmail } from "@/lib/email/send";
import { emailLayout } from "@/lib/email/template";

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
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://despr8.com.ng";

    const html = emailLayout({
      heading: "New verification request",
      preheader: `${row.full_name ?? "A seller"} is waiting to be verified`,
      intro: "A seller has submitted their ID and photo and is waiting for review.",
      rows: [
        ["Name", row.full_name ?? "Unknown"],
        ["Matric no.", row.matric_number ?? "-"],
      ],
      button: { label: "Review request", url: `${site}/admin/verifications/${row.id}` },
      note: "Compare the face photo with the student ID, then approve or reject.",
    });

    await sendEmail({ to, subject: "New seller verification request", html });
  } catch (e) {
    console.error("[email] verification alert error:", e);
  }
}
