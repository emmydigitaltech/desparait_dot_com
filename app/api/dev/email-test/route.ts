import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/send";
import { moderatorEmails } from "@/lib/email/recipients";

export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const to = new URL(req.url).searchParams.get("to");

  let moderators: string[] = [];
  let moderatorError: string | null = null;
  try {
    moderators = await moderatorEmails();
  } catch (e) {
    moderatorError = String(e);
  }

  const direct = to
    ? await sendEmail({
        to,
        subject: "Despariat email test",
        html: "<p>If you can read this, Resend works.</p>",
      })
    : null;

  return NextResponse.json({
    env: {
      hasKey: !!process.env.RESEND_API_KEY,
      from: process.env.EMAIL_FROM ?? null,
      hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
    moderators,
    moderatorError,
    direct,
  });
}
