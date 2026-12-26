/** Lays real scanned leaves, needles and flowers out as whole sprays on one sheet, sixteen to a picture, so a tree is a few hundred cards. `leaves_diff` is colour with no holes in it, `leaves_arm` says where the leaf is. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";

const RAW = "assets-src/polyhaven", SIDE = 1024, CELL = 512, HEADERS = { "User-Agent": "game-asset-fetch/1.0" };
type Box = [x: number, y: number, w: number, h: number];
/** Which way the stalk points in the scan, in degrees clockwise from down. */
interface Sprite { from: keyof typeof FROM; at: Box; stalk?: number }
const FROM = {
  fir: ["fir_tree_01", "twig_diff", "twig_alpha"], pine: ["pine_tree_01", "twig_diff", "twig_alpha"], island: ["island_tree_02", "leaves_diff", "leaves_alpha"],
  medium: ["grass_medium_01", "Diffuse", "Alpha"], nettle: ["nettle_plant", "Diffuse", "Alpha"], fern: ["fern_02", "Diffuse", "Alpha"],
  pachira: ["pachira_aquatica_01", "leaves_diff", "leaves_alpha"], anthurium: ["anthurium_botany_01", "Diffuse", "Alpha"], periwinkle: ["periwinkle_plant", "Diffuse", "opacity"], gazania: ["flower_gazania", "Diffuse", "Alpha"],
  dandelion: ["dandelion_01", "Diffuse", "Alpha"], celandine: ["celandine_01", "Diffuse", "Alpha"],
} as const;
const s = (from: keyof typeof FROM, at: Box, stalk = 0): Sprite => ({ from, at, stalk });
const FIR = [s("fir", [310, 405, 350, 385]), s("fir", [665, 38, 295, 340]), s("fir", [195, 45, 245, 275]), s("fir", [645, 460, 335, 390])], PINE = [s("pine", [35, 40, 190, 410]), s("pine", [665, 345, 295, 185], 90)];
const ISLAND = [s("island", [15, 20, 135, 500]), s("island", [168, 20, 175, 380]), s("island", [368, 30, 125, 340]), s("island", [525, 50, 135, 320]), s("island", [708, 20, 125, 400]), s("island", [220, 590, 145, 430]), s("island", [430, 615, 145, 405]), s("island", [18, 645, 170, 375])];
const ROUND = [s("periwinkle", [215, 120, 170, 85], 90), s("periwinkle", [325, 820, 300, 175], 80), s("periwinkle", [620, 820, 280, 175], 80), s("periwinkle", [600, 68, 170, 80], 90), s("periwinkle", [565, 675, 200, 100], 90)];
const PALM = [s("pachira", [500, 40, 410, 425]), s("pachira", [40, 45, 440, 500]), s("pachira", [510, 465, 410, 445]), s("pachira", [15, 470, 450, 535])], BIG = [s("anthurium", [15, 505, 690, 235], 270), s("anthurium", [45, 745, 690, 250], 270)];
const FERN = [s("fern", [320, 25, 145, 755]), s("fern", [90, 115, 150, 855]), s("fern", [730, 110, 130, 805]), s("fern", [520, 25, 155, 490])];
const TURF = [s("medium", [205, 755, 330, 145]), s("medium", [595, 770, 200, 125]), s("medium", [30, 875, 170, 125]), s("medium", [255, 895, 250, 105]), s("medium", [585, 880, 215, 120])], IVY = [s("celandine", [25, 15, 190, 200], 0), s("celandine", [440, 30, 160, 180], 0), s("celandine", [765, 125, 220, 230], 0), s("celandine", [570, 285, 165, 170], 180), s("nettle", [385, 635, 215, 250]), s("nettle", [820, 780, 170, 180], 90)];
const HEADS = [s("gazania", [18, 670, 335, 330]), s("gazania", [398, 745, 245, 245]), s("periwinkle", [292, 248, 245, 245]), s("periwinkle", [810, 610, 175, 175]), s("dandelion", [590, 15, 215, 235]), s("dandelion", [825, 15, 195, 225]), s("celandine", [290, 750, 130, 135])];

async function get(id: string, map: string) {
  const list = join(RAW, id, "files.json"), out = join(RAW, id, `${map}.png`), pull = async (url: string, to: string) => { mkdirSync(dirname(to), { recursive: true }); const r = await fetch(url, { headers: HEADERS }); if (!r.ok) throw new Error(`${r.status} ${url}`); writeFileSync(to, new Uint8Array(await r.arrayBuffer())); };
  if (!existsSync(list)) await pull(`https://api.polyhaven.com/files/${id}`, list); if (!existsSync(out)) await pull(JSON.parse(readFileSync(list, "utf8"))[map]["1k"].png.url, out); return out;
}
/** Clears whatever else of the scan got into the box. */
function alone(a: Buffer, w: number, h: number) {
  const seen = new Int32Array(w * h); let best = 0, most = 0, id = 0;
  for (let i = 0; i < w * h; i++) { if (seen[i] || a[i]! < 60) continue; id++; let n = 0; const todo = [i]; seen[i] = id; while (todo.length) { const p = todo.pop()!, x = p % w; n++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < w * h && !seen[q] && a[q]! >= 60) { seen[q] = id; todo.push(q); } } if (n > most) { most = n; best = id; } }
  for (let i = 0; i < w * h; i++) if (seen[i] !== best) a[i] = 0;
}
const cuts = new Map<string, Promise<Buffer>>();
/** One leaf on its own, stalk down. */
const cut = (p: Sprite) => { const key = JSON.stringify(p); let c = cuts.get(key); if (!c) cuts.set(key, (c = (async () => {
  const [id, d, a] = FROM[p.from], [left, top, width, height] = p.at, box = { left, top, width, height }, hole = await sharp(await get(id, a)).resize(1024, 1024).removeAlpha().greyscale().extract(box).raw().toBuffer(); alone(hole, width, height);
  const leaf = await sharp(await sharp(await get(id, d)).resize(1024, 1024).removeAlpha().extract(box).png().toBuffer()).joinChannel(hole, { raw: { width, height, channels: 1 } }).png().toBuffer();
  const up = await sharp(leaf).rotate(p.stalk ?? 0, { background: "#0000" }).png().toBuffer(); return sharp(up).trim({ background: "#0000", threshold: 1 }).png().toBuffer();
})())); return c; };

let seed = 11; const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); }, pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
/** What goes on one card. The stem comes in at the middle of the bottom edge. */
class Card {
  parts: OverlayOptions[] = [];
  /** Puts a leaf's stalk at x,y, `turn` degrees clockwise from upright. */
  async leaf(p: Sprite, x: number, y: number, long: number, turn: number, shade = 1, wide = 1, tone?: { hue?: number; saturation?: number }) {
    const src = sharp(await cut(p)), m = await src.metadata(), h = Math.max(4, Math.round(long)), w = Math.max(3, Math.round((m.width! / m.height!) * long * wide));
    const flat = await src.resize(w, h, { fit: "fill" }).modulate({ brightness: shade, ...tone }).png().toBuffer(), r = sharp(flat).rotate(turn, { background: "#0000" }), out = await r.png().toBuffer(), o = await sharp(out).metadata(), a = (turn * Math.PI) / 180;
    // the stalk is half a leaf below the middle, and the middle is all a turn keeps still
    await this.put(out, Math.round(x + Math.sin(a) * (h / 2) - o.width! / 2), Math.round(y - Math.cos(a) * (h / 2) - o.height! / 2));
  }
  async put(input: Buffer, left: number, top: number) {
    const m = await sharp(input).metadata(), x0 = Math.max(0, -left), y0 = Math.max(0, -top), w = Math.min(m.width! - x0, SIDE - Math.max(0, left)), h = Math.min(m.height! - y0, SIDE - Math.max(0, top)); if (w < 1 || h < 1) return;
    this.parts.push({ input: await sharp(input).extract({ left: x0, top: y0, width: w, height: h }).toBuffer(), left: Math.max(0, left), top: Math.max(0, top) });
  }
  svg(body: string) { this.parts.push({ input: Buffer.from(`<svg width="${SIDE}" height="${SIDE}">${body}</svg>`), left: 0, top: 0 }); }
  stem(pts: [number, number][], w: number, hex: string) { this.svg(`<path d="M${pts.map((p) => p.join(" ")).join(" L")}" stroke="${hex}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`); }
  draw() { return sharp({ create: { width: SIDE, height: SIDE, channels: 4, background: "#0000" } }).composite(this.parts).png().toBuffer(); }
}
/** A stem with side stems, each carrying leaves, drawn back to front. */
async function spray(leaves: readonly Sprite[], o: { arms: number; reach: number; each: number; size: number; stem: string; wide?: number; tone?: { hue?: number; saturation?: number }; fan?: number }) {
  const c = new Card(), top = 90, mid = SIDE / 2; c.stem([[mid, SIDE], [mid + 14, 640], [mid - 8, 360], [mid, top + 60]], 15, o.stem);
  const ends: [number, number, number, number, number][] = [];
  for (let i = 0; i < o.arms; i++) { const t = (i + 0.4) / o.arms, side = i % 2 ? 1 : -1, y = SIDE - 90 - t * (SIDE - 260), L = o.reach * (0.45 + Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * 0.62) * rand(0.85, 1.1), a = side * (o.fan ?? 58) * rand(0.8, 1.15) * (1 - t * 0.4); ends.push([mid, y, L, a, t]); c.stem([[mid, y], [mid + Math.sin((a * Math.PI) / 180) * L, y - Math.cos((a * Math.PI) / 180) * L]], 7, o.stem); }
  ends.push([mid, SIDE * 0.42, SIDE * 0.3, 0, 1]);
  for (const layer of [0.6, 0.9, 1.2]) for (const [x, y, L, a] of ends) for (let j = 0; j < o.each; j++) {
    const u = (j + rand(0.2, 1)) / o.each, r = (a * Math.PI) / 180, px = x + Math.sin(r) * L * u, py = y - Math.cos(r) * L * u, turn = a + (j % 2 ? 1 : -1) * rand(20, 75) * (1.15 - u * 0.7);
    await c.leaf(pick(leaves), px, py, Math.min(o.size * rand(0.75, 1.15), py - 12, 1e3), turn, layer * rand(0.9, 1.1), o.wide, o.tone);
  }
  return c.draw();
}
/** Each blade is a crescent, rooted along the bottom. */
const blade = (x: number, h: number, lean: number, w: number, hex: string) => { const tx = x + lean, ty = SIDE - h, mx = x + lean * 0.25, my = SIDE - h * 0.62; return `<path d="M${x - w} ${SIDE} Q${mx - w} ${my} ${tx} ${ty} Q${mx + w * 1.2} ${my} ${x + w} ${SIDE}Z" fill="${hex}"/>`; };
const mixHex = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(",")})`;

const CARDS: (() => Promise<Buffer>)[] = [
  // pine: tufts of long needles
  () => spray(PINE, { arms: 10, reach: 400, each: 5, size: 190, stem: "#4a3a2c", tone: { saturation: 1.25, hue: 12 } }),
  () => spray(FIR, { arms: 12, reach: 430, each: 4, size: 200, stem: "#4b3b29", fan: 62 }),
  // the same with snow lying on it, see below
  async () => snow(await spray(FIR, { arms: 12, reach: 430, each: 4, size: 200, stem: "#4b3b29", fan: 62 })),
  () => spray([...ISLAND.slice(0, 4), ...ISLAND.slice(5), ...ROUND.slice(1, 3)], { arms: 14, reach: 430, each: 11, size: 88, stem: "#5a4a34", wide: 1.05, tone: { saturation: 1.1, hue: 5 } }),
  // birch: small round leaves on hanging threads
  () => spray(ROUND, { arms: 14, reach: 420, each: 11, size: 54, stem: "#5b4638", wide: 1.2, tone: { saturation: 0.85 } }),
  () => spray(ISLAND, { arms: 14, reach: 420, each: 10, size: 96, stem: "#6a6250", wide: 0.6, tone: { saturation: 0.62 } }),
  // palm frond: one rib, blades folding off it both ways
  async () => { const c = new Card(); let s = ""; for (const l of [0, 1]) for (let i = 0; i < 74; i++) { const t = i / 73, y = 1000 - t * 960, side = i % 2 ? 1 : -1, L = (150 + 330 * Math.sin(Math.min(1, t * 1.12 + 0.1) * Math.PI) ** 0.7) * rand(0.86, 1.04), a = (62 - t * 40 + rand(-5, 5)) * (Math.PI / 180), ex = 512 + side * Math.sin(a) * L, ey = y - Math.cos(a) * L + 60, w = 13, k = rand() * 0.6 + l * 0.4; s += `<path d="M512 ${y - w} Q${(512 + ex) / 2} ${(y + ey) / 2 - w * 2.4} ${ex} ${Math.max(6, ey)} Q${(512 + ex) / 2} ${(y + ey) / 2 + w} 512 ${y + w}Z" fill="${mixHex([52, 78, 30], [122, 146, 58], k)}"/>`; } c.svg(s); c.stem([[512, 1024], [512, 40]], 15, "#a3a35a"); return c.draw(); },
  async () => { const c = new Card(); await c.leaf(FERN[1]!, 512, 1020, 1000, 0, 1.15, 2.1, { saturation: 1.05 }); return c.draw(); },
  async () => { const c = new Card(); c.stem([[512, 1024], [500, 700], [512, 420]], 16, "#4d5a30"); for (const l of [0.7, 0.95, 1.18]) for (let i = 0; i < 6; i++) { const t = i / 5, side = i % 2 ? 1 : -1; await c.leaf(pick(PALM), 512 + side * rand(10, 70), 960 - t * 480, rand(380, 470), side * (78 - t * 62) + rand(-14, 14), l * rand(0.92, 1.1)); } return c.draw(); },
  async () => { const c = new Card(); await c.leaf(BIG[1]!, 512, 1020, 1000, 0, 1.45, 1.1, { saturation: 1.1 }); return c.draw(); },
  async () => { const c = new Card(); let s = ""; for (let i = 0; i < 150; i++) s += blade(rand(60, 964), rand(260, 940) * (i < 60 ? 0.7 : 1), rand(-230, 230), rand(4, 8), mixHex([52, 74, 26], [136, 158, 70], (i / 150) * 0.6 + rand() * 0.4)); c.svg(s); for (let i = 0; i < 5; i++) await c.leaf(pick(TURF), 100 + i * 205, 1022, rand(200, 330), rand(-6, 6), 1); return c.draw(); },
  async () => { const c = new Card(); let s = ""; for (let i = 0; i < 120; i++) s += blade(rand(60, 964), rand(380, 960) ** 1, rand(-190, 190), rand(3, 7), mixHex([112, 92, 54], [206, 182, 124], rand())); c.svg(s); return c.draw(); },
  // reeds, with a few bulrush heads
  async () => { const c = new Card(); let s = ""; for (let i = 0; i < 46; i++) s += blade(rand(110, 914), rand(560, 1010), rand(-170, 170), rand(8, 15), mixHex([62, 78, 36], [140, 150, 78], rand())); for (let i = 0; i < 6; i++) { const x = 170 + i * 135 + rand(-30, 30), h = rand(780, 960), l = rand(-40, 40); s += `<path d="M${x} 1024 L${x + l} ${SIDE - h}" stroke="#8a8a52" stroke-width="8"/><path d="M${x + l * 0.86} ${SIDE - h + 130} L${x + l} ${SIDE - h + 20}" stroke="#5a3a20" stroke-width="30" stroke-linecap="round"/>`; } c.svg(s); return c.draw(); },
  // ivy: a mat with no stem to speak of, ragged all round
  async () => { const c = new Card(); for (const l of [0.6, 0.85, 1.08]) for (let i = 0; i < 85; i++) { const a = rand(0, 6.28), r = Math.sqrt(rand()) * 420; await c.leaf(pick(IVY), 512 + Math.cos(a) * r, 540 + Math.sin(a) * r * 0.95, rand(100, 165), rand(-60, 60) + (Math.cos(a) * r) / 8, l * rand(0.88, 1.12)); } return c.draw(); },
  async () => { const c = new Card(); let s = ""; const heads: [number, number, number][] = []; for (let i = 0; i < 16; i++) { const x = rand(130, 894), h = rand(420, 900), l = rand(-70, 70); s += blade(x, h, l, 5, "#5d7a35"); heads.push([x + l, SIDE - h, i % HEADS.length]); } for (let i = 0; i < 60; i++) s += blade(rand(90, 934), rand(180, 520), rand(-130, 130), rand(5, 9), mixHex([58, 84, 32], [118, 146, 62], rand())); c.svg(s); for (const [x, y, i] of heads) { const d = rand(105, 150); await c.leaf(HEADS[i]!, x, y + d / 2, d, 0, rand(0.95, 1.1)); } return c.draw(); },
  async () => { const c = new Card(); let s = ""; for (let i = 0; i < 44; i++) { const x = rand(70, 954), h = rand(640, 900), l = rand(-80, 80), k = rand(), hx = x + l, hy = SIDE - h; s += `<path d="M${x} 1024 Q${x + l * 0.2} ${SIDE - h * 0.5} ${hx} ${hy}" stroke="${mixHex([150, 122, 62], [206, 176, 104], k)}" stroke-width="6" fill="none"/>`; for (let j = 0; j < 9; j++) for (const e of [-1, 1]) s += `<ellipse cx="${hx + e * 9 + l * 0.04 * j}" cy="${hy - j * 13}" rx="7" ry="13" transform="rotate(${e * 24} ${hx} ${hy - j * 13})" fill="${mixHex([168, 128, 58], [226, 190, 112], k * 0.6 + rand() * 0.4)}"/>`; for (let j = 0; j < 5; j++) s += `<path d="M${hx} ${hy - 90} l${(j - 2) * 14} -85" stroke="#d8bc7c" stroke-width="2.5"/>`; } for (let i = 0; i < 40; i++) s += blade(rand(60, 964), rand(300, 620), rand(-150, 150), rand(4, 8), mixHex([140, 116, 58], [196, 170, 96], rand())); c.svg(s); return c.draw(); },
];
/** Snow lies in clumps along a branch and fattens it. */
async function snow(png: Buffer) {
  const n = SIDE * SIDE, a = await sharp(png).extractChannel(3).raw().toBuffer(), fat = await sharp(await sharp(png).extractChannel(3).png().toBuffer()).blur(9).greyscale().raw().toBuffer(), rgb = await sharp(png).removeAlpha().raw().toBuffer(), out = Buffer.alloc(n * 4), grid = Array.from({ length: 65 * 65 }, () => rand()), fine = Array.from({ length: 257 * 257 }, () => rand());
  const look = (g: number[], w: number, x: number, y: number) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, at = (p: number, q: number) => g[q * w + p]!; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  for (let i = 0; i < n; i++) { const x = i % SIDE, y = (i / SIDE) | 0, w = look(grid, 65, x / 16.1, y / 16.1) * 0.7 + look(fine, 257, x / 4.1, y / 4.1) * 0.3, lie = fat[i]! < 40 ? 0 : Math.max(0, Math.min(1, (Math.min(fat[i]! / 255, 0.75) - 0.52 + (w - 0.5) * 1.9) * 4)), v = 200 + w * 45; for (let c = 0; c < 3; c++) out[i * 4 + c] = rgb[i * 3 + c]! * (1 - lie) + (v + (c === 2 ? 8 : 0)) * lie; out[i * 4 + 3] = Math.max(a[i]!, lie * 255); }
  return sharp(out, { raw: { width: SIDE, height: SIDE, channels: 4 } }).png().toBuffer();
}
/** Colour runs on under the holes, so the edge of a leaf stays leaf when it's far away. */
async function bleed(png: Buffer) {
  const W = CELL * 4, src = await sharp(png).raw().toBuffer(), n = W * W, done = new Float32Array(n * 3), have = new Float32Array(n);
  for (const r of [0, 3, 12, 40, 160]) { const pre = Buffer.alloc(n * 4); for (let i = 0; i < n; i++) { const a = src[i * 4 + 3]! / 255; for (let c = 0; c < 3; c++) pre[i * 4 + c] = src[i * 4 + c]! * a; pre[i * 4 + 3] = src[i * 4 + 3]!; } const chan = async (c: number) => { const one = Buffer.alloc(n); for (let i = 0; i < n; i++) one[i] = pre[i * 4 + c]!; const s = sharp(one, { raw: { width: W, height: W, channels: 1 } }); return (r ? s.blur(r) : s).extractChannel(0).raw().toBuffer(); }, ch = [await chan(0), await chan(1), await chan(2), await chan(3)]; for (let i = 0; i < n; i++) { const a = ch[3]![i]! / 255, room = (1 - have[i]!) * Math.min(1, a * 3); if (a < 0.02 || room <= 0) continue; for (let c = 0; c < 3; c++) done[i * 3 + c]! += (ch[c]![i]! / a) * room; have[i]! += room; } }
  const out = Buffer.alloc(n * 3), hole = Buffer.alloc(n); let sum = [0, 0, 0], all = 0; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.min(255, have[i]! > 0.01 ? done[i * 3 + c]! / have[i]! : [70, 84, 40][c]!); hole[i] = src[i * 4 + 3]!; if (hole[i]! > 128) { all++; for (let c = 0; c < 3; c++) sum[c]! += (out[i * 3 + c]! / 255) ** 2.2; } }
  return { out, hole, W, mean: sum.map((v) => +(v / all).toFixed(4)) };
}
export async function leaves() {
  const keep = join(RAW, "leaves.json"); if (existsSync("public/tex/leaves_diff.webp") && existsSync("public/tex/leaves_arm.webp") && existsSync(keep)) return JSON.parse(readFileSync(keep, "utf8")) as number[];
  const cells = []; for (const [i, make] of CARDS.entries()) { seed = 11 + i * 97; const M = 14; cells.push({ input: await sharp(await sharp(await make()).resize(CELL - M * 2, CELL - M).png().toBuffer()).toBuffer(), left: (i % 4) * CELL + M, top: Math.floor(i / 4) * CELL + M }); }
  const { out, hole, W, mean } = await bleed(await sharp({ create: { width: CELL * 4, height: CELL * 4, channels: 4, background: "#0000" } }).composite(cells).png().toBuffer());
  await sharp(out, { raw: { width: W, height: W, channels: 3 } }).webp({ quality: 82 }).toFile("public/tex/leaves_diff.webp"); await sharp(hole, { raw: { width: W, height: W, channels: 1 } }).webp({ quality: 80 }).toFile("public/tex/leaves_arm.webp");
  writeFileSync(keep, JSON.stringify(mean)); return mean;
}
if (import.meta.main) { console.log(await leaves()); if (process.argv[2]) { const a = await sharp("public/tex/leaves_arm.webp").greyscale().raw().toBuffer(), W = CELL * 4; await sharp({ create: { width: W, height: W, channels: 3, background: "#9ab" } }).composite([{ input: await sharp("public/tex/leaves_diff.webp").joinChannel(a, { raw: { width: W, height: W, channels: 1 } }).png().toBuffer() }]).jpeg().toFile(process.argv[2]); } }
