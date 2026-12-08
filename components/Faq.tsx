import { JsonLd } from "@/components/JsonLd";
import { FAQS } from "@/lib/faq";

export function Faq() {
  return (
    <section className="mt-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <h2 className="text-xl font-semibold">Frequently asked questions</h2>
      <div className="mt-4 space-y-3">
        {FAQS.map((f) => (
          <details key={f.q} className="rounded border p-3">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-2">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}