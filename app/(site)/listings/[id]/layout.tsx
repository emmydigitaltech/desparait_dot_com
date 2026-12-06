import type { Metadata } from "next";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  await connection();
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: l } = await supabase
      .from("listings")
      .select("title, price, description, image_url, status")
      .eq("id", id)
      .maybeSingle();
    if (!l || l.status !== "active") return {};

    const title = `${l.title} - \u20A6${Number(l.price).toLocaleString("en-NG")} | Despr8`;
    const description = (l.description || "Student marketplace. Meet on campus. Inspect before you pay.").slice(0, 160);
    const images = l.image_url ? [`https://www.despr8.com.ng/api/og/${id}`] : undefined;
    return {
      title,
      description,
      openGraph: { title, description, images, type: "website" },
      twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
    };
  } catch {
    return {};
  }
}

export default function ListingLayout({ children }: { children: React.ReactNode }) {
  return children;
}