"use server";

import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { notifyNewListing } from "./notify";

// Called by the sell form after a listing is saved. Never trusts client data.
export async function announceNewListing(listingId: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const admin = serviceClient();
    const { data: listing } = await admin
      .from("listings")
      .select("id, title, price, seller_id, status")
      .eq("id", listingId)
      .maybeSingle();

    if (!listing || listing.seller_id !== user.id || listing.status !== "pending") return;

    // Claim it atomically so it can only ever email once
    const { data: claimed } = await admin
      .from("listings")
      .update({ mods_notified_at: new Date().toISOString() })
      .eq("id", listingId)
      .is("mods_notified_at", null)
      .select("id");
    if (!claimed?.length) return;

    const { data: profile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    await notifyNewListing({
      id: listing.id,
      title: listing.title,
      price: listing.price,
      sellerName: profile?.full_name || user.email || "A seller",
    });
  } catch (err) {
    console.error("[email] announceNewListing failed:", err);
  }
}