"use server";

import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";

const MAX = 10;
const clean = (s?: string) =>
  (s ?? "").toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9-]/g, "")).filter(Boolean).slice(0, 6).join(" ");

export async function saveSearch(q?: string, cat?: string): Promise<{ ok?: boolean; error?: string; signedOut?: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to get alerts.", signedOut: true };

  const query = clean(q);
  const category = (cat ?? "").trim();
  if (!query && !category) return { error: "Type a search first." };

  const admin = serviceClient();
  const { data: p } = await admin.from("profiles").select("school_id").eq("id", user.id).maybeSingle();
  if (!p?.school_id) return { error: "Choose your campus first." };

  const { count } = await admin.from("saved_searches").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= MAX) return { error: `You can save up to ${MAX} searches. Delete one first.` };

  const { error } = await admin
    .from("saved_searches")
    .upsert(
      { user_id: user.id, school_id: p.school_id, q: query, category },
      { onConflict: "user_id,q,category", ignoreDuplicates: true }
    );
  return error ? { error: error.message } : { ok: true };
}

export async function deleteSavedSearch(id: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false };
  await serviceClient().from("saved_searches").delete().eq("id", id).eq("user_id", user.id);
  return { ok: true };
}