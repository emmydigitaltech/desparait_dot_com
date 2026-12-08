import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Splash from "@/components/Splash";

type G = {
  id: string;
  status: "open" | "drawn";
  prize_title: string;
  prize_description: string | null;
  prize_image_url: string | null;
  draw_at: string;
  min_order: number;
  odds: number;
  draws_done: number;
  total_tickets: number;
  my_tickets: number;
  winner_name: string | null;
  i_won: boolean;
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "long", timeStyle: "short" });
const fmt = (n: number) => Number(n).toLocaleString("en-NG");

async function Giveaway() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase.rpc("get_giveaway");
  const g = (data ?? null) as G | null;

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: 16 }}>
      <h1 className="dp-h2" style={{ marginTop: 8 }}>Campus giveaway</h1>

      {!g && <p className="dp-mut">No giveaway is running right now. Check back soon.</p>}

      {g && (
        <>
          <div className="dp-panel">
            {g.prize_image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={g.prize_image_url}
                alt={g.prize_title}
                style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 10, marginBottom: 12 }}
              />
            )}
            <p className="dp-mut" style={{ margin: 0, fontSize: 13 }}>
              {g.status === "open" ? "Prize" : "Last prize"}
            </p>
            <h2 style={{ fontSize: 22, margin: "2px 0 6px" }}>{g.prize_title}</h2>
            {g.prize_description && <p style={{ margin: 0 }}>{g.prize_description}</p>}
          </div>

          {g.status === "open" ? (
            <div className="dp-panel" style={{ marginTop: 12 }}>
              <p style={{ margin: 0 }}>Next draw: <b>{when(g.draw_at)}</b> (Nigeria time)</p>
              <p style={{ margin: "8px 0 0" }}>
                {user ? <>Your tickets for the next draw: <b>{g.my_tickets}</b></> : <>Sign in to see your tickets.</>}
                <span className="dp-mut"> &middot; {fmt(g.total_tickets)} in the next draw</span>
              </p>
              <p style={{ margin: "8px 0 0" }}>
                Odds: <b>each ticket has a 1 in {fmt(g.odds)} chance per draw.</b>
                {g.draws_done > 0 && <span className="dp-mut"> &middot; {g.draws_done} draw(s) so far, no winner yet.</span>}
              </p>
            </div>
          ) : (
            <div className="dp-panel" style={{ marginTop: 12 }}>
              {g.i_won ? (
                <p style={{ margin: 0 }}><b>You won!</b> The Despariat team will contact you on WhatsApp to arrange your prize.</p>
              ) : (
                <p style={{ margin: 0 }}>Winner: <b>{g.winner_name ?? "A student"}</b>. Thanks to everyone who took part.</p>
              )}
            </div>
          )}

          <div className="dp-panel" style={{ marginTop: 12 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>How it works</h3>
            <ul className="dp-mut" style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>
              <li>Every completed order of &#8358;{fmt(g.min_order)} or more gives you one ticket, whether you bought or sold.</li>
              <li>Entry is free. There is nothing extra to pay.</li>
              <li>At each draw, every ticket earned since the previous draw gets one chance at the odds shown above. The draw uses a secure random number and every draw is recorded.</li>
              <li>If nobody wins, the prize stays up for the next draw. The odds may change, and the current odds are always shown here.</li>
              <li>Suspended or banned accounts cannot win.</li>
            </ul>
          </div>
        </>
      )}

      <p style={{ marginTop: 16 }}><Link href="/dashboard" className="dp-link">&larr; Back to dashboard</Link></p>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Splash />}>
      <Giveaway />
    </Suspense>
  );
}
