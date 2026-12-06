const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://despr8.com.ng";

// Listing titles and names are user input, so always escape them
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const naira = (n: number) => "\u20A6" + Math.round(n).toLocaleString("en-NG");

function layout(title: string, body: string, cta?: { label: string; href: string }) {
  return `<!doctype html>
<html><body style="margin:0;background:#0b0b0b;padding:24px;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#161616;border-radius:12px;padding:28px;color:#eaeaea;">
    <div style="font-size:20px;font-weight:700;color:#fff;margin-bottom:16px;">Despr8</div>
    <h1 style="font-size:18px;margin:0 0 12px;color:#fff;">${esc(title)}</h1>
    <div style="font-size:14px;line-height:1.6;color:#cfcfcf;">${body}</div>
    ${
      cta
        ? `<p style="margin:24px 0 0;"><a href="${cta.href}" style="background:#e6007e;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;display:inline-block;">${esc(cta.label)}</a></p>`
        : ""
    }
    <p style="margin-top:28px;font-size:12px;color:#777;">Despr8 \u2013 the student marketplace. Meet on campus. Inspect before you pay.</p>
  </div>
</body></html>`;
}

export function newListingForMods(l: {
  id: string;
  title: string;
  price: number;
  sellerName: string;
}) {
  return {
    subject: `New listing to review: ${l.title}`,
    html: layout(
      "New listing submitted",
      `<p><b>${esc(l.title)}</b> \u2013 ${naira(l.price)}</p><p>Seller: ${esc(l.sellerName)}</p>`,
      { label: "Review listing", href: `${SITE}/admin/listings` }
    ),
    text: `New listing: ${l.title} (${naira(l.price)}) by ${l.sellerName}. ${SITE}/admin/listings`,
  };
}

export function orderForBuyer(o: { title: string; amount: number; sellerName: string }) {
  return {
    subject: `Order confirmed: ${o.title}`,
    html: layout(
      "Your order is confirmed",
      `<p>You paid ${naira(o.amount)} for <b>${esc(o.title)}</b>.</p><p>Seller: ${esc(o.sellerName)}. Meet on campus and inspect the item before you release payment.</p>`,
      { label: "View your orders", href: `${SITE}/dashboard` }
    ),
  };
}

export function orderForSeller(o: { title: string; amount: number; buyerName: string }) {
  return {
    subject: `You made a sale: ${o.title}`,
    html: layout(
      "You have a new order",
      `<p><b>${esc(o.title)}</b> was bought for ${naira(o.amount)}.</p><p>Buyer: ${esc(o.buyerName)}. Arrange a campus meet-up through messages.</p>`,
      { label: "Open messages", href: `${SITE}/messages` }
    ),
  };
}

export function welcome(name: string) {
  return {
    subject: "Welcome to Despr8",
    html: layout(
      `Welcome, ${esc(name || "friend")}`,
      `<p>Your account is ready. Browse listings from students on your campus, or list something of your own.</p>`,
      { label: "Start browsing", href: SITE }
    ),
  };
}

export function newMessageEmail(m: {
  senderName: string;
  listingTitle: string;
  preview: string;
  conversationId: string;
}) {
  return {
    subject: `${m.senderName} sent you a message on Despr8`,
    html: layout(
      `New message from ${m.senderName}`,
      `<p>${esc(m.senderName)} messaged you about <b>${esc(m.listingTitle)}</b>:</p><p style="margin:12px 0;padding:12px;background:#0f0f0f;border-radius:8px;color:#fff;">${esc(m.preview)}</p><p>Open the chat to reply.</p>`,
      { label: "View and reply", href: `${SITE}/messages/${m.conversationId}` }
    ),
  };
}
export function savedSearchEmail(m: { title: string; price: number; search: string; listingId: string }) {
  return {
    subject: `New on Despr8: ${m.title}`,
    html: layout(
      `New match for "${m.search}"`,
      `<p><b>${esc(m.title)}</b> - ${naira(m.price)}</p><p>A student on your campus just listed it. Items like this sell fast.</p><p style="font-size:12px;color:#888;">Manage your alerts under Saved searches in the site menu.</p>`,
      { label: "View listing", href: `${SITE}/listings/${m.listingId}` }
    ),
  };
}