"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { savePushSubscription } from "@/lib/push-actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const SNOOZE_KEY = "dp-push-prompt-until";
const DAYS = 7;

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function snooze() {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + DAYS * 86400000));
  } catch {}
}

export default function PushPrompt() {
  const [mode, setMode] = useState<"none" | "push" | "ios">("none");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [canInstall, setCanInstall] = useState(false);
  const installRef = useRef<InstallEvent | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      installRef.current = e as InstallEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      installRef.current = null;
      setCanInstall(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    (async () => {
      try {
        const until = Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
        if (until > Date.now()) return;
      } catch {}

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const standalone =
        window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

      if (ios && !standalone) {
        setMode("ios");
      } else {
        if (!("serviceWorker" in navigator) || !("PushManager" in window) || !KEY) return;
        if (Notification.permission === "denied") return;
        try { await navigator.serviceWorker.register("/sw.js"); } catch {}
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (sub) return;
        setMode("push");
      }
      timer = setTimeout(() => setOpen(true), 4000);
    })();

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function subscribe() {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      setMsg(perm === "denied" ? "Notifications are blocked in your browser settings." : "Not turned on.");
      return false;
    }
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(KEY) as BufferSource,
    });
    const res = await savePushSubscription(sub.toJSON() as any, navigator.userAgent);
    if (res?.error) throw new Error(res.error);
    return true;
  }

  async function turnOn(withInstall: boolean) {
    setBusy(true);
    setMsg("");
    try {
      if (withInstall && installRef.current) {
        const e = installRef.current;
        installRef.current = null;
        setCanInstall(false);
        await e.prompt();
        await e.userChoice;
      }
      const ok = await subscribe();
      if (ok) {
        snooze();
        setOpen(false);
      }
    } catch (e: any) {
      setMsg(e?.message ?? "Something went wrong. Try again.");
    }
    setBusy(false);
  }

  function later() {
    snooze();
    setOpen(false);
  }

  if (!open || mode === "none") return null;

  const primary: React.CSSProperties = {
    padding: "11px 16px",
    borderRadius: 8,
    fontWeight: 700,
    cursor: "pointer",
    border: "none",
    background: "#ffd814",
    color: "#111",
    width: "100%",
  };
  const ghost: React.CSSProperties = {
    ...primary,
    background: "transparent",
    color: "var(--dp-fg)",
    border: "1px solid var(--dp-line)",
  };

  return (
    <div
      role="dialog"
      aria-label="Turn on message alerts"
      style={{
        position: "fixed",
        left: 12,
        right: 12,
        bottom: 12,
        zIndex: 1000,
        maxWidth: 420,
        margin: "0 auto",
        padding: 16,
        borderRadius: 14,
        background: "var(--dp-soft)",
        color: "var(--dp-fg)",
        border: "1px solid var(--dp-line)",
        boxShadow: "0 8px 30px rgba(0,0,0,.35)",
        fontSize: 14,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <strong style={{ fontSize: 16 }}>Never miss a message</strong>

      {mode === "ios" ? (
        <>
          <p>
            Get an alert the moment a buyer or seller messages you. On iPhone: tap the Share button in
            Safari, choose <b>Add to Home Screen</b>, then open Despr8 from your home screen and turn on
            notifications in Settings.
          </p>
          <button type="button" onClick={later} style={primary}>Got it</button>
        </>
      ) : (
        <>
          <p>Get an alert on your phone the moment a buyer or seller messages you, just like WhatsApp.</p>
          {canInstall ? (
            <>
              <button type="button" disabled={busy} onClick={() => turnOn(true)} style={primary}>
                {busy ? "Working..." : "Install app and turn on alerts"}
              </button>
              <button type="button" disabled={busy} onClick={() => turnOn(false)} style={ghost}>
                Just turn on alerts
              </button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => turnOn(false)} style={primary}>
              {busy ? "Working..." : "Turn on alerts"}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={later}
            style={{ background: "none", border: "none", color: "var(--dp-fg)", opacity: 0.7, cursor: "pointer", padding: 4 }}
          >
            Not now
          </button>
        </>
      )}
      {msg && <p style={{ opacity: 0.85 }}>{msg}</p>}
    </div>
  );
}