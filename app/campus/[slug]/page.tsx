import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SEO } from "@/lib/seo";

const CAMPUSES: Record<string, { name: string; short: string; city: string }> = {
  afit: { name: "Air Force Institute of Technology", short: "AFIT", city: "Kaduna" },
};

export function generateStaticParams() {
  return Object.keys(CAMPUSES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = CAMPUSES[slug];
  if (!c) return {};
  const title = `Buy & Sell at ${c.short} ${c.city} | Student Marketplace`;
  const description = `Buy and sell bed frames, electronics, textbooks and graduation bundles with fellow ${c.short} students in ${c.city} on Despr8, the student marketplace.`;
  return { title, description, alternates: { canonical: `/campus/${slug}` }, openGraph: { title, description, url: `/campus/${slug}` } };
}

export default async function CampusPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = CAMPUSES[slug];
  if (!c) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Despr8", item: SEO.url },
            { "@type": "ListItem", position: 2, name: `${c.short} ${c.city}`, item: `${SEO.url}/campus/${slug}` },
          ],
        }}
      />
      <h1 className="text-3xl font-bold">Buy &amp; Sell at {c.short} {c.city}</h1>
      <p className="mt-4">
        Despr8 is the student marketplace for {c.name} ({c.short}) in {c.city}. Students list items they no longer
        need and other students buy them on campus, so you skip the long trips and the risk of dealing with strangers.
      </p>
      <h2 className="mt-8 text-xl font-semibold">What students sell on Despr8</h2>
      <p className="mt-2">
        Bed frames, mattresses, phones, laptops, fans, textbooks, kitchen items and complete graduation bundles
        from final-year students leaving campus. Prices are in naira and most items are available the same week.
      </p>
      <h2 className="mt-8 text-xl font-semibold">How it works</h2>
      <p className="mt-2">
        Browse listings from your campus, message the seller inside Despr8, agree where to meet, and confirm
        when you receive the item. Selling takes a few minutes: add photos, a price and a short description,
        and your listing goes live after a quick review.
      </p>
      <h2 className="mt-8 text-xl font-semibold">Stay safe</h2>
      <p className="mt-2">
        Meet in public campus spots, check the item before you pay, and keep your conversation inside Despr8 so
        there is a record if something goes wrong.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/browse" className="rounded bg-black px-4 py-2 text-white">Browse listings</Link>
        <Link href="/browse?bundle=1" className="rounded border px-4 py-2">Graduation bundles</Link>
      </div>
    </main>
  );
}