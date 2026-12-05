import { NextResponse } from "next/server";
import { releaseOrder } from "@/lib/escrow";

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const id = body?.record?.id;
  if (!id) return NextResponse.json({ ok: true });

  const r = await releaseOrder(String(id));
  return NextResponse.json(r);
}
