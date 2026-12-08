import sharp from "sharp";
const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
<rect width="1200" height="630" fill="#111827"/>
<text x="600" y="290" font-family="Arial, sans-serif" font-size="140" font-weight="700" fill="#ffffff" text-anchor="middle">Despr8</text>
<text x="600" y="390" font-family="Arial, sans-serif" font-size="46" fill="#d1d5db" text-anchor="middle">Nigeria's student marketplace</text>
<text x="600" y="460" font-family="Arial, sans-serif" font-size="34" fill="#9ca3af" text-anchor="middle">Buy and sell on campus</text>
</svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toFile("public/og-default.jpg");
console.log("public/og-default.jpg created");