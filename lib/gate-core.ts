import { LAUNCH_AT } from "./launch";

export const GATE_COOKIE = "dp_access";

export const accessCode = () => process.env.ACCESS_CODE ?? "5555";

// Gate is off after launch, and in local dev unless GATE_IN_DEV=1
export function gateOff() {
  if (Date.now() >= LAUNCH_AT) return true;
  return process.env.NODE_ENV !== "production" && !process.env.GATE_IN_DEV;
}

// Signed token, so a cookie can't be forged by hand. Changing the code invalidates old cookies.
export async function accessToken() {
  const secret = process.env.ACCESS_SECRET ?? "dp-local-secret";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("dp-access:" + accessCode()));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}