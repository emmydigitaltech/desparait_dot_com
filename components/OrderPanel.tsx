"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AUTO_RELEASE_DAYS } from "@/lib/escrow-config";

type Status = "pending" | "inspected" | "paid_claimed" | "completed" | "cancelled" | "disputed";
type Order = {
  id: string;
  listing_id: string | null;
  buyer_id: string;
  seller_id: string;
  title: string;
  price: number;
  status: Status;
};
type Pay = { status: string; amount_kobo: number } | null;

const naira = (n: number) => `\u20a6${n.toLocaleString()}`;
const LABEL: Record<Status, string> = {
  pending: "Waiting for inspection",
  inspected: "Ready to pay",
  paid_claimed: "Paid, held by Despariat",
  completed: "Completed",
  cancelled: "Cancelled",
  disputed: "Problem reported",
};

export default function OrderPanel({
  conversationId,
  me,
  buyerId,
  listingPrice,
}: {
  conversationId: string;
  me: string;
  buyerId: string;
  listingPrice: number;
}) {
  const supabase = createClient();
  const isBuyer = me === buyerId;
  const [order, setOrder] = useState<Order | null>(null);
  const [pay, setPay] = useState<Pay>(null);
  const [code, setCode] = useState<string | null>(null);
  const [codeExp, setCodeExp] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [codeInput, setCodeInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [canRebuy, setCanRebuy] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const expRef = useRef(0);

  const loadOrder = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("id, listing_id, buyer_id, seller_id, title, price, status")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const o = (data as Order) ?? null;
    setOrder(o);
    if (o && ["paid_claimed", "disputed", "completed", "cancelled"].includes(o.status)) {
      const { data: p } = await supabase.rpc("get_order_payment", { p_order_id: o.id });
      setPay((p as Pay) ?? null);
    } else {
      setPay(null);
    }

    // after completion: can the buyer order again, and have they already reviewed?
    if (o && o.status === "completed" && o.listing_id) {
      const { data: l } = await supabase
        .from("listings")
        .select("stock, status")
        .eq("id", o.listing_id)
        .maybeSingle();
      setCanRebuy(!!l && l.status === "active" && (l.stock ?? 0) > 0);
      if (me === o.buyer_id) {
        const { data: rv } = await supabase
          .from("seller_reviews")
          .select("id")
          .eq("listing_id", o.listing_id)
          .eq("reviewer_id", me)
          .limit(1);
        setReviewed((rv ?? []).length > 0);
      }
    } else {
      setCanRebuy(false);
    }
  }, [conversationId, me]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadOrder();
    const ch = supabase
      .channel(`order-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `conversation_id=eq.${conversationId}` },
        () => loadOrder()
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [conversationId, loadOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  // buyer: rotating code, only once the payment is held
  useEffect(() => {
    if (!isBuyer || !order || order.status !== "paid_claimed") {
      setCode(null);
      return;
    }
    let cancelled = false;
    let fetching = false;
    const orderId = order.id;

    async function refresh() {
      if (fetching) return;
      fetching = true;
      const { data } = await supabase.rpc("get_handover_code", { p_order_id: orderId });
      fetching = false;
      if (cancelled) return;
      const d = data as { code: string; expires_in: number } | null;
      const exp = Date.now() + (d?.expires_in ?? 0) * 1000;
      expRef.current = exp;
      setCode(d?.code ?? null);
      setCodeExp(exp);
    }

    expRef.current = 0;
    refresh();
    const t = setInterval(() => {
      setNow(Date.now());
      if (document.visibilityState !== "visible") return;
      if (Date.now() >= expRef.current) refresh();
    }, 500);
    return () => { cancelled = true; clearInterval(t); };
  }, [order?.id, order?.status, isBuyer]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setErr(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setErr(error.message);
    await loadOrder();
  }

  const advance = (action: string, confirmText?: string) =>
    order && run(() => supabase.rpc("advance_order", { p_order_id: order.id, p_action: action }), confirmText);

  const buy = () => {
    setRating(0);
    setComment("");
    return run(() => supabase.rpc("create_order", { p_conversation_id: conversationId }));
  };

  async function startPayment() {
    if (!order) return;
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/orders/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.url) {
      setBusy(false);
      return setErr(j.error ?? "Could not start the payment. Try again.");
    }
    window.location.href = j.url;
  }

  async function confirmHandover() {
    if (!order) return;
    setBusy(true);
    setErr(null);
    const { data, error } = await supabase.rpc("confirm_handover", {
      p_order_id: order.id,
      p_code: codeInput.trim(),
    });
    setBusy(false);

    if (error) setErr(error.message);
    else if (data === "wrong")
      setErr("That code is wrong or has expired. It changes every minute, so ask the buyer for the current one.");
    else if (data === "locked")
      setErr("Too many wrong attempts. Ask the buyer to tap \"I've received the item\", or report a problem.");
    else if (data === "no_code")
      setErr("The buyer has not opened this chat since paying. Ask them to open it so their code is created.");
    else if (data === "ok") setCodeInput("");
    await loadOrder();
  }

  async function postReview() {
    if (!order || !order.listing_id) return;
    if (rating < 1) return setErr("Pick a star rating.");
    setBusy(true);
    setErr(null);
    const { error } = await supabase.from("seller_reviews").insert({
      seller_id: order.seller_id,
      reviewer_id: me,
      listing_id: order.listing_id,
      rating,
      comment: comment.trim() || null,
    });
    setBusy(false);
    if (error) {
      if (error.code === "23505") setReviewed(true);
      else if (error.code === "42501") setErr("You cannot review this order right now. Contact support if this keeps happening.");
      else setErr(error.message);
      return;
    }
    setReviewed(true);
  }

  const open = order && ["pending", "inspected", "paid_claimed", "disputed"].includes(order.status);

  // no open order and the last one is not completed: buyer can start one
  if (!open && order?.status !== "completed") {
    if (!isBuyer) return null;
    return (
      <div className="dp-order dp-order-cta">
        <p>Ready to buy? Start an order, then meet the seller and inspect the item before paying.</p>
        <button type="button" className="dp-btn" onClick={buy} disabled={busy}>
          {busy ? "Starting..." : `Buy \u00b7 ${naira(listingPrice)}`}
        </button>
        {order?.status === "cancelled" && pay?.status === "refunded" && (
          <small className="dp-meta">
            Your last order was cancelled and {naira(Math.round(pay.amount_kobo / 100))} has been refunded to the
            card or bank account you paid with. Depending on your bank, it can take several business days to show.
          </small>
        )}
        {order?.status === "cancelled" && pay?.status !== "refunded" && (
          <small className="dp-meta">Your last order was cancelled.</small>
        )}
        {err && <p className="dp-err" role="alert">{err}</p>}
      </div>
    );
  }

  if (!order) return null;

  const secondsLeft = Math.max(0, Math.ceil((codeExp - now) / 1000));

  return (
    <div className="dp-order">
      <div className="dp-order-title">
        <span>{order.title} &middot; {naira(order.price)}</span>
        <span className="dp-order-badge">{LABEL[order.status]}</span>
      </div>

      {/* pending */}
      {order.status === "pending" && isBuyer && (
        <>
          <p>Meet the seller and inspect the item first. Once you have seen it, tap below to unlock payment.</p>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn" disabled={busy}
              onClick={() => advance("inspected", "Only confirm if you have physically seen the item. Continue?")}>
              I&apos;ve seen the product
            </button>
            <button type="button" className="dp-btn-o" disabled={busy} onClick={() => advance("cancel", "Cancel this order?")}>
              Cancel order
            </button>
          </div>
        </>
      )}
      {order.status === "pending" && !isBuyer && (
        <>
          <p>The buyer started an order. Waiting for them to inspect the item.</p>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn-o" disabled={busy} onClick={() => advance("cancel", "Cancel this order?")}>
              Cancel order
            </button>
          </div>
        </>
      )}

      {/* inspected: pay through Paystack */}
      {order.status === "inspected" && isBuyer && (
        <>
          <p>
            Pay securely with your card or bank. Despariat holds your money until you confirm you have the item,
            so the seller is only paid after the handover.
          </p>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn" disabled={busy} onClick={startPayment}>
              {busy ? "Opening payment..." : `Pay ${naira(order.price)} securely`}
            </button>
            <button type="button" className="dp-btn-o" disabled={busy} onClick={() => advance("cancel", "Cancel this order?")}>
              Cancel order
            </button>
          </div>
        </>
      )}
      {order.status === "inspected" && !isBuyer && (
        <>
          <p>The buyer has seen the item and is paying. You will be told here when the money is secured.</p>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn-o" disabled={busy} onClick={() => advance("cancel", "Cancel this order?")}>
              Cancel order
            </button>
          </div>
        </>
      )}

      {/* paid_claimed: buyer sees the code now */}
      {order.status === "paid_claimed" && isBuyer && (
        <>
          {code && (
            <div className="dp-handover">
              <small>Your handover code &middot; changes in {secondsLeft}s</small>
              <span className="dp-handover-code">{code}</span>
              <small className="dp-meta">
                Show this to the seller only when you have the item and are happy with it. Never send the code in
                chat or read it out over a call.
              </small>
            </div>
          )}
          <p>
            Your payment of {naira(order.price)} is held safely by Despariat. Once you have the item, show the seller
            your code or tap the button below. If you do nothing, the money is released to the seller after{" "}
            {AUTO_RELEASE_DAYS} days unless you report a problem.
          </p>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn" disabled={busy}
              onClick={() => advance("confirm", "Only confirm if you have the item. This releases your payment to the seller. Continue?")}>
              I&apos;ve received the item
            </button>
            <button type="button" className="dp-btn-o" disabled={busy}
              onClick={() => advance("dispute", "Report a problem with this order? Your money stays held while we review it.")}>
              Report a problem
            </button>
          </div>
        </>
      )}

      {order.status === "paid_claimed" && !isBuyer && (
        <>
          <p>
            The buyer has paid {naira(order.price)} and Despariat is holding it. Hand over the item, then ask the
            buyer for their code and enter it below. That releases your payout.
          </p>
          <div className="dp-handover-enter">
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="6-digit code"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ""))}
              autoComplete="off"
            />
            <button type="button" className="dp-btn" disabled={busy || codeInput.length !== 6} onClick={confirmHandover}>
              {busy ? "Checking..." : "Confirm handover"}
            </button>
          </div>
          <div className="dp-order-actions">
            <button type="button" className="dp-btn-o" disabled={busy}
              onClick={() => advance("dispute", "Report a problem with this order?")}>
              Report a problem
            </button>
          </div>
        </>
      )}

      {/* end states */}
      {order.status === "disputed" && (
        <p>A problem was reported. The money stays held while the Despariat team reviews this order.</p>
      )}

      {order.status === "completed" && (
        <>
          <p>&#9989; Order complete.{!isBuyer ? " Your payout is on its way to your bank account." : ""}</p>

          {isBuyer && order.listing_id && !reviewed && (
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              <strong style={{ fontSize: 14 }}>How was the deal?</strong>
              <div role="radiogroup" aria-label="Rating" style={{ fontSize: 26 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setRating(n)}
                    style={{ background: "none", border: 0, cursor: "pointer", color: "var(--dp-fg)", padding: "0 2px" }}
                  >
                    {n <= rating ? "\u2605" : "\u2606"}
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="Comment (optional)"
                style={{ border: "1px solid var(--dp-line)", background: "var(--dp-bg)", color: "var(--dp-fg)", borderRadius: 8, padding: "8px 10px", font: "inherit" }}
              />
              <button type="button" className="dp-btn" style={{ justifySelf: "start" }} disabled={busy} onClick={postReview}>
                {busy ? "Posting..." : "Post review"}
              </button>
            </div>
          )}
          {isBuyer && reviewed && <p className="dp-meta">Thanks, your review is posted.</p>}

          {isBuyer && canRebuy && (
            <div className="dp-order-actions" style={{ marginTop: 10 }}>
              <button type="button" className="dp-btn-o" disabled={busy} onClick={buy}>
                {busy ? "Starting..." : `Buy again \u00b7 ${naira(listingPrice)}`}
              </button>
            </div>
          )}
        </>
      )}

      {err && <p className="dp-err" role="alert">{err}</p>}
    </div>
  );
}
