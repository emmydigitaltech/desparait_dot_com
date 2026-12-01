"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Dela_Gothic_One, Work_Sans } from "next/font/google";
import Splash from "@/components/Splash";
import Countdown from "@/components/Countdown";
import { LAUNCH_AT } from "@/lib/launch";
import "./waitlist.css";

// same two fonts as the illustration
const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin"], variable: "--font-dela", display: "swap" });
const work = Work_Sans({ subsets: ["latin"], variable: "--font-work", display: "swap" });

const CATS = ["Hostel & room", "Services", "Phones & electronics", "Textbooks", "Fashion & shoes", "Food & snacks", "Printing", "School supplies", "Other"];
const TYPES = ["Selling my own items", "Reselling products", "Providing a service", "Registered business"];

function Form() {
  const sp = useSearchParams();
  const ref = sp.get("ref") ?? "";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowHint(!e.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function jump() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cardRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const body = Object.fromEntries(new FormData(e.currentTarget).entries());
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, ref }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(j.error ?? "Something went wrong. Try again.");
    setDone(true);
  }

  function share() {
    const text = `Sell your stuff to students on Despariat and get 500 free ad points. Join early: ${location.origin}/waitlist`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <main className={`dpw ${dela.variable} ${work.variable}`}>
      <Countdown until={LAUNCH_AT} label="Marketplace opens in" className="dp-cd--top" />

      <header className="dpw-top">
        <h1>Sell on Despariat first.</h1>
        <p>
          The student marketplace opens soon. Join the early sellers list and we&rsquo;ll help you set up your shop before launch day.
        </p>
      </header>

      <div className="dpw-crew" role="img" aria-label="Illustration of five friends hanging out together">
        <div className="dpw-sticker" aria-hidden="true">
          <b>500</b>
          <span>free ad points</span>
        </div>
      </div>

      <section className="dpw-card" ref={cardRef}>
        {done ? (
          <>
            <h2>You&rsquo;re on the list.</h2>
            <p>We&rsquo;ll message you on WhatsApp the moment Despariat opens. Your 500 points will be waiting for you.</p>
            <button type="button" className="dpw-go" onClick={share}>Tell a friend who sells on campus</button>
          </>
        ) : (
          <>
            <h2>Join the early sellers list</h2>
            <p>Get 500 free points and a Founding Seller badge when your first listing goes live.</p>
            <form onSubmit={onSubmit} className="dpw-form">
              <label className="dpw-f full"><span>Full name</span>
                <input name="full_name" autoComplete="name" required />
              </label>
              <label className="dpw-f"><span>Matric number</span>
                <input name="matric_number" autoCapitalize="characters" required />
              </label>
              <label className="dpw-f"><span>WhatsApp number</span>
                <input name="whatsapp" inputMode="tel" autoComplete="tel" required />
              </label>
              <label className="dpw-f"><span>Email <em>(optional)</em></span>
                <input name="email" type="email" autoComplete="email" />
              </label>
              <label className="dpw-f"><span>School</span>
                <input name="school" placeholder="e.g. AFIT" required />
              </label>
              <label className="dpw-f"><span>What kind of seller are you?</span>
                <select name="business_type" defaultValue="" required>
                  <option value="" disabled>Choose one</option>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="dpw-f"><span>What will you sell?</span>
                <select name="category" defaultValue="">
                  <option value="" disabled>Choose a category</option>
                  {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="dpw-f full"><span>Examples <em>(optional)</em></span>
                <input name="sells" placeholder="Bed frames, braiding, past questions…" />
              </label>

              {/* honeypot: hidden from people, bots fill it */}
              <input name="website" tabIndex={-1} autoComplete="off" style={{ position: "absolute", left: "-9999px" }} aria-hidden="true" />

              {err && <p className="dpw-err" role="alert">{err}</p>}
              <button className="dpw-go" disabled={busy}>{busy ? "Joining…" : "Join & claim 500 points"}</button>
              <p className="dpw-fine">We&rsquo;ll only message you on WhatsApp about the Despariat launch. Points are added when your first listing goes live.</p>
            </form>
          </>
        )}
      </section>
      <button
        type="button"
        className={`dpw-down${showHint ? "" : " is-hidden"}`}
        onClick={jump}
        tabIndex={showHint ? 0 : -1}
        aria-label="Scroll to the signup form"
      >
        <span>Join the list</span>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </main>
  );
}

export default function WaitlistPage() {
  return (
    <Suspense fallback={<Splash />}>
      <Form />
    </Suspense>
  );
}