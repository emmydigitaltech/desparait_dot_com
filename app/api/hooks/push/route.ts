import { NextResponse, after } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { sendPush } from "@/lib/push";
import { sendEmail } from "@/lib/email/send";
import { newMessageEmail } from "@/lib/email/templates";

const preview = (s: string | null | undefined, max = 120) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 3) + "..." : t;
};

async function onMessage(m: any) {
  if (!m?.conversation_id || !m?.sender_id || m.kind === "system") return;
  const admin = serviceClient();
  const { data: c } = await admin
    .from("conversations")
    .select("buyer_id, seller_id, listing_id")
    .eq("id", m.conversation_id)
    .maybeSingle();
  if (!c) return;
  const { data: p } = await admin.from("profiles").select("full_name").eq("id", m.sender_id).maybeSingle();
  const senderName = p?.full_name || "Someone";

  // everyone in the chat except the sender (also works when an admin posts in a dispute)
  const to = [c.buyer_id, c.seller_id].filter((id: string) => id && id !== m.sender_id);

  // Email only for the first unread message in a burst, so a flurry of messages sends one email.
  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
  const { count: earlierUnread } = await admin
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", m.conversation_id)
    .eq("sender_id", m.sender_id)
    .is("read_at", null)
    .gt("created_at", since)
    .lt("created_at", m.created_at);
  const shouldEmail = (earlierUnread ?? 0) === 0;
  console.log("[message email] earlierUnread =", earlierUnread, "shouldEmail =", shouldEmail);

  let listingTitle = "your listing";
  if (shouldEmail && c.listing_id) {
    const { data: l } = await admin.from("listings").select("title").eq("id", c.listing_id).maybeSingle();
    if (l?.title) listingTitle = l.title;
  }

  await Promise.all(
    to.map(async (uid: string) => {
      await sendPush(uid, {
        title: senderName,
        body: preview(m.body) || "Sent you a message",
        url: `/messages/${m.conversation_id}`,
        tag: `conv-${m.conversation_id}`,
      });

      if (!shouldEmail) return;
      try {
        const { data: au } = await admin.auth.admin.getUserById(uid);
        const email = au?.user?.email;
        if (!email) return;
        const mail = newMessageEmail({
          senderName,
          listingTitle,
          preview: preview(m.body, 300) || "Sent you a message",
          conversationId: m.conversation_id,
        });
        const r = await sendEmail({ to: [email], subject: mail.subject, html: mail.html }); console.log("[message email] result for", email, JSON.stringify(r ?? null));
      } catch (e) {
        console.error("[message email] failed:", e);
      }
    })
  );
}

async function onNotification(n: any) {
  if (!n?.user_id) return;
  await sendPush(n.user_id, {
    title: n.title || "Despr8",
    body: preview(n.body),
    url: typeof n.link === "string" && n.link.startsWith("/") ? n.link : "/notifications",
    tag: `n-${n.id}`,
  });
}

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (body?.type !== "INSERT" || !body?.record) return NextResponse.json({ ok: true });

  const table = body.table as string;
  const rec = body.record;
  after(async () => {
    try {
      if (table === "messages") await onMessage(rec);
      else if (table === "notifications") await onNotification(rec);
    } catch (e) {
      console.error("[push hook] failed:", e);
    }
  });
  return NextResponse.json({ ok: true });
}