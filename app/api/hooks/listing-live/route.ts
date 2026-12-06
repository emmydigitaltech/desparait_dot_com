import { NextResponse, after } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { sendPush } from "@/lib/push";
import { sendEmail } from "@/lib/email/send";
import { savedSearchEmail } from "@/lib/email/templates";

const words = (s: string) =>
  s.toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9-]/g, "")).filter(Boolean);

async function run(listingId: string) {
  const admin = serviceClient();

  // claim it once: a listing never alerts twice, even if it is re-approved
  const { data: l } = await admin
    .from("listings")
    .update({ alerts_sent_at: new Date().toISOString() })
    .eq("id", listingId)
    .eq("status", "active")
    .is("alerts_sent_at", null)
    .select("id, seller_id, title, price, category, tags, school_id")
    .maybeSingle();
  if (!l) return;

  const titleL = String(l.title).toLowerCase();
  const tags = ((l.tags ?? []) as string[]).map((t) => String(t).toLowerCase());

  let q = admin.from("saved_searches").select("id, user_id, q, category").neq("user_id", l.seller_id).limit(500);
  if (l.school_id) q = q.eq("school_id", l.school_id);
  const { data: rows } = await q;

  // one alert per person, even if two of their searches match
  const hits = new Map<string, string>();
  for (const r of rows ?? []) {
    if (hits.has(r.user_id)) continue;
    if (r.category && r.category !== l.category) continue;
    const ws = words(r.q);
    if (!ws.every((w) => titleL.includes(w) || tags.includes(w))) continue;
    hits.set(r.user_id, r.q || String(l.category ?? "your search"));
  }

  const price = Number(l.price).toLocaleString("en-NG");
  for (const [uid, label] of [...hits.entries()].slice(0, 100)) {
    try {
      // a bell notification; the push trigger on notifications sends the phone alert
      const { error } = await admin.from("notifications").insert({
        user_id: uid,
        kind: "saved_search",
        title: `New: ${l.title}`,
        body: `\u20A6${price}. Matches your saved search "${label}".`,
        link: `/listings/${l.id}`,
      });
      if (error) {
        console.error("[saved search] notification insert failed:", error.message);
        await sendPush(uid, { title: `New: ${l.title}`, body: `\u20A6${price}`, url: `/listings/${l.id}` });
      }

      const { data: au } = await admin.auth.admin.getUserById(uid);
      const email = au?.user?.email;
      if (email) {
        const mail = savedSearchEmail({ title: l.title, price: Number(l.price), search: label, listingId: l.id });
        await sendEmail({ to: [email], subject: mail.subject, html: mail.html });
      }
    } catch (e) {
      console.error("[saved search] alert failed:", e);
    }
  }
}

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const id = body?.record?.id;
  if (!id) return NextResponse.json({ ok: true });
  after(() => run(String(id)));
  return NextResponse.json({ ok: true });
}