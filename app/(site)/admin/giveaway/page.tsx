import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";
import Splash from "@/components/Splash";
import GiveawayForm from "./GiveawayForm";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });
const fmt = (n: number) => Number(n).toLocaleString("en-NG");

async function Loader() {
  await connection();
  if (!can(await getAdminRole(), ["super_admin"])) redirect("/admin");

  const admin = await createAdminClient();
  const { data: draws } = await admin
    .from("lottery_draws")
    .select("id, prize_title, prize_description, prize_image_url, draw_at, min_order, odds_denominator, status, winner_id, winning_ticket, total_tickets, drawn_at")
    .order("created_at", { ascending: false })
    .limit(20);
  const list = draws ?? [];

  const current = list.find((d) => d.status === "draft" || d.status === "open") ?? null;
  let tickets = 0;
  if (current?.status === "open") {
    const { data } = await admin.rpc("lottery_tickets", { p_draw: current.id });
    tickets = (data as unknown[] | null)?.length ?? 0;
  }

  const { data: attempts } = current
    ? await admin
        .from("lottery_attempts")
        .select("id, tickets, odds_denominator, won, created_at")
        .eq("draw_id", current.id)
        .order("created_at", { ascending: false })
        .limit(10)
    : { data: [] as { id: string; tickets: number; odds_denominator: number; won: boolean; created_at: string }[] };

  const finished = list.filter((d) => d.status === "drawn" || d.status === "cancelled");
  const winnerIds = [...new Set(finished.map((d) => d.winner_id).filter(Boolean))] as string[];
  const { data: profs } = winnerIds.length
    ? await admin.from("profiles").select("id, full_name, whatsapp").in("id", winnerIds)
    : { data: [] as { id: string; full_name: string | null; whatsapp: string | null }[] };
  const who = new Map((profs ?? []).map((p) => [p.id, p]));

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <p style={{ marginBottom: 8 }}><Link href="/admin" className="dp-link">&larr; Admin</Link></p>
      <h1 className="dp-h2" style={{ marginTop: 0 }}>Campus giveaway</h1>
      <p className="dp-mut" style={{ marginBottom: 16 }}>
        Every completed order at or above the minimum gives the buyer and the seller one ticket. Each time you run a
        draw, every ticket earned since the last draw gets one chance at the odds below. If nobody wins, the giveaway
        stays open. Only one giveaway can be open at a time.
      </p>

      <h2 style={{ fontSize: 16, margin: "0 0 8px" }}>
        {current ? (current.status === "open" ? "Open now" : "Draft") : "Create the next giveaway"}
      </h2>
      <GiveawayForm
        key={`${current?.id ?? "new"}-${current?.odds_denominator ?? ""}`}
        draw={current ? {
          id: current.id,
          prize_title: current.prize_title,
          prize_description: current.prize_description,
          prize_image_url: current.prize_image_url,
          draw_at: current.draw_at,
          min_order: current.min_order,
          odds_denominator: Number(current.odds_denominator),
          status: current.status as "draft" | "open",
        } : null}
        tickets={tickets}
      />

      {(attempts ?? []).length > 0 && (
        <>
          <h2 style={{ fontSize: 16, margin: "28px 0 8px" }}>Recent draws</h2>
          {(attempts ?? []).map((a) => (
            <p key={a.id} className="dp-mut" style={{ margin: "0 0 4px", fontSize: 14 }}>
              {when(a.created_at)} &middot; {fmt(a.tickets)} ticket(s) at 1 in {fmt(a.odds_denominator)} &middot;{" "}
              {a.won ? "winner drawn" : "no winner"}
            </p>
          ))}
        </>
      )}

      <h2 style={{ fontSize: 16, margin: "28px 0 8px" }}>Past giveaways</h2>
      {finished.length === 0 && <p className="dp-mut">None yet.</p>}
      {finished.map((d) => {
        const w = d.winner_id ? who.get(d.winner_id) : null;
        return (
          <div key={d.id} className="dp-panel" style={{ marginBottom: 10 }}>
            <strong>{d.prize_title}</strong>{" "}
            <span className="dp-mut">&middot; {d.status === "cancelled" ? "cancelled" : `won ${when(d.drawn_at!)}`}</span>
            {d.status === "drawn" && (
              <p style={{ margin: "6px 0 0", fontSize: 14 }}>
                Winner: <b>{w?.full_name ?? "Unknown"}</b>
                {w?.whatsapp && <> &middot; WhatsApp {w.whatsapp}</>}
              </p>
            )}
          </div>
        );
      })}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Splash />}>
      <Loader />
    </Suspense>
  );
}
