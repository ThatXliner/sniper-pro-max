/** Paints what stands in the rooms of Block Party: `bun tools/party.ts` writes the `party` sheet and prints its mean colour for albedo.json. Every game, toy and brand on it is made up. */
import sharp from "sharp";
import { BORROWED, CELLS, GAMES, SHEET, type Cell } from "../src/world/maps/blockparty/sheet";
import * as A from "./party/arcade";
import { cell } from "./party/draw";
import * as O from "./party/odds";
import * as S from "./party/street";
import { tube, TUBE } from "./party/screens";
import { CLOTHES, FACES, TOYS } from "./party/shop";
import { clamp, fbm, noise, smooth } from "./wear";

const [W, H] = SHEET, N = W * H, HALF = 2;
/** How it shines, whether it's metal, how much of the colour it's given goes over it, and how scuffed it gets. */
interface Finish { rough: number; metal?: number; tint?: number; scuff?: number; /** how far its light and dark stand up, in pixels */ deep?: number; grey?: boolean }
const PRINT: Finish = { rough: 0.42, scuff: 0.3 }, PAPER: Finish = { rough: 0.9, scuff: 0.12 }, LIT: Finish = { rough: 0.3, scuff: 0.12 }, CLOTH: Finish = { rough: 0.95, deep: 2.2 }, PAINT: Finish = { rough: 0.55, scuff: 0.2, deep: 0.8 }, ANY: Finish = { rough: 0.5, tint: 1 };
const all: { at: Cell; art: string; f: Finish }[] = [], put = (at: Cell, art: string, f: Finish) => { all.push({ at, art, f }); };
for (const g of GAMES) { put(CELLS.side[g], A.side(g), { ...PRINT, scuff: 0.5 }); put(CELLS.sign[g], A.sign(g), LIT); put(CELLS.screen[g], "", { rough: 0.14 }); }
put(CELLS.sign.claw, A.claw, LIT); put(CELLS.sign.stomp, A.stomp, LIT); for (const [n, art] of Object.entries(A.BOARDS)) put(CELLS.board[n as "cold"], art, LIT);
for (const [n, art] of Object.entries(FACES)) put(CELLS.face[n as "pig"], art, PAINT); for (const [n, art] of Object.entries(CLOTHES)) put(CELLS.wear[n as "shirt"], art, CLOTH); for (const [n, art] of Object.entries(TOYS)) put(CELLS.toy[n as "duck"], art, { rough: 0.5, scuff: 0.22 });
for (let i = 0; i < 16; i++) put(CELLS.ball[`${i}` as "0"], O.ball(i), { rough: 0.08 }); for (const [n, art] of Object.entries(O.JARS)) put(CELLS.jar[n as "eel"], art, PAPER); for (const [n, art] of Object.entries(O.STICKERS)) put(CELLS.sticker[n as "a"], art, { rough: 0.5, scuff: 0.7 }); for (const [n, art] of Object.entries(O.DESK)) put(CELLS.desk[n as "sums"], art, n === "sums" || n === "duck" ? { rough: 0.2 } : n === "minutes" ? { rough: 0.25 } : PAPER);
const GLASS: Finish = { rough: 0.07 }; for (const [n, art] of Object.entries(S.SASH)) put(CELLS.sash[n as "dark"], art, GLASS); for (const [n, art] of Object.entries(S.LOFT)) put(CELLS.loft[n as "bare"], art, GLASS); for (const [n, art] of Object.entries(S.BAND)) put(CELLS.band[n as "bare"], art, GLASS);
put(CELLS.shop.cone, S.cone, { rough: 0.7, deep: 2 }); put(CELLS.shop.shut, S.shut, PAPER); put(CELLS.shop.open, S.open, PAPER); put(CELLS.shop.fish, S.fish, { rough: 0.25 }); put(CELLS.shop.cuts, S.cuts, PAPER); put(CELLS.shop.paper, S.paper, { rough: 0.8, tint: 1 }); const OURS: readonly Cell[] = [CELLS.sash, CELLS.loft, CELLS.band, CELLS.shop].flatMap((g) => Object.values(g)).concat([CELLS.part.tools, CELLS.part.menu]);
const P = CELLS.part; put(P.churchA, O.churchA, { rough: 0.25, deep: 1.4 }); put(P.tools, O.tools, { rough: 0.6, deep: 2.4 }); put(P.menu, O.menu, { rough: 0.5, scuff: 0.2 }); put(P.churchB, O.churchB, { rough: 0.25, deep: 1.4 }); put(P.felt, O.felt, { rough: 1 }); put(P.cue, O.cue, { rough: 0.22 }); put(P.backA, A.backA, LIT); put(P.backB, A.backB, LIT); put(P.coins, A.coins, { rough: 0.4, metal: 0.4, scuff: 0.7, deep: 3 }); put(P.scores, A.scores, LIT); put(P.field, A.field, { rough: 0.16 }); put(P.tags, A.tags, { rough: 0.4 });
put(P.one, A.one, { rough: 0.5, scuff: 0.4 }); put(P.two, A.two, { rough: 0.5, scuff: 0.4 }); put(P.hockey, A.hockey, { rough: 0.15, scuff: 0.2 }); put(P.pad, A.pad, { rough: 0.35, scuff: 0.6 }); put(P.grille, A.grille, { rough: 0.7, deep: 2 }); put(P.locker, A.locker, { rough: 0.34, metal: 0.6, scuff: 0.3, deep: 2 });
const TINTED: Partial<Record<keyof typeof O.PATCH, Finish>> = { metal: { rough: 0.32, metal: 0.85, tint: 1 }, chrome: { rough: 0.12, metal: 1, tint: 1 }, gloss: { rough: 0.1, tint: 1 }, matt: { rough: 0.95, tint: 1 }, brass: { rough: 0.24, metal: 0.9, tint: 1 }, glass: { rough: 0.05, tint: 1 }, wood: { rough: 0.55, tint: 1, deep: 0.8 }, polish: { rough: 0.2, tint: 1 }, weave: { rough: 1, tint: 1, deep: 1.6 }, stool: { rough: 0.42, tint: 1, deep: 4 }, drawer: { rough: 0.4, tint: 1, deep: 2, metal: 0.3 }, plain: ANY };
for (const [n, art] of Object.entries(O.PATCH)) put(P[n as "plain"], art, TINTED[n as "plain"] ?? (n === "coin" ? { rough: 0.3, metal: 0.6, deep: 3 } : n === "clock" ? { rough: 0.3 } : PAPER));

export async function party() {
  const ink = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#888"/>${all.map((c) => cell(c.at, c.art)).join("")}</svg>`), { unlimited: true }).removeAlpha().toColourspace("srgb").raw().toBuffer(), D = Buffer.from(ink), R = Buffer.alloc(N * 3, 128), M = Buffer.alloc(N * 3), high = new Float32Array(N), byte = (v: number) => Math.round(clamp(v) * 255);
  // the tubes: two by two for each dot, a dark line between rows, and dimmer toward the corners
  for (const g of GAMES) { const px = tube(g), [x0, y0, w, h] = CELLS.screen[g]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (Math.floor((y * TUBE[1]) / h) * TUBE[0] + Math.floor((x * TUBE[0]) / w)) * 3, u = (x / w) * 2 - 1, v = (y / h) * 2 - 1, corner = Math.max(0, 1 - 0.24 * (u ** 4 + v ** 4) - (u ** 12 + v ** 12 > 1.25 ? 0.6 : 0)), row = y % 2 ? 0.74 : 1.04; for (let c = 0; c < 3; c++) D[((y0 + y) * W + x0 + x) * 3 + c] = Math.min(255, px[s + c]! * corner * row * (x % 2 === (c === 1 ? 0 : 1) ? 0.95 : 1.03)); } }
  all.forEach(({ at: [x0, y0, w, h], f }, n) => {
    const scuff = f.scuff ?? 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const i = y * W + x; let rough = f.rough; if (scuff) { const rim = Math.min(x - x0, y - y0, x0 + w - 1 - x, y0 + h - 1 - y), dull = fbm(x * 0.03 + n * 7, y * 0.03, 3), rub = smooth(0.7, 0.8, fbm(x * 0.14 + n * 5, y * 0.05, 3) + (scuff - 0.5) * 0.12 + (rim < 3 ? 0.07 : 0)) * Math.min(1, scuff), scratch = smooth(0.03, 0, Math.abs(noise(x * 0.045 + y * 0.02 + n * 3, y * 0.006) - 0.5)) * smooth(0.62, 0.7, noise(x * 0.02 + 40, y * 0.03 + n)) * scuff; for (let c = 0; c < 3; c++) { const v = (D[i * 3 + c]! / 255) * (1 - 0.2 * smooth(0.4, 0.8, dull) * scuff), bare = [0.6, 0.57, 0.52][c]!; D[i * 3 + c] = byte(v + (bare - v) * Math.min(0.8, rub * 0.7 + scratch * 0.5)); } rough += dull * 0.12 * scuff + rub * 0.25; high[i] = -(rub + scratch) * 0.5; }
      R[i * 3] = byte(f.tint ?? 0); R[i * 3 + 1] = byte(rough); R[i * 3 + 2] = byte(f.metal ?? 0); if (f.deep) high[i]! += ((D[i * 3]! + D[i * 3 + 1]! + D[i * 3 + 2]!) / 765) * f.deep;
    }
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, X = -(high[i + (x < W - 1 ? 1 : 0)]! - high[i - (x ? 1 : 0)]!) * 0.35, Y = ((high[i + (y < H - 1 ? W : 0)] ?? 0) - (high[i - (y ? W : 0)] ?? 0)) * 0.35, L = Math.hypot(X, Y, 1); M[i * 3] = byte((X / L) * 0.5 + 0.5); M[i * 3 + 1] = byte((Y / L) * 0.5 + 0.5); M[i * 3 + 2] = byte((1 / L) * 0.5 + 0.5); }
  // what's copied off other maps' sheets. A sign takes all of the colour it's given, as it did there
  for (const [name, { from, to: [x0, y0, w, h] }] of Object.entries(BORROWED)) for (const [kind, into] of [["diff", D], ["arm", R], ["nor", M]] as const) { const px = await sharp(`public/tex/${name}_${kind}.webp`).extract({ left: 0, top: 0, width: from[0], height: from[1] }).resize(w, h, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!OURS.some(([a, b, W2, H2]) => x0 + x >= a && x0 + x < a + W2 && y0 + y >= b && y0 + y < b + H2)) for (let c = 0; c < 3; c++) into[((y0 + y) * W + x0 + x) * 3 + c] = kind === "arm" && c === 0 && name === "signs" ? 255 : /* the books were painted for a brighter surface */ kind === "diff" && name === "books" ? byte((px[(y * w + x) * 3 + c]! / 255) * 1.195) : px[(y * w + x) * 3 + c]!; }
  const raw = { raw: { width: W, height: H, channels: 3 as const } }; for (const [kind, buf, quality, size] of [["diff", D, 80, 1], ["arm", R, 74, HALF], ["nor", M, 74, HALF]] as const) await sharp(buf, raw).resize(W / size, H / size).webp({ quality, smartSubsample: true, effort: 6 }).toFile(`public/tex/party_${kind}.webp`);
  const sum = [0, 0, 0]; for (let i = 0; i < N * 3; i++) sum[i % 3]! += (D[i]! / 255) ** 2.2; return sum.map((v) => +(v / N).toFixed(4));
}
if (import.meta.main) console.log(JSON.stringify({ party: await party() }));
