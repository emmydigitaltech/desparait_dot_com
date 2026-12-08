import type { Metadata } from "next";
import { Faq } from "@/components/Faq";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How Despr8 works: find items from students at your own university, meet on campus, inspect before you pay, and get answers to common questions.",
  alternates: { canonical: "/how-it-works" },
};

const steps: [string, string][] = [
  ["1. Find it", "Browse listings from students at your own university. A blue tick means the seller's student ID and face were checked by the Despr8 team."],
  ["2. Meet and inspect", "Agree a public spot on campus through Despr8 messages. Check the item in your hands before you pay anything."],
  ["3. Pay safely", "Pay through Despr8. We hold the money until the handover is confirmed, then release it to the seller."],
  ["4. Done", "Sellers are paid into their bank account. If something goes wrong, open a dispute and the team steps in."],
];

export default function HowItWorks() {
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="dp-vcard">
        <h1>How it works</h1>
        <p className="dp-vsub">Buying and selling on campus, in four steps.</p>
        {steps.map(([t, b]) => (
          <div key={t} style={{ margin: "16px 0" }}>
            <h2 style={{ fontWeight: 700, marginBottom: 4 }}>{t}</h2>
            <p>{b}</p>
          </div>
        ))}
        <Faq />
      </div>
    </main>
  );
}