"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveGiveaway, drawWinner, cancelGiveaway } from "./actions";

type Draw = {
  id: string;
  prize_title: string;
  prize_description: string | null;
  prize_image_url: string | null;
  draw_at: string;
  min_order: number;
  odds_denominator: number;
  status: "draft" | "open";
} | null;

// the picker works in Nigeria time (UTC+1)
const toLagosInput = (iso: string) => new Date(new Date(iso).getTime() + 3600000).toISOString().slice(0, 16);
const fromLagosInput = (v: string) => new Date(`${v}:00+01:00`).toISOString();
const fmt = (n: number) => n.toLocaleString("en-NG");

export default function GiveawayForm({ draw, tickets }: { draw: Draw; tickets: number }) {
  const router = useRouter();
  const [title, setTitle] = useState(draw?.prize_title ?? "");
  const [desc, setDesc] = useState(draw?.prize_description ?? "");
  const [img, setImg] = useState(draw?.prize_image_url ?? "");
  const [when, setWhen] = useState(
    toLagosInput(draw?.draw_at ?? new Date(Date.now() + 7 * 86400000).toISOString())
  );
  const [minOrder, setMinOrder] = useState(String(draw?.min_order ?? 1000));
  const [odds, setOdds] = useState(String(draw?.odds_denominator ?? 1000000000000));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const isOpen = draw?.status === "open";
  const oddsNum = Math.round(Number(odds));

  async function save(publish: boolean) {
    setBusy(true);
    setMsg(null);
    const res = await saveGiveaway({
      id: draw?.id,
      prize_title: title,
      prize_description: desc,
      prize_image_url: img,
      draw_at: fromLagosInput(when),
      min_order: Number(minOrder),
      odds: Number(odds),
      publish,
    });
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    setMsg({ ok: true, text: publish ? "Saved." : "Draft saved." });
    router.refresh();
  }

  async function runDraw() {
    if (!draw) return;
    if (!window.confirm(`Run a draw now? ${tickets} ticket(s) each get a 1 in ${fmt(oddsNum)} chance.`)) return;
    setBusy(true);
    setMsg(null);
    const res = await drawWinner(draw.id);
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    setMsg({
      ok: true,
      text: res.won
        ? "A winner was drawn. They have been notified."
        : `No winner this time (${res.tickets} ticket(s) tested at 1 in ${fmt(res.odds ?? 0)}). The giveaway stays open.`,
    });
    router.refresh();
  }

  async function cancel() {
    if (!draw || !window.confirm("Cancel this giveaway?")) return;
    setBusy(true);
    const res = await cancelGiveaway(draw.id);
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    router.refresh();
  }

  return (
    <div className="dp-form" style={{ maxWidth: 520 }}>
      <label>
        Prize name
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Pair of sneakers" maxLength={120} />
      </label>
      <label>
        Description
        <textarea
          rows={3}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Size, colour, anything the winner should know"
          style={{ border: "1px solid var(--dp-line)", background: "var(--dp-bg)", color: "var(--dp-fg)", borderRadius: 8, padding: "10px 12px", font: "inherit" }}
        />
      </label>
      <label>
        Prize photo link (https)
        <input value={img} onChange={(e) => setImg(e.target.value)} placeholder="https://..." />
      </label>
      <label>
        Next draw date and time (Nigeria time)
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </label>
      <label>
        Minimum order for a ticket (&#8358;)
        <input type="number" min="0" value={minOrder} disabled={isOpen} onChange={(e) => setMinOrder(e.target.value)} />
        {isOpen && <span className="dp-meta">Locked while the giveaway is open.</span>}
      </label>
      <label>
        Odds: each ticket wins 1 in
        <input type="number" min="1" max="100000000000000" step="1" value={odds} onChange={(e) => setOdds(e.target.value)} />
        <span className="dp-meta">
          Currently 1 in {Number.isFinite(oddsNum) ? fmt(oddsNum) : "?"} per ticket, per draw. Lower this number to make
          winning more likely. It applies from the next draw and is shown publicly. Use 1 to test the winner flow.
        </span>
      </label>

      {isOpen && <p className="dp-meta">{tickets} ticket(s) waiting for the next draw.</p>}
      {msg && <p className={msg.ok ? "dp-ok" : "dp-err"} role="alert">{msg.text}</p>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {!isOpen && (
          <button type="button" className="dp-btn-o" disabled={busy} onClick={() => save(false)}>Save draft</button>
        )}
        <button type="button" className="dp-btn" disabled={busy} onClick={() => save(true)}>
          {isOpen ? "Save changes" : "Publish and open"}
        </button>
        {isOpen && (
          <button type="button" className="dp-btn" disabled={busy || tickets === 0} onClick={runDraw}>
            Run draw now
          </button>
        )}
        {draw && (
          <button type="button" className="dp-btn-o" disabled={busy} onClick={cancel}>Cancel giveaway</button>
        )}
      </div>
    </div>
  );
}
