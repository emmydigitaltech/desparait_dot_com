import { sendEmail } from "./send";
import { moderatorEmails } from "./recipients";
import { newListingForMods, orderForBuyer, orderForSeller, welcome } from "./templates";

export async function notifyNewListing(l: {
  id: string;
  title: string;
  price: number;
  sellerName: string;
}) {
  await sendEmail({ to: await moderatorEmails(), ...newListingForMods(l) });
}

export async function notifyOrderPlaced(o: {
  title: string;
  amount: number;
  buyer: { email: string; name: string };
  seller: { email: string; name: string };
}) {
  await Promise.all([
    sendEmail({
      to: o.buyer.email,
      ...orderForBuyer({ title: o.title, amount: o.amount, sellerName: o.seller.name }),
    }),
    sendEmail({
      to: o.seller.email,
      ...orderForSeller({ title: o.title, amount: o.amount, buyerName: o.buyer.name }),
    }),
  ]);
}

export async function notifyWelcome(u: { email: string; name: string }) {
  await sendEmail({ to: u.email, ...welcome(u.name) });
}