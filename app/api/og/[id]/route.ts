import sharp from "sharp";
import { serviceClient } from "@/lib/supabase/service";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("bad id", { status: 400 });

    const { data: l } = await serviceClient()
      .from("listings")
      .select("image_url, status")
      .eq("id", id)
      .maybeSingle();
    if (!l?.image_url || l.status !== "active") return new Response("not found", { status: 404 });

    // only ever fetch from our own storage host
    const allowed = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host;
    let src: URL;
    try {
      src = new URL(l.image_url);
    } catch {
      return new Response("bad image url", { status: 400 });
    }
    if (src.protocol !== "https:" || src.host !== allowed) return new Response("bad image host", { status: 400 });

    const r = await fetch(src.toString());
    if (!r.ok) return new Response("image unavailable", { status: 502 });
    const input = Buffer.from(await r.arrayBuffer());

    // keep the preview well under WhatsApp's size limit
    let out = Buffer.alloc(0);
    for (const quality of [75, 60, 45, 30]) {
      out = await sharp(input)
        .rotate()
        .resize({ width: 1200, height: 630, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
      if (out.length < 250 * 1024) break;
    }

    return new Response(new Uint8Array(out), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (e) {
    console.error("[og image] failed:", e);
    return new Response("error", { status: 500 });
  }
}