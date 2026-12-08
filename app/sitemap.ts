import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SEO } from "@/lib/seo";
import { gateOff } from "@/lib/gate-core";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["", "/browse", "/campus/afit", "/how-it-works", "/graduation-bundles", "/safety", "/terms", "/privacy"].map((p) => ({
    url: `${SEO.url}${p}`,
    changeFrequency: "daily",
    priority: p === "" ? 1 : 0.8,
  }));

  if (!gateOff()) return pages.slice(0, 1);

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data } = await supabase
      .from("listings")
      .select("id, updated_at")
      .eq("status", "live")
      .order("updated_at", { ascending: false })
      .limit(5000);

    const listings: MetadataRoute.Sitemap = (data ?? []).map((l: any) => ({
      url: `${SEO.url}/listings/${l.id}`,
      lastModified: l.updated_at ?? undefined,
      changeFrequency: "weekly",
      priority: 0.6,
    }));
    return [...pages, ...listings];
  } catch {
    return pages;
  }
}