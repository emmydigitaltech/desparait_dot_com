"use client";

import { useEffect, useState } from "react";
import { savePushSubscription, removePushSubscription, sendTestPush } from "@/lib/push-actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "loading" | "unsupported" | "needs-install" | "denied" | "off" | "on";

const btn: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 8,
  fontWeight: 700,
  cursor: "pointer",
  border: "none",
  background: "#ffd814",
  color: "#111",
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

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
      if (ios && !standalone) return setState("needs-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !KEY) {
        return setState("unsupported");
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })();
  }, []);

  async function turnOn() {
    setBusy(true);
    setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        setBusy(false);
        return;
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
    } catch (e: any) {
      setMsg(e?.message ?? "Could not turn on notifications.");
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
    <div style={{ fontSize: 14 }}>
      {state === "unsupported" && (
        <p>This browser can't receive notifications. Try Chrome on Android or desktop.</p>
      )}
      {state === "needs-install" && (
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
          <p style={{ marginBottom: 10 }}>Get alerts for orders, messages and approvals.</p>
          <button type="button" disabled={busy} onClick={turnOn} style={btn}>
            {busy ? "Working..." : "Turn on notifications"}
          </button>
        </>
      )}
      {state === "on" && (
        <>
          <p style={{ marginBottom: 10 }}>Notifications are on for this device.</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" disabled={busy} onClick={test} style={btn}>Send me a test</button>
            <button type="button" disabled={busy} onClick={turnOff} style={ghost}>Turn off</button>
          </div>
        </>
      )}
      {msg && <p style={{ marginTop: 8, opacity: 0.85 }}>{msg}</p>}
    </div>
  );
}