export const metadata = { alternates: { canonical: "/safety" }, title: "Safety tips | Despr8" };

const tips = [
  "Meet in a busy, well-lit public place on campus, in daytime. Good spots are the library entrance, the main gate area or the cafeteria.",
  "Bring a friend if the item is expensive.",
  "Inspect the item properly before you pay. Switch phones on, test electronics, check for damage.",
  "Never send money before you have seen the item, and never pay a seller outside Despr8.",
  "Prefer sellers with a blue tick. It means their student ID and face were checked.",
  "Keep your chat inside Despr8 messages, so the team can help if there is a dispute.",
  "If a price looks too good to be true, or someone rushes you, walk away and report the listing.",
];

export default function SafetyTips() {
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="dp-vcard">
        <h1>Safety tips</h1>
        <p className="dp-vsub">Simple habits that keep every deal safe.</p>
        <ul style={{ paddingLeft: 18, listStyle: "disc", lineHeight: 1.7 }}>
          {tips.map((t) => (
            <li key={t} style={{ margin: "8px 0" }}>{t}</li>
          ))}
        </ul>
      </div>
    </main>
  );
}