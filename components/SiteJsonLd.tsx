import { JsonLd } from "@/components/JsonLd";
import { SEO } from "@/lib/seo";

export function SiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SEO.url}/#org`,
            name: "Despr8",
            url: SEO.url,
            logo: `${SEO.url}/icon-512.png`,
          },
          {
            "@type": "WebSite",
            "@id": `${SEO.url}/#site`,
            url: SEO.url,
            name: "Despr8",
            alternateName: ["Despr8 Marketplace", "Despr8 Nigeria"],
            publisher: { "@id": `${SEO.url}/#org` },
            potentialAction: {
              "@type": "SearchAction",
              target: `${SEO.url}/browse?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          },
        ],
      }}
    />
  );
}