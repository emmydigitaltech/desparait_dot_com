import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SEO } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Graduation Bundles: Buy Complete Campus Setups from Final-Year Students",
  description:
    "Buy a complete room setup from a final-year student leaving campus. Despr8 graduation bundles group bed frames, mattresses, fans, kitchen items and electronics in one listing.",
  alternates: { canonical: "/graduation-bundles" },
  openGraph: { url: "/graduation-bundles", title: "Graduation Bundles on Despr8" },
};

export default function GraduationBundlesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Despr8", item: SEO.url },
            { "@type": "ListItem", position: 2, name: "Graduation bundles", item: `${SEO.url}/graduation-bundles` },
          ],
        }}
      />
      <h1 className="text-3xl font-bold">Graduation Bundles on Despr8</h1>
      <p className="mt-4">
        When final-year students leave campus, they sell what they no longer need. On Despr8, they can group those
        items into one graduation bundle, so you can buy a whole room setup from one person instead of hunting
        for each item separately.
      </p>
      <h2 className="mt-8 text-xl font-semibold">What a bundle can include</h2>
      <p className="mt-2">
        Bed frames, mattresses, fans, kitchen items, phones, laptops, textbooks and more. Each bundle listing shows
        a checklist of what is included, so you know exactly what you are getting before you message the seller.
      </p>
      <h2 className="mt-8 text-xl font-semibold">Buying a bundle</h2>
      <p className="mt-2">
        Open the bundles filter, pick a bundle from your campus, and message the seller inside Despr8. Agree where to
        meet, check every item on the checklist, and only pay when you are happy with what you see.
      </p>
      <h2 className="mt-8 text-xl font-semibold">Selling a bundle</h2>
      <p className="mt-2">
        If you are graduating, create a listing and mark it as a graduation bundle. Add photos, a price in naira and
        the list of items included. Selling everything together is faster than listing item by item.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/browse?bundle=1" className="rounded bg-black px-4 py-2 text-white">Browse bundles</Link>
        <Link href="/campus/afit" className="rounded border px-4 py-2">AFIT Kaduna marketplace</Link>
      </div>
    </div>
  );
}