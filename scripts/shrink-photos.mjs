import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const APPLY = process.argv.includes("--apply");
const BUCKET = "listing-images";
const SKIP_UNDER = 200 * 1024; // leave anything already small alone
const TARGET = 150 * 1024;

// read .env.local
const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const keyName = Object.keys(env).find((k) => /SERVICE_ROLE/i.test(k));
if (!url || !keyName) {
  console.error("Need NEXT_PUBLIC_SUPABASE_URL and a service role key in .env.local");
  process.exit(1);
}
const sb = createClient(url, env[keyName], { auth: { persistSession: false } });

const toPath = (u) => {
  const part = (u || "").split(`/${BUCKET}/`)[1];
  return part ? decodeURIComponent(part.split("?")[0]) : null;
};

async function allUrls(table, col) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select(col).range(from, from + 999);
    if (error) throw error;
    out.push(...data.map((r) => r[col]));
    if (data.length < 1000) break;
  }
  return out;
}

const urls = [...(await allUrls("listing_images", "url")), ...(await allUrls("listings", "image_url"))];
const paths = [...new Set(urls.map(toPath).filter(Boolean))];
console.log(`${paths.length} photos found. Mode: ${APPLY ? "APPLY (will overwrite)" : "DRY RUN (nothing changes)"}\n`);

let shrunk = 0, skipped = 0, failed = 0, before = 0, after = 0;

for (const p of paths) {
  try {
    const { data: blob, error } = await sb.storage.from(BUCKET).download(p);
    if (error || !blob) throw error ?? new Error("download failed");
    const input = Buffer.from(await blob.arrayBuffer());

    if (input.length <= SKIP_UNDER) { skipped++; continue; }

    let out = input;
    for (const q of [80, 70, 60, 50, 40, 30]) {
      out = await sharp(input)
        .rotate()
        .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: q, mozjpeg: true })
        .toBuffer();
      if (out.length <= TARGET) break;
    }

    if (out.length >= input.length) { skipped++; continue; }

    console.log(`${p}  ${Math.round(input.length / 1024)} KB -> ${Math.round(out.length / 1024)} KB`);
    before += input.length;
    after += out.length;
    shrunk++;

    if (APPLY) {
      const bak = path.join("photo-backup", p);
      fs.mkdirSync(path.dirname(bak), { recursive: true });
      fs.writeFileSync(bak, input);
      const { error: upErr } = await sb.storage
        .from(BUCKET)
        .upload(p, out, { contentType: "image/jpeg", upsert: true, cacheControl: "3600" });
      if (upErr) throw upErr;
    }
  } catch (e) {
    failed++;
    console.log(`FAILED ${p}: ${e?.message ?? e}`);
  }
}

console.log(`\nShrunk: ${shrunk}   Already small: ${skipped}   Failed: ${failed}`);
console.log(`Saved about ${((before - after) / 1024 / 1024).toFixed(1)} MB (${(before / 1024 / 1024).toFixed(1)} MB -> ${(after / 1024 / 1024).toFixed(1)} MB)`);
if (!APPLY) console.log("\nThis was a dry run. Run again with --apply to do it for real.");