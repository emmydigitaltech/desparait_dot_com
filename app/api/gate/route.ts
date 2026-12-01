import { NextResponse } from "next/server";
import { GATE_COOKIE, accessCode, accessToken } from "@/lib/gate-core";

// Best-effort lockout (per server instance): 5 wrong tries, then 10 minutes
const tries = new Map<string, { n: number; t: number }>();
const MAX = 5;
const WINDOW = 10 * 60 * 1000;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  let rec = tries.get(ip);
  if (rec && now - rec.t > WINDOW) rec = undefined;

  if (rec && rec.n >= MAX) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const code = String(body?.code ?? "").trim();

  if (code !== accessCode()) {
    tries.set(ip, { n: (rec?.n ?? 0) + 1, t: rec?.t ?? now });
    return NextResponse.json({ error: "Wrong code." }, { status: 401 });
  }

  tries.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(GATE_COOKIE, await accessToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}