import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { JsonLd } from "@/components/JsonLd";
import { SEO } from "@/lib/seo";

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
    if (!l || l.status !== "active") {
      return { robots: { index: false, follow: true } };
    }

    const title = `${l.title} - \u20A6${Number(l.price).toLocaleString("en-NG")}`;
    const description = (l.description || "Student marketplace. Meet on campus. Inspect before you pay.").slice(0, 160);
    const images = l.image_url ? [`${SEO.url}/api/og/${id}`] : undefined;
    return {
      title,
      description,
      alternates: { canonical: `/listings/${id}` },
      openGraph: { title, description, images, type: "website", url: `/listings/${id}` },
      twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
    };
  } catch {
    return {};
  }
}

async function ListingJsonLd({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: l } = await supabase
      .from("listings")
      .select("title, price, description, image_url, status")
      .eq("id", id)
      .maybeSingle();
    if (!l || l.status !== "active") return null;
    return (
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: l.title,
          description: l.description || undefined,
          image: l.image_url ? `${SEO.url}/api/og/${id}` : undefined,
          offers: {
            "@type": "Offer",
            priceCurrency: "NGN",
            price: Number(l.price),
            availability: "https://schema.org/InStock",
            url: `${SEO.url}/listings/${id}`,
          },
        }}
      />
    );
  } catch {
    return null;
  }
}

export default function ListingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <ListingJsonLd params={params} />
      </Suspense>
      {children}
    </>
  );
}