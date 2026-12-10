// Draws the app's icons from one SVG (the building on the brand gradient): `npm run icons`.
// Output: src/app/icon.svg (browser tab), src/app/apple-icon.png (iPhone home screen),
// src/app/favicon.ico, public/icons/* for the web app manifest (Chrome's "Install app"), and the
// link preview that search results and WhatsApp show (src/app/opengraph-image.png, 1200 × 630).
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
// The link preview: the name, what it does and the address on the left; a phone showing Today on the
// right. Everything that matters stays 60 px in from the edges, which some apps crop.
const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";
const INK = "#26211c", MUTED = "#6b625a", CARD = "#ffffff", LINE = "#e7e2dc", RED = "#c2352b", VEG = "#1a8a3d", NONVEG = "#8a4a1f";
const text = (x: number, y: number, size: number, weight: number, fill: string, content: string, extra = "") =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${content}</text>`;
const tile = (x: number, y: number, label: string, value: string, detail: string, fill = INK) => `
  <rect x="${x}" y="${y}" width="138" height="96" rx="14" fill="${CARD}" stroke="${LINE}"/>
  ${text(x + 14, y + 26, 14, 400, MUTED, label)}${text(x + 14, y + 58, 26, 700, fill, value)}${text(x + 14, y + 80, 12, 400, MUTED, detail)}`;
const meal = (y: number, name: string, veg: number, nonVeg: number) => `
  <rect x="24" y="${y}" width="284" height="44" rx="10" fill="#f3f0ec"/>
  ${text(38, y + 28, 16, 600, INK, name)}
  <rect x="160" y="${y + 15}" width="13" height="13" rx="2" fill="none" stroke="${VEG}" stroke-width="1.6"/><circle cx="166.5" cy="${y + 21.5}" r="3" fill="${VEG}"/>
  ${text(180, y + 28, 15, 400, INK, String(veg))}
  <rect x="212" y="${y + 15}" width="13" height="13" rx="2" fill="none" stroke="${NONVEG}" stroke-width="1.6"/><path d="M218.5 ${y + 18} l3.5 7 h-7 z" fill="${NONVEG}"/>
  ${text(232, y + 28, 15, 400, INK, String(nonVeg))}
  ${text(294, y + 29, 18, 700, INK, String(veg + nonVeg), 'text-anchor="end"')}`;
const preview = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND_FROM}"/><stop offset="1" stop-color="${BRAND_TO}"/></linearGradient>
    <linearGradient id="brand-text" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${BRAND_FROM}"/><stop offset="1" stop-color="${BRAND_TO}"/></linearGradient>
    <radialGradient id="glow-a"><stop offset="0" stop-color="${BRAND_FROM}" stop-opacity="0.22"/><stop offset="1" stop-color="${BRAND_FROM}" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow-b"><stop offset="0" stop-color="${BRAND_TO}" stop-opacity="0.2"/><stop offset="1" stop-color="${BRAND_TO}" stop-opacity="0"/></radialGradient>
    <filter id="shadow" x="-30%" y="-20%" width="160%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="${BRAND_TO}" flood-opacity="0.25"/></filter>
    <clipPath id="screen"><rect width="332" height="560" rx="34"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="#fbfaf8"/>
  <circle cx="980" cy="120" r="420" fill="url(#glow-b)"/>
  <circle cx="160" cy="640" r="420" fill="url(#glow-a)"/>
  <g transform="translate(64 72)">
    <rect width="64" height="64" rx="15" fill="url(#brand)"/>
    <g transform="translate(14 14) scale(1.5)">${BUILDING}</g>
    ${text(84, 44, 30, 700, INK, "PG Manager")}
  </g>
  ${text(64, 250, 60, 800, INK, "Run your PG", 'letter-spacing="-1.5"')}
  ${text(64, 322, 60, 800, "url(#brand-text)", "from your phone.", 'letter-spacing="-1.5"')}
  ${text(64, 392, 26, 400, MUTED, "Rooms and beds, tenants, rent with receipts")}
  ${text(64, 428, 26, 400, MUTED, "and reminders, and a daily meal count")}
  ${text(64, 464, 26, 400, MUTED, "for the cook. Free, with no ads.")}
  ${text(64, 560, 22, 600, BRAND_TO, "pg-manage-easy.vercel.app")}
  <g transform="translate(784 50)" filter="url(#shadow)">
    <rect x="-10" y="-10" width="352" height="600" rx="44" fill="#1c1917"/>
    <g clip-path="url(#screen)">
      <rect width="332" height="560" fill="#fbfaf8"/>
      <rect x="24" y="34" width="34" height="34" rx="9" fill="url(#brand)"/>
      <g transform="translate(30 40) scale(0.92)">${BUILDING}</g>
      ${text(70, 57, 17, 700, INK, "Sri Sai Residency")}
      <line x1="0" y1="86" x2="332" y2="86" stroke="${LINE}"/>
      ${text(24, 126, 26, 700, INK, "Today")}${text(24, 150, 14, 400, MUTED, "Thu, 10 Dec")}
      ${tile(24, 170, "Beds filled", "41 / 48", "7 vacant")}${tile(170, 170, "Dinner", "39", "20 veg · 19 non-veg")}
      ${tile(24, 278, "Dues", "₹25,500", "2 tenants", RED)}${tile(170, 278, "Waiting", "2", "joined by link")}
      ${text(24, 410, 17, 700, INK, "Meals today")}
      ${meal(424, "Breakfast", 19, 18)}${meal(476, "Lunch", 16, 15)}${meal(528, "Dinner", 20, 19)}
    </g>
  </g>
</svg>`;
// A palette PNG keeps it small: WhatsApp skips previews above about 300 KB.
writeFileSync("src/app/opengraph-image.png", await sharp(Buffer.from(preview)).png({ palette: true, quality: 90, effort: 10 }).toBuffer());
writeFileSync("src/app/opengraph-image.alt.txt", "PG Manager: run your PG from your phone. A phone shows the Today page with beds filled, dinner count, dues and today's meals.");

console.log(`Icons written (brand ${BRAND_FROM} → ${BRAND_TO}).`);
