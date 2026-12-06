"use client";

import { useEffect, useState } from "react";
import { savePushSubscription, removePushSubscription, sendTestPush } from "@/lib/push-actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "loading" | "unsupported" | "needs-ios-install" | "denied" | "off" | "on";

const btn: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 8,
  fontWeight: 700,
  cursor: "pointer",
  border: "none",
  background: "#ffd814",
  color: "#111",
  width: "100%",
};
const ghost: React.CSSProperties = {
  ...btn,
  background: "transparent",
  color: "var(--dp-fg)",
  border: "1px solid var(--dp-line)",
};

export default function EnablePush() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    setInstalled(!!standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (ios && !standalone) return setState("needs-ios-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !KEY) {
        return setState("unsupported");
      }
      // Register early so Chrome treats the site as installable
      try { await navigator.serviceWorker.register("/sw.js"); } catch {}
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })();

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Opens the browser permission prompt, then saves the subscription.
  async function subscribe(): Promise<boolean> {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      setState(perm === "denied" ? "denied" : "off");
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
    setState("on");
    return true;
  }

  // Button 1: notifications only
  async function turnOn() {
    setBusy(true);
    setMsg("");
    try {
      await subscribe();
    } catch (e: any) {
      setMsg(e?.message ?? "Could not turn on notifications.");
    }
    setBusy(false);
  }

  // Button 2: install the app, then turn on notifications
  async function installAndTurnOn() {
    setBusy(true);
    setMsg("");
    try {
      if (installEvt) {
        const e = installEvt;
        setInstallEvt(null);
        await e.prompt();
        const choice = await e.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
        } else {
          setMsg("Install was cancelled.");
        }
      } else {
        setMsg("To install: tap the Chrome menu (three dots), then Install app or Add to Home screen.");
      }
      if (state === "off") {
        const ok = await subscribe();
        if (ok && installed) setMsg("Done. Open Despr8 from your home screen.");
      }
    } catch (e: any) {
      setMsg(e?.message ?? "Something went wrong. Try the notifications button.");
    }
    setBusy(false);
  }

  async function turnOff() {
    setBusy(true);
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } catch (e: any) {
      setMsg(e?.message ?? "Could not turn off notifications.");
    }
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    await sendTestPush();
    setMsg("Test sent. It should arrive in a few seconds.");
    setBusy(false);
  }

  if (state === "loading") return <p style={{ fontSize: 14, opacity: 0.7 }}>Checking...</p>;

  return (
    <div style={{ fontSize: 14, display: "flex", flexDirection: "column", gap: 10 }}>
      {state === "unsupported" && (
        <p>This browser can't receive notifications. Try Chrome on Android or desktop.</p>
      )}
      {state === "needs-ios-install" && (
        <p>
          On iPhone, tap Share, then Add to Home Screen. Open Despr8 from your home screen and come
          back to this page to turn notifications on.
        </p>
      )}
      {state === "denied" && (
        <p>Notifications are blocked. Allow them for this site in your browser settings, then reload.</p>
      )}

      {state === "off" && (
        <>
          <p>Get alerts for orders, messages and approvals.</p>
          <button type="button" disabled={busy} onClick={turnOn} style={btn}>
            {busy ? "Working..." : "Turn on notifications"}
          </button>
          {!installed && installEvt && (
            <button type="button" disabled={busy} onClick={installAndTurnOn} style={ghost}>
              Install app and turn on notifications
            </button>
          )}
        </>
      )}

      {state === "on" && (
        <>
          <p>Notifications are on for this device.</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" disabled={busy} onClick={test} style={btn}>Send me a test</button>
            <button type="button" disabled={busy} onClick={turnOff} style={ghost}>Turn off</button>
          </div>
          {!installed && installEvt && (
            <button type="button" disabled={busy} onClick={installAndTurnOn} style={ghost}>
              Install app on this phone
            </button>
          )}
        </>
      )}

      {installed && state !== "needs-ios-install" && state !== "unsupported" && (
        <p style={{ opacity: 0.8 }}>Despr8 is installed on this device.</p>
      )}
      {msg && <p style={{ opacity: 0.85 }}>{msg}</p>}
    </div>
  );
}