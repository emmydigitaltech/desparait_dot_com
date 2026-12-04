import { sendEmail } from "@/lib/email/send";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function notifyVerificationDecision(
  to: string,
  name: string | null,
  approved: boolean,
  note: string | null
) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const who = esc(name?.trim() || "there");
  const subject = approved
    ? "You are verified on Despariat"
    : "Your Despariat verification was not approved";
  const body = approved
    ? "Your verification has been approved. Your blue tick is now live on your profile and listings."
    : `We could not approve your verification.<br><br><b>Reason:</b> ${esc(note ?? "Not specified")}<br><br>You can fix this and submit again.`;
  const link = approved ? `${site}/dashboard` : `${site}/verify`;
  const cta = approved ? "Go to dashboard" : "Submit again";

  const html = `<div style="background:#0a0a0a;padding:24px;font-family:Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#141414;border-radius:12px;padding:24px;color:#e5e5e5">
    <h2 style="margin:0 0 12px;color:#fff">Despariat</h2>
    <p>Hi ${who},</p>
    <p>${body}</p>
    <p><a href="${link}" style="display:inline-block;background:#e6007e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">${cta}</a></p>
  </div></div>`;

  await sendEmail({ to, subject, html });
}
