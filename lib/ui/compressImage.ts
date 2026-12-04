export async function compressImage(file: File, maxBytes = 100 * 1024): Promise<File> {
  if (file.size <= maxBytes && file.type === "image/jpeg") return file;

  const bmp = await createImageBitmap(file);
  let scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));

  for (let attempt = 0; attempt < 6; attempt++) {
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    ctx.drawImage(bmp, 0, 0, w, h);

    for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, "image/jpeg", q)
      );
      if (blob && blob.size <= maxBytes) {
        bmp.close();
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
          type: "image/jpeg",
        });
      }
    }
    scale *= 0.75;
  }

  bmp.close();
  throw new Error("Could not shrink this image under 100KB. Try a different photo.");
}
