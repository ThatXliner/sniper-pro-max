/** What lies on a market stall, set out by hand. Only looked at, and different on every stall. The stall itself is in `yard.ts`: its table is 0.88 high, 2.6 long and runs from z -0.32 to 0.62, with customers at +z. */
import type { Kit, LooseKind } from "../kit";
import { blend, ends, lathe, luck, near, pare, turned, under, uneven, type Luck } from "./hand";
import { LOOSE, loose } from "./loose";
import { noise, placed, stick, type V2, type V3 } from "./mesh";
import { FRUIT, bottle, cat, crock, duck, fruit, potPlant, priceCard, scrap, type Fruit } from "./odds";

const TOP = 0.88, plain = { solid: false, bevel: 0 } as const, KINDS = Object.keys(FRUIT) as Fruit[], BIG: readonly Fruit[] = ["melon", "cabbage"];
const LONG: Partial<Record<Fruit, V2>> = { carrot: [2.5, 6.8], banana: [5.2, 8.2], aubergine: [2.1, 3.6], lemon: [2.1, 2.7], potato: [2.1, 2.4] };
/** A box for fruit, open at the top: slatted, plastic, cardboard or a basket. `h` is the height of its sides. */
function box(g: Kit, l: Luck, w: number, d: number, h: number) {
  const kind = l(), paper = l.one(3) ? l.pick([0xe8e4d8, 0x8a5a9a, 0x4a7ab0]) : 0, wall = (s: "woodLight" | "paint" | "wood", y: number, high: number, tint: number, t = 0.014) => pare(g, () => { for (const e of [-1, 1]) { g.box(s, 0, y, e * (d / 2 - t / 2), w, high, t, { ...plain, tint: near(l, tint, 0.07), roll: l(-0.006, 0.006) }); g.box(s, e * (w / 2 - t / 2), y, 0, t, high, d - t * 2, { ...plain, tint: near(l, tint, 0.07) }); } }, under);
  if (kind < 0.55) { const tint = l.pick([0xf4e0c0, 0xffecd0, 0xd8bc98]), n = h > 0.15 ? 2 : 1; for (let i = 0; i < n; i++) wall("woodLight", (h * i) / n + 0.006, h / n - 0.018, tint); pare(g, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.box("wood", x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03), 0.03, h + 0.012, 0.03, { ...plain, tint }); }, under); }
  else if (kind < 0.75) { const tint = l.pick([0x2f6a4a, 0x2f5a8a, 0x26282c, 0xb8402c]); wall("paint", 0.004, h * 0.4, tint); wall("paint", h * 0.52, h * 0.48, tint, 0.02); }
  else { const tint = l.pick([0xffd8a8, 0xf4c898, 0xffe0b8]); wall("woodLight", 0, h, tint, 0.01); if (l.one(2)) scrap(g, [[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2 - 0.03, h - 0.07, d / 2 + 0.05], [-w / 2 + 0.02, h - 0.075, d / 2 + 0.045]], tint); }
  if (paper) for (const e of [-1, 1]) { const q = l(-0.1, 0.1) * d; scrap(g, [[e * w * 0.46, h * 0.6, q - 0.2], [e * w * 0.46, h * 0.6, q + 0.2], [e * (w / 2 + 0.02), h + 0.02, q + l(0.06, 0.2)], [e * (w / 2 + 0.015), h + 0.03, q - l(0.06, 0.2)]], paper); }
  return paper || (kind < 0.75 && kind > 0.55 ? 0x3a3c3a : 0x7a6448);
}
/** One crate of one kind, heaped and picked over. */
function load(g: Kit, kind: Fruit, l: Luck, w: number, d: number) {
  const F = FRUIT[kind], r = F.r, h = l(0.12, 0.19), lining = box(g, l, w, d, h), [px, pz] = LONG[kind] ?? [2.14, 2.14], ex = r * px, ez = r * pz * 0.9, spots: { at: V3; up: boolean }[] = [], few = l.one(9), hole: V2 = [l.pick([-1, 1]) * w * l(0.1, 0.36), l(0, 0.38) * d], size = few ? 9 : l.one(2) ? l(0.12, 0.22) : 0, s = l(0, 90), y0 = h - r * (BIG.includes(kind) ? 0.25 : 0.2), big = BIG.includes(kind), hx = w / 2 - (big ? r * 1.05 : Math.min(r * px * 0.5, w * 0.24)) - 0.012, hz = d / 2 - (big ? r * 1.3 : Math.min(r * pz * 0.45, d * 0.24)) - 0.012;
  // bottom of the box, and what fills it where nobody sees more than a colour
  const floor = few || size ? 0.02 : y0 - r * 0.4; g.poly("cloth", [[-w / 2 + 0.01, floor, d / 2 - 0.01], [w / 2 - 0.01, floor, d / 2 - 0.01], [w / 2 - 0.01, floor, -d / 2 + 0.01], [-w / 2 + 0.01, floor, -d / 2 + 0.01]], [0, 1, 0], [[0, 0], [w, 0], [w, d], [0, d]], few || size ? lining : blend(F.skin[1], 0x120c08, 0.72), false, false);
  const nz = Math.max(1, Math.round((hz * 2) / ez)), nx = Math.max(1, Math.round((hx * 2) / ex)); for (const up of [false, true]) for (let j = 0; j <= nz - (up ? 1 : 0); j++) for (let i = 0; i <= nx; i++) { const x = nx ? -hx + (hx * 2 * (i + (up !== (j % 2 === 1) ? 0.5 : 0))) / nx : 0, z = -hz + (hz * 2 * (j + (up ? 0.5 : 0))) / nz, off = Math.hypot(x - hole[0], z - hole[1]); if (x > hx + 0.01 || off < size * (up ? 1.1 : 0.8) || (up && (BIG.includes(kind) ? l.one(2) : noise(x * 7 + s, z * 7) < 0.42 + (z / d) * 0.25))) continue; const j2 = r * 0.16; spots.push({ at: [x + l(-j2, j2), y0 + (up ? r * F.tall * 1.45 : 0) + l(-0.12, 0.12) * r, z + l(-j2, j2)], up }); }
  if (few) for (let i = 0, n = l.pick([2, 3, 4]); i < n; i++) spots.push({ at: [l(-hx, hx), 0.02 + r * 0.8, -hz + (hz * 2 * (i + 0.5)) / n], up: true });
  const ripe = l(0.3, 0.7), way = l(-0.2, 0.2), rot = l.one(3) ? Math.floor(l(0, spots.length)) : -1, bite = l.one(9) ? Math.floor(l(0, spots.length)) : -1, stray = l.one(7) ? Math.floor(l(0, spots.length)) : -1, other = l.pick(KINDS.filter((q) => q !== kind && !BIG.includes(q)));
  const over = spots.filter((q) => q.up); const on = (at: V3) => over.filter((q) => Math.hypot((q.at[0] - at[0]) / ex, (q.at[2] - at[2]) / ez) < 0.95).length; spots.forEach(({ at, up }, i) => { const n = few || up || at[2] > hz - ez * 0.5 ? 0 : on(at); if (n < 4) fruit(g, i === stray ? other : kind, at, l, { ripe: Math.min(1, Math.max(0, ripe + l(-0.28, 0.28))), bad: i === rot, bitten: i === bite && ["apple", "pear", "tomato"].includes(kind), whole: few, deep: n > 1, yaw: LONG[kind] ? way + l(-0.25, 0.25) + (l.one(2) ? Math.PI : 0) : undefined }); });
  return { h, y: h + r };
}
function greengrocer(g: Kit, l: Luck) {
  const bag = [...KINDS], kinds: Fruit[] = []; for (let i = 0; i < 4; i++) kinds.push(bag.splice(Math.floor(l(0, bag.length)), 1)[0]!); let wide = 0; const daft = l.one(20) ? Math.floor(l(0, 4)) : -1, sizes = kinds.map(() => l(0.52, 0.62)), sum = sizes.reduce((a, b) => a + b, 0) + 0.12;
  kinds.forEach((kind, i) => { const w = sizes[i]!, x = -sum / 2 + wide + w / 2; wide += w + 0.04; placed(g, [x, TOP + 0.012, 0.17 + l(-0.03, 0.03)], l(-0.05, 0.05), () => { const d = l(0.6, 0.72), { h, y } = load(g, kind, l, w, d); if (!l.one(6)) priceCard(g, [l(-0.12, 0.12), h, l.one(2) ? d * 0.34 : -d * 0.2], l(-0.25, 0.25), l, l(0.1, 0.18)); if (i === daft) duck(g, [l(-0.1, 0.1), y - 0.01, 0.06], l(-0.6, 0.6), 1.3); }, { pitch: 0.12 }); });
  if (l.one(2)) { const k = l.pick(kinds.filter((q) => !BIG.includes(q))) ?? "apple", r = FRUIT[k].r; fruit(g, k, [l(-1.1, 1.1), r * 0.8, l(0.75, 1.15)], l, { whole: true, bad: l.one(3), ripe: l(0.5, 1) }); }
  if (l.one(2)) scales(g, l);
}
/** A dial with a pan hung under it. */
function scales(g: Kit, l: Luck) { const x = l.pick([-0.98, 0.98]) + l(-0.08, 0.08), z = -0.6, y = 1.95; stick(g, "rubber", [x, 2.55, z], [x, y + 0.1, z], 0.012, 0.012, 0x3a3a3a); g.cyl("paint", x, y, z - 0.03, 0.1, 0.1, 0.06, 12, { solid: false, pitch: Math.PI / 2, tint: 0xb8342a }); g.cyl("paint", x, y, z + 0.032, 0.084, 0.084, 0.012, 12, { solid: false, pitch: Math.PI / 2, tint: 0xf4f0e4 }); stick(g, "paint", [x, y, z + 0.058], [x + 0.055, y + 0.03, z + 0.058], 0.01, 0.01, 0x1a1a1a); const Y = y - 0.42; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; stick(g, "rubber", [x, y - 0.09, z], [x + Math.cos(a) * 0.15, Y + 0.04, z + Math.sin(a) * 0.15], 0.006, 0.006, 0x55565a); } lathe(g, "paint", [x, Y, z], [[0, 0], [0.1, 0.005], [0.16, 0.045], [0.155, 0.05], [0, 0.012]], { seg: 10, tint: 0xa8acb0 }); if (l.one(2)) fruit(g, "orange", [x + 0.03, Y + 0.075, z], l, { whole: true }); }

/** Glazed clay, in pieces of its own colour. */
const CLAY: LooseKind = { ...LOOSE.pot, bits: [{ n: 9, size: 0.07, cloth: true }, { n: 12, size: 0.02 }], dust: { n: 5, hex: 0xd8c4a8 }, off: ["pot_smash", 0.9, 1.1] };
/** One that smashes when it's shot. */
const pot = (g: Kit, ...o: Parameters<typeof crock> extends [Kit, ...infer R] ? R : never) => loose(g, CLAY, (q) => crock(q, ...o));
function potter(g: Kit, l: Luck) {
  const shop = l.pick([undefined, undefined, 0xb8613a, 0x4a7a8a]), tint = () => (shop && !l.one(4) ? shop : undefined); for (let i = 0; i < 4; i++) { const x = -0.96 + i * 0.64, kind = l(), at = (u: number, z: number): V3 => [x + u + l(-0.03, 0.03), TOP, z + l(-0.03, 0.03)];
    if (kind < 0.28) for (const z of [-0.12, 0.36]) for (const u of z < 0 ? [0] : [-0.14, 0.14]) pot(g, l.pick(z < 0 ? ["jar", "vase", "jug"] : ["bowl", "jar", "jug", "vase"]), at(u, z), z < 0 ? l(0.14, 0.18) : l(0.075, 0.11), z < 0 ? l(0.3, 0.44) : l(0.12, 0.24), l, { tint: tint() });
    else if (kind < 0.5) { let y = TOP; const p = at(-0.02, 0.32), n = l.pick([2, 3, 4]), hex = tint() ?? l.pick([0xe8dcc4, 0x4a7a8a, 0xb8613a]); loose(g, CLAY, (g) => { for (let j = 0; j < n; j++) { const h = l(0.025, 0.055); crock(g, "plates", [p[0] + l(-0.008, 0.008), y, p[2]], 0.15 - j * 0.017, h, l, { tint: hex }); y += h * 0.9; } crock(g, "bowl", [p[0], y, p[2]], 0.095, 0.08, l, { tint: hex }); }); pot(g, "vase", at(0.05, -0.1), 0.13, l(0.34, 0.46), l, { tint: tint() }); }
    else if (kind < 0.68) for (let j = 0; j < 6; j++) { if (l.one(5)) continue; pot(g, l.pick(["bowl", "jug", "jar"]), at(-0.18 + (j % 3) * 0.18, j < 3 ? 0.06 : 0.4), 0.068, l(0.09, 0.15), l, { tint: tint() }); }
    else if (kind < 0.84) { pot(g, l.pick(["jar", "vase"]), at(0, 0.02), l(0.19, 0.23), l(0.42, 0.55), l, { tint: tint(), seg: 11 }); if (!l.one(3)) pot(g, "bowl", at(l(-0.1, 0.1), 0.44), 0.09, 0.09, l, { tint: tint() }); }
    else { potPlant(g, at(-0.06, 0.05), l, 0.13, l(0.25, 0.4)); pot(g, "jug", at(0.12, 0.42), 0.075, 0.16, l, { tint: tint(), over: l.one(2) }); } if (!l.one(3)) priceCard(g, [x + l(-0.2, 0.2), TOP, 0.56], l(-0.3, 0.3), l, l(0.02, 0.08)); }
  // you break it, you've bought it
  if (l.one(8)) { const x = l(-0.9, 0.9), z = l(0.85, 1.05), hex = l.pick([0xb8613a, 0x4a7a8a, 0xe8dcc4]); for (let i = 0; i < 6; i++) { const a = i * 2.4, q = 0.05 + i * 0.03, e = turned([x + Math.cos(a) * q, 0.02, z + Math.sin(a) * q], a, l(-0.5, 0.5)).put; scrap(g, [e([-0.04, 0, -0.03]), e([0.05, 0, -0.02]), e([0.01, 0.015, 0.05])], near(l, hex, 0.12)); } }
}

const CLOTHS = [0xa83a3a, 0x3a5a8a, 0xd8a83a, 0x4a7a5a, 0xe8dcc8, 0x7a4a7a, 0xc87848, 0x2f3a4a, 0x8fa8a0];
function draper(g: Kit, l: Luck) {
  const nap = l.one(12) ? Math.floor(l(0, 4)) : -1, hang = l.one(2) ? Math.floor(l(0, 4)) : -1; for (let i = 0; i < 4; i++) {
    const x = -0.96 + i * 0.64, kind = i === nap ? 0 : l(); let y = TOP + 0.002;
    if (kind < 0.6) { const n = i === nap ? 3 : l.pick([2, 3, 4, 5, 6]), w = l(0.44, 0.54), same = l.one(3) ? l.pick(CLOTHS) : 0; for (let j = 0; j < n; j++) { const h = l(0.045, 0.085), hex = near(l, same || l.pick(CLOTHS), 0.1), yaw = l(-0.07, 0.07), W = w * l(0.93, 1.03), z = 0.14 + l(-0.02, 0.02); pare(g, () => { g.box("cloth", x, y, z, W, h, 0.58, { solid: false, bevel: 0.018, yaw, tint: hex }); if (l.one(3)) { const c = l.pick(CLOTHS); for (const u of [0.13, 0.17]) g.box("cloth", x + u, y - 0.004, z, 0.018, h + 0.01, 0.594, { ...plain, yaw, tint: c }); } }, j < n - 1 ? ends : under); y += h + 0.002; } if (i === nap) cat(g, [x, y - 0.012, 0.16], l(-0.6, 0.6), l); }
    else { const n = kind < 0.85 ? 3 : 1; for (let j = 0; j < n + (n > 1 ? 2 : 0); j++) { const up = j >= n, r = 0.075, hex = near(l, l.pick(CLOTHS), 0.1), c = l.one(3) ? l.pick(CLOTHS) : hex, u = (j - (up ? n + 0.5 : (n - 1) / 2)) * 0.165; lathe(g, "cloth", [x + u, TOP + r + (up ? 0.13 : 0), 0.14 - 0.33 + l(-0.03, 0.03)], [[0, 0.02], [r * 0.4, 0], [r, 0.01], [r, 0.16], [r, 0.22], [r, 0.65], [r * 0.4, 0.66], [0, 0.63]], { seg: 8, pitch: Math.PI / 2, dent: uneven(l, 0.03), tint: (_, q) => { const v = q === 0 || q === 7 ? 0xd8c8a8 : q === 3 ? c : hex; return [((v >> 16) / 255) ** 2.2, (((v >> 8) & 255) / 255) ** 2.2, ((v & 255) / 255) ** 2.2]; } }); } }
    if (i === hang) { const hex = near(l, l.pick(CLOTHS.slice(0, 4)), 0.1), w = l(0.2, 0.27), low = l(0.32, 0.55), Y = y + 0.012, P: V2[] = [[0.5, 0], [0.49, 0.62], [Y - low < 0.4 ? low : Y - (Y - low) * 0.5, 0.67], [low, 0.665]]; if (kind < 0.6) { P[0] = [Y, 0.05]; P[1] = [Y - 0.004, 0.5]; for (let q = 0; q < 3; q++) { const [a, b] = [P[q]!, P[q + 1]!], s = q * 0.02; scrap(g, [[x - w, a[0], a[1]], [x + w - s, a[0], a[1]], [x + w - s - 0.02, b[0], b[1]], [x - w + 0.01, b[0], b[1]]], q % 2 ? hex : blend(hex, 0xffffff, 0.06)); } } }
    if (l.one(3)) priceCard(g, [x + l(-0.15, 0.15), y - 0.02, 0.3], l(-0.3, 0.3), l, 0.03);
  }
}
/** Sets out a stall in its own coordinates. */
export function setOut(g: Kit, wares: "fruit" | "pots" | "cloth" | "none") {
  const l = luck([0, 1, 0], 11); if (wares === "fruit") greengrocer(g, l); else if (wares === "pots") potter(g, l); else if (wares === "cloth") draper(g, l);
  else { if (l.one(2)) bottle(g, [l(-1, 1), TOP, l(-0.1, 0.4)], l, l.one(2)); if (l.one(3)) crock(g, "bowl", [l(-1, 1), TOP, 0.2], 0.1, 0.08, l); if (l.one(2)) placed(g, [l(-0.8, 0.8), TOP + 0.004, 0.12], l(-0.4, 0.4), () => { box(g, l, 0.56, 0.66, 0.16); }); }
}
