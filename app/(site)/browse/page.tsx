import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { LISTING_SELECT, type Listing } from "@/lib/types";
import { catBySlug } from "@/lib/categories";
import CategoryChips from "@/components/CategoryChips";
import ListingGrid from "@/components/ListingGrid";
import { Suspense } from "react";
import Splash from "@/components/Splash";
import Link from "next/link";
import SaveSearchButton from "@/components/SaveSearchButton";

export const metadata = { alternates: { canonical: "/browse" } };

async function Browse({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; bundle?: string }>;
}) {
  const { q, cat, bundle } = await searchParams;

  await connection(); // must come before any Supabase call (same as the home page)

  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (cat) query = query.eq("category", cat);
  if (bundle === "1") query = query.eq("is_bundle", true);

  if (q) {
    const words = q
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z0-9-]/g, ""))
      .filter(Boolean);

    // every search word must match the title or one of the tags
    for (const w of words) {
      query = query.or(`title.ilike.%${w}%,tags.cs.{${w}}`);
    }
  }

  const { data, error } = await query.limit(60);
  const items = (data ?? []) as unknown as Listing[];

  if (error) {
    console.error(
      `browse query failed | code=${error.code} | message=${error.message} | details=${error.details} | hint=${error.hint}`
    );
  }

  return (
    <>
      <h1 className="dp-h2" style={{ marginTop: 8 }}>
        {q ? `Results for “${q}”` : bundle === "1" ? "Graduation bundles" : catBySlug(cat)?.label ?? "Browse all listings"}
      </h1>
      <CategoryChips active={cat} q={q} />
      <p style={{ margin: "8px 0" }}><Link href="/browse?bundle=1" className="dp-link">Graduation bundles</Link></p>
      {(q || cat) && <SaveSearchButton q={q} cat={cat} />}
      <ListingGrid items={items} />
    </>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; bundle?: string }>;
}) {
  return (
    <Suspense fallback={<Splash />}>
      <Browse searchParams={searchParams} />
    </Suspense>
  );
}