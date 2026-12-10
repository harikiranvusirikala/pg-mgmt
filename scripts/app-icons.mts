// Draws the app's icons from one SVG (the building on the brand gradient): `npm run icons`.
// Output: src/app/icon.svg (browser tab), src/app/apple-icon.png (iPhone home screen),
// src/app/favicon.ico, and public/icons/* for the web app manifest (Chrome's "Install app").
import { writeFileSync } from "node:fs";
import sharp from "sharp";

/** OKLCH to #rrggbb (the brand tokens in globals.css). */
function hex(L: number, C: number, H: number): string {
  const h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  return "#" + lin.map((x) => Math.round(Math.min(1, Math.max(0, gamma(x))) * 255).toString(16).padStart(2, "0")).join("");
}

export const BRAND_FROM = hex(0.47, 0.095, 185);
export const BRAND_TO = hex(0.46, 0.13, 250);

const BUILDING = `<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></g>`;

/** `radius`: corner rounding (0 for full-bleed icons the system masks); `glyph`: the building's share of the side. */
function svg({ radius, glyph }: { radius: number; glyph: number }): string {
  const size = 512;
  const scale = (size * glyph) / 24;
  const offset = (size - 24 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND_FROM}"/><stop offset="1" stop-color="${BRAND_TO}"/></linearGradient></defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${BUILDING}</g>
</svg>`;
}

/** An .ico holding one PNG (every current browser reads PNG inside ICO). */
function ico(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

const rounded = svg({ radius: 112, glyph: 0.56 });
const fullBleed = svg({ radius: 0, glyph: 0.56 });
const maskable = svg({ radius: 0, glyph: 0.46 }); // inside the 80% safe zone Android masks to

const png = (source: string, size: number) => sharp(Buffer.from(source)).resize(size, size).png().toBuffer();

writeFileSync("src/app/icon.svg", rounded);
writeFileSync("src/app/apple-icon.png", await png(fullBleed, 180));
writeFileSync("src/app/favicon.ico", ico(await png(rounded, 32), 32));
writeFileSync("public/icons/icon-192.png", await png(rounded, 192));
writeFileSync("public/icons/icon-512.png", await png(rounded, 512));
writeFileSync("public/icons/maskable-512.png", await png(maskable, 512));
console.log(`Icons written (brand ${BRAND_FROM} → ${BRAND_TO}).`);
