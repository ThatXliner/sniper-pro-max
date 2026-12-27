import sharp from "sharp";
import { clamp, fbm, noise, smooth } from "../wear";

/** Two alphabets of painted capitals, over the top of the three murals Block Party has on its walls. White, so they take any colour. Prints where each letter went. */
const W = 2048, H = 2048, ROW = 119, CAP = 94, TOP = 6, CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,'-&!?:/+$", FONTS = [["Futura", 700], ["Rockwell", 700]] as const;
const SHEEN = [1000, 604, 512, 104] as const;
export type Glyph = [x: number, wide: number, row: number];
export async function letters() {
  const px = Buffer.alloc(W * H * 3), art = Buffer.alloc(W * H * 3, 255), table: Record<string, Glyph>[] = [];
  for (const kind of ["diff", "arm"] as const) { const l = await sharp(`public/tex/murals_${kind}.webp`).removeAlpha().toColourspace("srgb").raw().toBuffer(), into = kind === "diff" ? art : px; l.copy(into, 720 * W * 3, 720 * W * 3); }
  for (const [f, [font, weight]] of FONTS.entries()) {
    // how big the font has to be for its H to be as tall as we want
    const drawn = async (c: string, size: number) => { const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#000"/><text x="120" y="200" font-family="${font}" font-weight="${weight}" font-size="${size}" fill="#fff">${c.replace("&", "&amp;")}</text></svg>`)).greyscale().raw().toBuffer({ resolveWithObject: true }); let x0 = 400, x1 = 0, y0 = 300, y1 = 0; for (let y = 0; y < info.height; y++) for (let x = 0; x < 400; x++) if (data[y * 400 * info.channels + x * info.channels]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } return { data, n: info.channels, x0, x1, y0, y1 }; };
    const h = await drawn("H", 100), size = (100 * CAP) / (h.y1 - h.y0), set: Record<string, Glyph> = {}; let x = 6, row = f * 3;
    for (const c of CHARS) { const g = await drawn(c, size), w = g.x1 - g.x0; if (x + w + 6 > W) { x = 6; row++; if (row > f * 3 + 2) throw new Error(`${font} is too wide`); } for (let y = 0; y < ROW; y++) for (let i = -2; i < w + 2; i++) { const from = ((200 - CAP - TOP + y) * 400 + g.x0 + i) * g.n, v = g.data[from]! / 255, X = x + i, Y = row * ROW + y, rub = smooth(0.66, 0.76, fbm(X * 0.05, Y * 0.05 + 9, 4)) * 0.3 + smooth(0.02, 0, Math.abs(noise(X * 0.02 + Y * 0.004, Y * 0.05) - 0.5)) * 0.2, o = (Y * W + X) * 3; px.fill(Math.round(clamp(v * (0.97 - rub)) * 255), o, o + 3); art.fill(Math.round((0.93 + noise(X * 0.03, Y * 0.2) * 0.07) * 255), o, o + 3); } set[c] = [x, w, row]; x += w + 12; }
    table.push(set);
  }
  // and in the corner they leave, a slant of sky for a shop window
  const [sx, sy, sw, sh] = SHEEN; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const t = x / sw + (y / sh) * 0.42, band = (a: number, b: number) => smooth(a - 0.008, a + 0.008, t) * smooth(b + 0.008, b - 0.008, t), o = ((sy + y) * W + sx + x) * 3; px.fill(Math.round((0.05 + band(0.42, 0.66) * 0.11 + band(0.72, 0.77) * 0.09) * 255), o, o + 3); }
  const raw = { raw: { width: W, height: H, channels: 3 as const } }; await sharp(art, raw).webp({ quality: 80, smartSubsample: true, effort: 6 }).toFile("public/tex/partyink_diff.webp"); await sharp(px, raw).webp({ quality: 80, effort: 6 }).toFile("public/tex/partyink_arm.webp");
  await Bun.write("src/world/maps/blockparty/type.ts", `/** Written by tools/party/letters.ts: where each letter is on the \`partyink\` sheet, how wide, and in which row. */\nexport const CAP = ${CAP}, TOP = ${TOP}, ROW = ${ROW};\n/** A reflection, clear all but the streaks. */\nexport const SHEEN = ${JSON.stringify(SHEEN)} as const;\nexport const TYPE: Readonly<Record<string, readonly [x: number, wide: number, row: number]>>[] = ${JSON.stringify(table)};\n`);
  const sum = [0, 0, 0]; for (let i = 0; i < W * H * 3; i++) sum[i % 3]! += (art[i]! / 255) ** 2.2; return sum.map((v) => +(v / (W * H)).toFixed(4));
}
if (import.meta.main) console.log(JSON.stringify({ partyink: await letters() }));
