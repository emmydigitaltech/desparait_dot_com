"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";

const MAX_ODDS = 100_000_000_000_000; // 1e14, the largest range the secure random generator supports

async function requireSuper() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  if (!can(await getAdminRole(), ["super_admin"])) throw new Error("Super admin only");
}

export type GiveawayInput = {
  id?: string;
  prize_title: string;
  prize_description: string;
  prize_image_url: string;
  draw_at: string; // ISO
  min_order: number;
  odds: number; // 1 in N per ticket, per draw
  publish: boolean;
};

export async function saveGiveaway(input: GiveawayInput): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }

  const title = input.prize_title.trim();
  if (!title || title.length > 120) return { error: "Prize name is required (120 characters max)." };
  const when = new Date(input.draw_at);
  if (Number.isNaN(when.getTime())) return { error: "Pick a valid draw date." };
  if (input.publish && when.getTime() <= Date.now()) return { error: "The draw date must be in the future." };
  const img = input.prize_image_url.trim();
  if (img && !/^https:\/\//i.test(img)) return { error: "The image link must start with https://" };
  const minOrder = Math.max(0, Math.round(Number(input.min_order) || 0));
  const odds = Math.round(Number(input.odds));
  if (!Number.isSafeInteger(odds) || odds < 1 || odds > MAX_ODDS)
    return { error: "Odds must be a whole number from 1 to 100,000,000,000,000." };

  const admin = await createAdminClient();
  const base = {
    prize_title: title,
    prize_description: input.prize_description.trim() || null,
    prize_image_url: img || null,
    draw_at: when.toISOString(),
    odds_denominator: odds,
  };

  if (input.id) {
    const { data: cur } = await admin.from("lottery_draws").select("status").eq("id", input.id).maybeSingle();
    if (!cur) return { error: "Giveaway not found." };
    if (cur.status === "drawn" || cur.status === "cancelled") return { error: "This giveaway is finished." };
    const patch: Record<string, unknown> = { ...base };
    if (cur.status === "draft") {
      patch.min_order = minOrder; // the ticket rule locks once it is open; the odds can still change
      if (input.publish) { patch.status = "open"; patch.starts_at = new Date().toISOString(); }
    }
    const { error } = await admin.from("lottery_draws").update(patch).eq("id", input.id);
    if (error) return { error: error.message.includes("lottery_one_open") ? "Another giveaway is already open." : error.message };
  } else {
    const { error } = await admin.from("lottery_draws").insert({
      ...base,
      min_order: minOrder,
      status: input.publish ? "open" : "draft",
      starts_at: new Date().toISOString(),
    });
    if (error) return { error: error.message.includes("lottery_one_open") ? "Another giveaway is already open." : error.message };
  }

  revalidatePath("/admin/giveaway");
  revalidatePath("/giveaway");
  return {};
}

export async function drawWinner(id: string): Promise<{ error?: string; won?: boolean; tickets?: number; odds?: number }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }

  const admin = await createAdminClient();
  const { data: d } = await admin
    .from("lottery_draws").select("status, odds_denominator").eq("id", id).maybeSingle();
  if (!d || d.status !== "open") return { error: "This giveaway is not open." };

  const odds = Number(d.odds_denominator);
  const roll = randomInt(0, odds); // secure and unbiased
  const { data, error } = await admin.rpc("lottery_pick", { p_draw: id, p_rand: roll });
  if (error) return { error: error.message };

  revalidatePath("/admin/giveaway");
  revalidatePath("/giveaway");
  const r = data as { won: boolean; tickets: number };
  return { won: r.won, tickets: r.tickets, odds };
}

export async function cancelGiveaway(id: string): Promise<{ error?: string }> {
  try { await requireSuper(); } catch (e: any) { return { error: e.message }; }
  const admin = await createAdminClient();
  const { error } = await admin
    .from("lottery_draws").update({ status: "cancelled" }).eq("id", id).in("status", ["draft", "open"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/giveaway");
  revalidatePath("/giveaway");
  return {};
}
