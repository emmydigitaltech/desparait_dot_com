import * as webpush from "web-push";
import { serviceClient } from "@/lib/supabase/service";

let ready = false;
function init() {
  if (ready) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://despr8.com.ng", pub, priv);
  ready = true;
  return true;
}

// Never throws: a failed push must not break an order or a message.
export async function sendPush(
  userId: string,
  p: { title: string; body: string; url?: string; tag?: string }
) {
  try {
    if (!init()) return;
    const admin = serviceClient();
    const { data: subs } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", userId);
    if (!subs?.length) return;

    const payload = JSON.stringify({ title: p.title, body: p.body, url: p.url ?? "/", tag: p.tag });
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload
          );
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await admin.from("push_subscriptions").delete().eq("id", s.id);
          } else {
            console.error("[push] send failed:", err?.statusCode ?? err);
          }
        }
      })
    );
  } catch (e) {
    console.error("[push] error:", e);
  }
}