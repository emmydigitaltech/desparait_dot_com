import { NextResponse, after } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { sendPush } from "@/lib/push";

const preview = (s: string | null | undefined) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > 120 ? t.slice(0, 117) + "..." : t;
};

async function onMessage(m: any) {
  if (!m?.conversation_id || !m?.sender_id || m.kind === "system") return;
  const admin = serviceClient();
  const { data: c } = await admin
    .from("conversations")
    .select("buyer_id, seller_id")
    .eq("id", m.conversation_id)
    .maybeSingle();
  if (!c) return;
  const { data: p } = await admin.from("profiles").select("full_name").eq("id", m.sender_id).maybeSingle();

  // everyone in the chat except the sender (also works when an admin posts in a dispute)
  const to = [c.buyer_id, c.seller_id].filter((id: string) => id && id !== m.sender_id);
  await Promise.all(
    to.map((uid: string) =>
      sendPush(uid, {
        title: p?.full_name || "New message",
        body: preview(m.body) || "Sent you a message",
        url: `/messages/${m.conversation_id}`,
        tag: `conv-${m.conversation_id}`,
      })
    )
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