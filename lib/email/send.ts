const API = "https://api.resend.com/emails";

export type Mail = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
};

// Never throws: a failed email must not break a listing or an order.
export async function sendEmail(mail: Mail): Promise<{ ok: boolean }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[email] RESEND_API_KEY missing, skipped:", mail.subject);
    return { ok: false };
  }

  const recipients = (Array.isArray(mail.to) ? mail.to : [mail.to]).filter(Boolean);
  if (recipients.length === 0) {
    console.warn("[email] no recipients, skipped:", mail.subject);
    return { ok: false };
  }

  try {
    const results = await Promise.all(
      recipients.map((to) =>
        fetch(API, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM ?? "Despariat <onboarding@resend.dev>",
            to: [to],
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
            reply_to: mail.replyTo,
          }),
        })
      )
    );

    let ok = true;
    for (const res of results) {
      if (!res.ok) {
        ok = false;
        console.error("[email] send failed:", res.status, await res.text());
      }
    }
    return { ok };
  } catch (err) {
    console.error("[email] send error:", err);
    return { ok: false };
  }
}
