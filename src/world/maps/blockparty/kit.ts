import { billows, lathe } from "../../parts/hand";
import { LOOSE, loose } from "../../parts/loose";
import type { Kit } from "../../kit";
import { flatRoof, skin as wrap } from "../../parts/buildings";
import { CREAM, on, opposite, paint, spot, step, STONE, yawOf, type Dir, type Face, type Paint, type Rect, type V3 } from "../../parts/forms";
import type { Gap } from "../../parts/forms";
import { mural, sizeOf, weather, type MuralId, type Weather } from "../../parts/wear";
import { limb, skin, type V2 } from "../../parts/mesh";
import { Plan } from "../../parts/plan";
import { batch, rgb } from "../../parts/mesh";
import { letters, shade, textWidth } from "../../steelwork";
import { CAP, ROW, TOP, TYPE } from "./type";
import { ghost, later } from "./layers";
import { roofed, unit, type Roof } from "./roofs";
import { against } from "../../parts/drinks";
import { piece, SHOP, WHOLE } from "./pieces";
import { farShop, shopWindow } from "./displays";
import { glazed, plainGlass } from "./glass";

export const plan = new Plan("turn");
/** Height of the railway's deck, and of its platforms, level with the floor of a train. */
export const DECK = 7, PLAT = 8.1;
/** Where the blocks stop and the pavement is. */
export const KERB = 0.12;

const dull = { solid: false, bevel: 0 } as const;
/** bands: strips of glass. piers: glass between uprights. brick: sash windows. loft: big factory grids. arch: round heads on the top storey and square ones below. */
export type Skin = "bands" | "piers" | "brick" | "loft" | "arch";
export interface Tower {
  x0: number; x1: number; z0: number; z1: number; y0?: number; high: number; skin: Skin; wall: Paint; trim?: Paint; glass?: number; /** sides with shops along the pavement */ shops?: Dir[]; /** sides nobody sees */ blind?: Dir[];
  gaps?: [Dir, number, number][]; bare?: Dir[]; holes?: Rect[]; floor?: Paint; /** leave the roof for whoever calls */ roof?: boolean; /** what people have left up there */ up?: Roof; storey?: number; /** nothing in the middle of the roof */ plant?: false; /** shops too far off to read, and walls too far off to scribble on */ names?: false; /** more or less of what weather does */ wear?: Weather; /** a painting on the `plain` stretch, at this height */ mural?: { id: MuralId; y: number; wide: number }; /** part of a side with no windows: side, from, to */ plain?: [Dir, number, number][];
  /** a ground floor people go into, this high, with ways in: side, where, how wide, how tall */ hollow?: Hollow;
}
export interface Hollow { high: number; doors: [side: Dir, at: number, w: number, h?: number][]; inner: Paint; floor: Paint; ceiling?: Paint }
export const THICK = 0.35, TALL = 2.6;
export const ALL: Dir[] = ["x-", "x+", "z-", "z+"], NAMES = ["KIMONO", "GOOD HATS", "TIN PAN", "ALL NIGHT", "HOT SOUP", "MR FISH", "CORN DOG", "OLD GOLD", "NEW SHOES", "PIE FACE", "FERNS", "HAIR"];
let sign = 0, far = 0;
/** The first shop gets the first name again, or they'd all change hands each time the map is built. */
export const renamed = () => { sign = 0; far = 0; };
/** A flat patch on a wall, `o` out from it: what glass, sash bars and paint are from across a street, for two triangles. */
export function sheet(f: Face, surf: Paint["surf"], u: number, y: number, o: number, w: number, h: number, tint = 0xffffff, proud = 0) {
  const ring = [spot(f, u - w / 2, y, o), spot(f, u + w / 2, y, o), spot(f, u + w / 2, y + h, o), spot(f, u - w / 2, y + h, o)], [nx, nz] = step(f.side), n: V3 = [nx, 0, nz], uv: [number, number][] = [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]], round = facing(ring, n);
  f.k.poly(surf, round ? ring : ring.reverse(), n, round ? uv : uv.reverse(), tint, false);
  if (proud) { const { pos } = f.k.batches.get(surf)!; for (let i = pos.length - 12; i < pos.length; i += 3) { pos[i]! += nx * proud; pos[i + 2]! += nz * proud; } }
}
/** Downtown by the storey: windows are bands and strips, so ten floors cost what one furnished room does. Solid, with a roof to stand on. */
export function tower(k: Kit, t: Tower) {
  const { x0, x1, z0, z1, high, wall } = t, y0 = t.y0 ?? 0, trim = t.trim ?? paint("limewash", STONE), glass = t.glass ?? 0x90a8b8, H = t.storey ?? 3.4, shop = t.shops?.length ? 4.2 : 0.6, top = y0 + high, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  if (t.hollow) shell(k, t, t.hollow, top - 0.26); else { const whole = () => k.slab(wall.surf, x0, x1, y0 - 0.2, top - 0.26, z0, z1, { bevel: 0, tint: wall.tint }); if (t.names === false || !t.shops?.length) whole(); else { ghost(k, whole); later(k, () => { for (const side of ALL) { const X = side[0] === "x", f: Face = { k, side, at: { "x-": x0, "x+": x1, "z-": z0, "z+": z1 }[side] }, [a, b] = X ? [z0, z1] : [x0, x1], from = t.shops!.includes(side) ? y0 + 2.78 : y0 - 0.2; sheet(f, wall.surf, (a + b) / 2, from, 0, b - a, top - 0.26 - from, wall.tint); } }); } } const n = Math.floor((high - shop - 0.8) / H + 0.35), rise = (high - shop - 0.8) / Math.max(1, n);
  for (const side of ALL) {
    if (t.blind?.includes(side)) continue; const X = side[0] === "x", f: Face = { k, side, at: { "x-": x0, "x+": x1, "z-": z0, "z+": z1 }[side] }, [a, b] = X ? [z0, z1] : [x0, x1], L = b - a, mid = (a + b) / 2, bays = Math.max(2, Math.round(L / (t.skin === "brick" ? 2.6 : t.skin === "arch" ? 2.9 : t.skin === "loft" ? 4.2 : 3.4))), w = L / bays, gaps: Gap[] = [], ways = (t.hollow?.doors ?? []).filter((d) => d[0] === side); for (const [, at, w, h = TALL] of ways) gaps.push({ at, w: w + 0.4, lo: y0, hi: y0 + KERB + h + 0.3, door: true });
    if (n && t.skin === "piers") { gaps.push({ at: mid, w: L, lo: y0 + shop - 0.6, hi: top, shut: true }); ghost(k, () => on(f, "pane", mid, y0 + shop, 0.04, L - 1, high - shop - 0.8, 0.08, { ...dull, tint: glass })); later(k, () => { for (let i = 0; i < n; i++) for (let j = 0; j < bays; j++) glazed(f, "band", a + w * (j + 0.5), y0 + shop + rise * i + (i ? 0.38 : 0.18), 0.06, w - 0.46, rise - (i ? 0.86 : 0.66)); }); for (let i = 0; i <= bays; i++) on(f, wall.surf, Math.max(a + 0.35, Math.min(b - 0.35, a + w * i)), y0 + shop, 0.17, i % bays ? 0.5 : 0.7, high - shop - 0.5, 0.34, { ...dull, tint: wall.tint }); for (let i = 0; i <= n; i++) on(f, trim.surf, mid, y0 + shop + rise * i - 0.5, 0.09, L - 0.2, i && i < n ? 0.9 : 0.7, 0.16, { ...dull, tint: trim.tint, draw: i === n || i === 0 && shop < 1 ? { max: [0, 0.035, 0] } : undefined }); }
    else if (t.skin === "bands") for (let i = 0; i < n; i++) { const y = y0 + shop + rise * i + 0.9; gaps.push({ at: mid, w: L - 0.4, lo: y - 0.2, hi: y + rise - 1.45, shut: true }); ghost(k, () => on(f, "pane", mid, y, 0.05, L - 0.6, rise - 1.5, 0.1, { ...dull, tint: glass })); later(k, () => { for (let j = 0; j < bays; j++) glazed(f, "band", mid + ((L - 0.6) / bays) * (j - (bays - 1) / 2), y, 0.08, (L - 0.6) / bays, rise - 1.5); }); on(f, trim.surf, mid, y - 0.16, 0.12, L + 0.16, 0.16, 0.24, { ...dull, tint: trim.tint }); ghost(k, () => { for (let j = 1; j < bays; j++) sheet(f, "enamel", a + w * j, y, 0.14, 0.12, rise - 1.5, 0x3a4044); }); }
    else if (t.skin === "loft") for (let i = 0; i < n; i++) for (let j = 0; j < bays; j++) { const u = a + w * (j + 0.5), y = y0 + shop + rise * i + 0.7, h = rise - 1.15, W = w - 1.1; if (t.plain?.some(([s, p, q]) => s === side && u > p && u < q)) continue; gaps.push({ at: u, w: W + 0.3, lo: y - 0.2, hi: y + h + 0.35, shut: true }); ghost(k, () => { sheet(f, k.rand() < 0.07 ? "winDim" : "pane", u, y, 0.03, W, h); const m = t.names === false ? 2 : 4; for (let q = 0; q <= m; q++) sheet(f, "enamel", u - W / 2 + (W * q) / m, y, 0.06, q % m ? 0.05 : 0.1, h, 0x2f4a44); for (const q of m < 4 ? [0.5] : [0.36, 0.7]) sheet(f, "enamel", u, y + h * q, 0.06, W, 0.05, 0x2f4a44); }); later(k, () => glazed(f, "loft", u, y, 0.04, W, h)); sheet(f, trim.surf, u, y + h, 0.06, W + 0.3, 0.3, trim.tint); if (!j) on(f, trim.surf, mid, y - 0.16, 0.08, L + 0.06, 0.16, 0.16, { ...dull, tint: trim.tint }); if (!i) on(f, wall.surf, Math.max(a + 0.35, a + w * j), y0 + shop, 0.09, 0.62, high - shop - 0.6, 0.18, { ...dull, tint: wall.tint }); }
    else if (t.skin === "arch") for (let i = 0; i < n; i++) for (let j = 0; j < bays; j++) { const u = a + w * (j + 0.5), y = y0 + shop + rise * i + 0.7, last = i === n - 1, h = rise - (last ? 0.9 : 1.2); if (t.plain?.some(([s, p, q]) => s === side && u > p && u < q)) continue; gaps.push({ at: u, w: 1.9, lo: y - 0.3, hi: y + h + 0.3, shut: true }); if (last) { lancet(f, trim.surf, u, y, 0.03, 1.8, h + 0.2, trim.tint); ghost(k, () => lancet(f, "pane", u, y, 0.06, 1.4, h, 0xffffff)); later(k, () => plainGlass(f, [[u - 0.7, y], [u + 0.7, y], ...Array.from({ length: 9 }, (_, q): V2 => [u + Math.cos((q / 8) * Math.PI) * 0.7, y + h - 0.7 + Math.sin((q / 8) * Math.PI) * 0.7])], 0.06)); } else { sheet(f, trim.surf, u, y, 0.03, 1.8, h + 0.24, trim.tint); ghost(k, () => sheet(f, k.rand() < 0.08 ? "winDim" : "pane", u, y, 0.06, 1.4, h)); later(k, () => glazed(f, "sash", u, y, 0.06, 1.4, h)); } const bars = () => { sheet(f, "enamel", u, y, 0.09, 0.08, h - 0.05, CREAM); sheet(f, "enamel", u, y + h * 0.5, 0.09, 1.4, 0.08, CREAM); }; if (last) bars(); else ghost(k, bars); if (!j) on(f, trim.surf, mid, y - 0.26, 0.11, L + 0.12, 0.26, 0.22, { ...dull, tint: trim.tint }); }
    else for (let i = 0; i < n; i++) for (let j = 0; j < bays; j++) { const u = a + w * (j + 0.5), y = y0 + shop + rise * i + 0.8, h = rise - 1.4, on1 = k.rand() < 0.08; if (t.plain?.some(([s, p, q]) => s === side && u > p && u < q)) continue; gaps.push({ at: u, w: 1.6, lo: y - 0.2, hi: y + h + 0.3, shut: true }); ghost(k, () => { sheet(f, on1 ? "winDim" : "pane", u, y, 0.03, 1.3, h); sheet(f, "enamel", u, y + h / 2, 0.06, 1.3, 0.08, CREAM); if (t.names !== false) for (const e of [-0.61, 0.61]) sheet(f, "enamel", u + e, y, 0.06, 0.08, h, CREAM); }); later(k, () => glazed(f, "sash", u, y, 0.04, 1.3, h)); sheet(f, trim.surf, u, y + h, 0.06, 1.7, 0.26, trim.tint); if (!j) on(f, trim.surf, mid, y - 0.16, 0.1, L + 0.1, 0.16, 0.2, { ...dull, tint: trim.tint }); }
    // somebody working late
    if (t.skin === "bands" || t.skin === "piers") ghost(k, () => { for (let i = 0; i < n * 0.4; i++) { const j = Math.floor(k.rand(0, bays)), q = Math.floor(k.rand(0, n)); sheet(f, "winDim", a + w * (j + 0.5), y0 + shop + rise * q + (t.skin === "piers" ? 0.45 : 0.95), 0.12, w - 0.7, rise - (t.skin === "piers" ? 1 : 1.6)); /* the blind half down */ const W2 = w - 0.7, H2 = rise - (t.skin === "piers" ? 1 : 1.6), lo = y0 + shop + rise * q + (t.skin === "piers" ? 0.45 : 0.95); sheet(f, "cloth", a + w * (j + 0.5), lo + H2 * 0.45, 0.13, W2, H2 * 0.55, 0xf0dcb8); } });
    on(f, trim.surf, mid, top - 0.55, 0.2, L + 0.4, 0.4, 0.4, { ...dull, tint: trim.tint }); if (t.shops?.includes(side)) shops(f, a, b, y0, trim, t.names, ways, !t.hollow); else { let from = a - 0.02; for (const [at, w] of [...ways.map(([, at, w]) => [at, w] as const), [b + 1.02, 2] as const].sort((p, q) => p[0] - q[0])) { const to = at - w / 2; if (to - from > 0.1) on(f, "blocks", (from + to) / 2, y0, 0.02, to - from, 0.8, 0.1, { ...dull, tint: 0xc8c0b8, draw: X ? (side === "x+" ? { max: [0.018, 0, 0] } : { min: [-0.018, 0, 0] }) : (side === "z+" ? { max: [0, 0, 0.018] } : { min: [0, 0, -0.018] }) }); from = at + w / 2; } }
    // the shops keep their fronts clean, and nobody bothers about the rest
    if (t.names === false) continue; const front = !!t.shops?.includes(side); let art: Rect | undefined; if (front) gaps.push({ at: mid, w: L, lo: y0, hi: y0 + 4.3 }); for (const [d, p, q] of t.plain ?? []) if (d === side && t.mural) { const [mw, mh] = sizeOf(t.mural.id, t.mural.wide), u = (p + q) / 2, y = t.mural.y; mural(f, t.mural.id, u, y, { wide: mw }); art = [u - mw / 2, u + mw / 2, y - mh / 2, y + mh / 2]; }
    weather(f, { from: a + 0.05, to: b - 0.05, y0: front ? y0 + 4.25 : y0, y1: top - 0.56, foot: front ? 0 : 0.8, wall, gaps, art, above: y0 > 1 ? 1 : 2.1, bars: 0, grime: y0 > 1 ? 0.2 : 0.7, streaks: 0.6, cracks: 0.5, brick: 0.35, fade: 0.4, coat: 0, tags: y0 > 1 ? 0 : front ? 0.12 : 0.6, pipes: front || y0 > 1 ? 0 : 0.45, clutter: front || y0 > 1 ? 0 : 0.12, ...t.wear });
  }
  if (t.roof === false) return; roofed(k, () => flatRoof(k, { x0, x1, z0, z1, y: top, wall, coping: trim, edge: "parapet", high: 0.9, gaps: t.gaps, bare: t.bare, holes: t.holes, floor: t.floor ?? paint("tarRoof") }), () => top, t.up);
  // plant on the roof, out in the middle where it's cover
  if (t.plant !== false && W > 9 && D > 9) { unit(k, cx - W * 0.2, top, cz + D * 0.18, 2.6, 1.5, 1.7, 0xd8dcd8); k.box("zinc", cx - W * 0.2, top + 1.5, cz + D * 0.18, 1.8, 0.12, 1.1, { tint: 0x5a6468 }); unit(k, cx + W * 0.2, top, cz - D * 0.2, 1.6, 1.1, 2.6, 0xc8d0cc); k.cyl("zinc", cx + W * 0.24, top, cz + D * 0.26, 0.5, 0.5, 1.7, 12); k.cyl("zinc", cx + W * 0.24, top + 1.7, cz + D * 0.26, 0.75, 0.2, 0.4, 12); }
}
/** Walls, a floor and a ceiling where the ground floor was, and the rest of the tower on top. */
function shell(k: Kit, { x0, x1, z0, z1, y0 = 0, wall }: Tower, h: Hollow, top: number) {
  const T = THICK, Y = y0 + h.high, floor = y0 + KERB; if (top - Y > 0.05) k.slab(wall.surf, x0, x1, Y, top, z0, z1, { bevel: 0, tint: wall.tint });
  for (const side of ALL) {
    const X = side[0] === "x", s = side[1] === "+" ? 1 : -1, at = { "x-": x0, "x+": x1, "z-": z0, "z+": z1 }[side], [a, b] = X ? [z0 + T, z1 - T] : [x0, x1], ways = h.doors.filter((d) => d[0] === side); k.wall(wall.surf, X ? "z" : "x", at - (s * T) / 2, a, b, y0 - 0.2, Y, T, ways.map(([, at, w, h = TALL]) => ({ at, w, h: h + KERB, sill: 0.2 })), { tint: wall.tint });
    wrap(k, h.inner, X ? "z" : "x", at - s * (T + 0.02), X ? a : x0 + T, X ? b : x1 - T, floor, Y, 0.04, ways.map(([, at, w, h = TALL]) => ({ at, w, lo: floor, hi: floor + h })));
    for (const [, u, w, h = TALL] of ways) for (const f of [{ k, side, at }, { k, side: opposite(side), at: at - s * (T + 0.04) }]) { for (const e of [-1, 1]) on(f, "limewash", u + e * (w / 2 + 0.08), floor - 0.1, 0.02, 0.16, h + 0.1, 0.1, { ...dull, tint: STONE }); on(f, "limewash", u, floor + h, 0.02, w + 0.32, 0.2, 0.1, { ...dull, tint: STONE }); }
  }
  k.slab(h.floor.surf, x0 + 0.02, x1 - 0.02, y0 - 0.3, floor + 0.012, z0 + 0.02, z1 - 0.02, { bevel: 0, tint: h.floor.tint }); const c = h.ceiling ?? paint("limewash", 0xf0e8dc); k.slab(c.surf, x0 + T, x1 - T, Y - 0.04, Y, z0 + T, z1 - T, { ...dull, tint: c.tint, draw: { max: [0, -0.03, 0] } });
}
/** Shopfronts along a pavement: glass, a board with a name on it, an awning over some. */
export function shops(f: Face, a: number, b: number, y: number, trim: Paint, names = true, ways: Hollow["doors"] = [], deep = false) {
  const { k } = f, n = Math.max(1, Math.round((b - a) / 5.4)), w = (b - a) / n, [ox, oz] = step(f.side); on(f, trim.surf, (a + b) / 2, y + 3.75, 0.16, b - a + 0.3, 0.4, 0.32, { ...dull, tint: trim.tint });
  for (let i = 0; i <= n; i++) { const p = Math.max(a + 0.2, Math.min(b - 0.2, a + w * i)); on(f, trim.surf, p, y, 0.12, 0.42, 3.75, 0.24, { ...dull, tint: trim.tint }); if (deep && names) later(k, () => sheet(f, trim.surf, p, y, 0.01, 0.66, 2.8, trim.tint)); }
  for (let i = 0; i < n; i++) {
    const u = a + w * (i + 0.5), g = w - 0.5, tint = k.pick([0x2f5a4a, 0x7a2f34, 0x2f4a6a, 0xb8862a, 0x3a3a40, 0x8a4a2a]), lit = k.rand() < 0.35 && names, way = ways.find((d) => Math.abs(d[1] - u) < w / 2); if (way) { for (const e of [-1, 1]) { const p = u + e * (g / 2), q = way[1] + e * (way[2] / 2 + 0.16), W = Math.abs(p - q); sheet(f, "winDim", (p + q) / 2, y + 0.6, 0.045, W, 2.2); on(f, "enamel", (p + q) / 2, y, 0.06, W, 0.6, 0.12, { ...dull, tint }); } sheet(f, "enamel", u, y + 2.8, 0.1, g, 0.16, tint); } else { const old = () => { sheet(f, lit ? "winDim" : "pane", u - g * 0.14, y + 0.6, 0.045, g * 0.72, 2.2); if (lit) { for (const h of [1.25, 1.9]) sheet(f, "wood", u - g * 0.14, y + h, 0.06, g * 0.68, 0.06, 0x8a6850); for (let q = 0; q < 9; q++) { const s = k.rand(0.16, 0.4); sheet(f, "cloth", u - g * 0.14 + (q / 8 - 0.5) * g * 0.6, y + [0.6, 1.31, 1.96][q % 3]!, 0.055, s, k.rand(0.2, 0.5), k.pick([0x5a4038, 0x7a5a40, 0x3a4a50, 0x8a4a3a, 0x9a8468])); } sheet(f, "cloth", u - g * 0.14, y + 2.62, 0.07, g * 0.7, 0.18, 0xf0dcb8); } }; ghost(k, old); sheet(f, "enamel", u, y + 2.8, 0.1, g, 0.16, tint); const riser = () => on(f, "enamel", u, y, 0.06, g, 0.6, 0.12, { ...dull, tint }), door = () => { sheet(f, "enamel", u + g * 0.33, y, 0.13, 1.15, 2.8, shade(tint, 0.7)); sheet(f, "pane", u + g * 0.33, y + 0.5, 0.16, 0.8, 1.9); sheet(f, "enamel", u - g * 0.14, y + 0.6, 0.09, 0.08, 2.2, tint); }; if (names) { ghost(k, () => { riser(); door(); }); const which = NAMES[sign % NAMES.length]!, seed = sign; later(k, () => { sheet(f, "enamel", u - g * 0.14, y, 0.1, g * 0.72, 0.6, tint); shopWindow(f, which, u, y, g, tint, deep, seed); }); } else { ghost(k, () => { riser(); door(); }); const seed = far++; later(k, () => farShop(f, u, y, g, tint, seed)); } }
    on(f, "paint", u, y + 2.96, 0.09, g, 0.72, 0.1, { ...dull, tint }); if (names) name(f, NAMES[sign++ % NAMES.length]!, u, y + 3.17, 0.3);
    if (k.rand() < 0.6) { const c = k.pick([0xc83a2e, 0x2f6f8f, 0x3f7a4a, 0xd89a2e]), P = (d: number, h: number, o: number): V3 => (f.side[0] === "x" ? [f.at + ox * o, y + h, u + d] : [u + d, y + h, f.at + oz * o]), nn: V3 = [ox * 0.35, 0.94, oz * 0.35], stripe = (m: number) => { for (let q = 0; q < m; q++) { const l = -g / 2 + (g * q) / m, r = l + g / m, ring = [P(l, 2.95, 0.12), P(r, 2.95, 0.12), P(r, 2.45, 1.5), P(l, 2.45, 1.5)], t = q % 2 ? 0xf2e8d4 : c, uv: [number, number][] = [[l, 0], [r, 0], [r, 1.5], [l, 1.5]]; for (const up of [1, -1]) k.poly("cloth", up > 0 === facing(ring, nn) ? ring : [...ring].reverse(), nn.map((v) => v * up) as V3, uv, t, false, up > 0); } }; ghost(k, () => stripe(7)); later(k, () => { const s = against(f, u), at = (up: number): V3[] => [[-g / 2, 2.45, 1.5], [g / 2, 2.45, 1.5], [g / 2, 2.95, 0.12], [-g / 2, 2.95, 0.12]].map(([a, h, o]): V3 => [a!, y + h! - (up > 0 ? 0 : 0.006), o!]); for (const up of [1, -1]) piece(s, at(up), [0, 0.94 * up, 0.34 * up], SHOP.awning, WHOLE, c, up > 0 ? 1.1 : 0.7); }); }
  }
}
/** A pointed or a round-headed window, as a flat shape. */
export function lancet(f: Face, surf: Paint["surf"], u: number, y: number, o: number, w: number, h: number, tint: number, pointed = false) {
  const n = 8, spring = y + h - (pointed ? w * 0.85 : w / 2); sheet(f, surf, u, y, o, w, spring - y, tint);
  const p = Array.from({ length: n + 1 }, (_, i): [number, number] => { if (!pointed) { const t = (i / n) * Math.PI; return [u + (Math.cos(t) * w) / 2, spring + (Math.sin(t) * w) / 2]; } const t = (i / n) * 2 - 1; return [u - (t * w) / 2, spring + w * 0.85 * (1 - Math.abs(t) ** 1.7)]; }), [nx, nz] = step(f.side), nn: V3 = [nx, 0, nz], ring = p.map(([a, b]) => spot(f, a, b, o)), round = facing([ring[0]!, ring[n / 2]!, ring[n]!], nn); f.k.poly(surf, round ? ring : ring.reverse(), nn, round ? p : p.reverse(), tint, false);
}
/** Whether corners run the way that makes a face look along `n`. */
export const facing = ([a, b, c]: V3[], n: V3) => { const u = [b![0] - a![0], b![1] - a![1], b![2] - a![2]], w = [c![0] - a![0], c![1] - a![1], c![2] - a![2]]; return (u[1]! * w[2]! - u[2]! * w[1]!) * n[0] + (u[2]! * w[0]! - u[0]! * w[2]!) * n[1] + (u[0]! * w[1]! - u[1]! * w[0]!) * n[2] > 0; };
export interface Panes { x0: number; x1: number; z0: number; z1: number; y: number; floors: number; storey: number; w: number; h: number; sill: number; every: number; trim: Paint; sides: Dir[]; /** where the real openings are: side, along, storey, how much room */ keep: [Dir, number, number, number][] }
/** Glass on the outside of a house people do go into, on the windows nobody opens. A tenth of what the furnished kind costs. */
export function panes(k: Kit, p: Panes): (Gap & { side: Dir })[] {
  const out: (Gap & { side: Dir })[] = [];
  for (const side of p.sides) { const X = side[0] === "x", f: Face = { k, side, at: { "x-": p.x0, "x+": p.x1, "z-": p.z0, "z+": p.z1 }[side] }, [a, b] = X ? [p.z0, p.z1] : [p.x0, p.x1], n = Math.floor((b - a - 1) / p.every), w = (b - a) / n;
    for (let i = 0; i < p.floors; i++) for (let j = 0; j < n; j++) { const u = a + w * (j + 0.5), y = p.y + p.storey * i + p.sill; if (p.keep.some(([s, at, fl, room]) => s === side && fl === i && Math.abs(at - u) < (room + p.w) / 2 + 0.15)) continue; out.push({ side, at: u, w: p.w + 0.3, lo: y - 0.2, hi: y + p.h + 0.26, shut: true }); const lit = k.rand() < 0.1; ghost(k, () => { sheet(f, lit ? "winDim" : "pane", u, y, 0.03, p.w, p.h); if (!lit) { const c = k.rand(0.15, 0.4) * p.w; for (const e of [-1, 1]) sheet(f, "cloth", u + e * (p.w / 2 - c / 2), y, 0.045, c, p.h, k.pick([0xf4ece0, 0xe8d8c0, 0xd8a090])); } sheet(f, "enamel", u, y + p.h * 0.52, 0.07, p.w, 0.07, CREAM); for (const e of [-1, 1]) sheet(f, "enamel", u + e * (p.w / 2 - 0.03), y, 0.07, 0.09, p.h, CREAM); }); later(k, () => glazed(f, "sash", u, y, 0.04, p.w, p.h)); on(f, p.trim.surf, u, y - 0.14, 0.09, p.w + 0.35, 0.14, 0.2, { ...dull, tint: p.trim.tint }); sheet(f, p.trim.surf, u, y + p.h, 0.07, p.w + 0.3, 0.24, p.trim.tint); } }
  return out;
}
/** Painted capitals without a board, `size` tall. They take no more room than the lettering the light was worked out from. */
export function name(f: Face, text: string, u: number, y: number, size: number, tint = 0xf4ecd8, o = 0.147, face = text.length % 3 === 1 ? 1 : 0) {
  const yaw = yawOf(f.side), r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], c = spot(f, u, y, o), w = textWidth(text, size);
  ghost(f.k, () => { for (const q of letters(text, -w / 2, 0, size, 0.13)) f.k.poly("limewash", q.map(([a, b]): V3 => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a]), n, q, tint, false, false); });
  later(f.k, () => {
    const m = size / CAP, set = TYPE[face]!, wide = [...text].map((t) => (set[t] ? set[t][1] + 9 : 40)), long = wide.reduce((a, b) => a + b, -9) * m, sx = Math.min(1.05, (w * 1.02) / long), b = batch(f.k, "partyink"), col = rgb(tint); let at = (-long * sx) / 2;
    [...text].forEach((t, i) => {
      const g = set[t]; if (g) { const [x, W, row] = g, a = at - m * 2, e = at + (W + 2) * m * sx, lo = -((ROW - TOP - CAP) * m), hi = (CAP + TOP) * m, base = b.pos.length / 3; for (const [h, v, U, V] of [[a, lo, x - 2, ROW], [e, lo, x + W + 2, ROW], [e, hi, x + W + 2, 0], [a, hi, x - 2, 0]] as const) { b.pos.push(c[0] + r[0] * h, c[1] + v, c[2] + r[2] * h); b.nor.push(...n); b.uv.push(U / 2048, 1 - (row * ROW + V) / 2048); b.col.push(...col); (b.fade ??= []).push(1); } b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      at += wide[i]! * m * sx;
    });
  });
}
/** A cable that's round, near enough, and hangs in one line. */
export function rope(k: Kit, a: V3, b: V3, sag: number, r = 0.012) {
  const p = ghost(k, () => k.cable(a, b, sag, r)), n = sag > 0.05 ? 8 : 2; later(k, () => limb(k, "rubber", Array.from({ length: n + 1 }, (_, i): V3 => p(i / n)), () => r * 1.25, 3, { soup: false })); return p;
}

/** One flag: hung a bit crooked, blown a bit round, with a belly in it. No two alike. */
function flag(k: Kit, p: V3, d: readonly [number, number], tint: number, sway: number, i: number) {
  const turn = Math.sin(i * 12.9 + p[0]) * 0.5, c = Math.cos(turn), s = Math.sin(turn), e = [d[0] * c - d[1] * s, d[0] * s + d[1] * c] as const, w = 0.17 + Math.sin(i * 5.1) * 0.025, L = 0.44 + Math.sin(i * 3.7 + p[2]) * 0.05, o = sway * 1.8 + Math.sin(i * 2.3) * 0.05, at = (u: number, v: number, q: number): V3 => [p[0] + e[0] * u - e[1] * q, p[1] - v, p[2] + e[1] * u + e[0] * q], a = at(-w, Math.sin(i) * 0.015, 0), b = at(0, 0.03, 0.035), m = at(w, -Math.sin(i) * 0.015, 0), tip = at(Math.sin(i * 7.3) * 0.05, L, o);
  for (const [q, r, f] of [[a, b, 1], [b, m, 0.86]] as const) k.poly("cloth", [q, tip, r], [-e[1] * 0.94, 0.2, e[0] * 0.94], [[0, 0], [0.2, 0.4], [0.4, 0]], shade(tint, f), false, false);
}
/** Little flags on a line. */
export function bunting(k: Kit, a: V3, b: V3, sag: number, cloth = [0xe0483a, 0xf0c040, 0x3a90a8, 0xf4ece0, 0x58a060, 0xe88ab0]) {
  const at = rope(k, a, b, sag), n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.62), L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = [(b[0] - a[0]) / L, (b[2] - a[2]) / L] as const;
  for (let i = 1; i < n; i++) { const p = at(i / n), t = cloth[i % cloth.length]!, sway = k.rand(-0.09, 0.09); later(k, () => billows(k, () => flag(k, p, d, t, sway, i)));
    ghost(k, () => k.poly("cloth", [[p[0] - d[0] * 0.19, p[1], p[2] - d[1] * 0.19], [p[0] - d[1] * sway, p[1] - 0.46, p[2] + d[0] * sway], [p[0] + d[0] * 0.19, p[1], p[2] + d[1] * 0.19]], [-d[1], 0, d[0]], [[0, 0], [0.2, 0.4], [0.4, 0]], t, false, false)); }
}
const string = (k: Kit, a: V3, b: V3) => { const e = 0.008; for (const s of [1, -1]) k.poly("cloth", s > 0 ? [[a[0] - e, a[1], a[2]], [a[0] + e, a[1], a[2]], b] : [b, [a[0] + e, a[1], a[2]], [a[0] - e, a[1], a[2]]], [0, 0, s], [[0, 0], [0.01, 0], [0, 1]], 0xf4ece0, false); };
/** Balloons on strings, tied to something. */
export function balloons(k: Kit, p: V3, n = 5) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.18 + i * 0.05, q: V3 = [p[0] + Math.cos(a) * r, p[1] + 1.5 + (i % 3) * 0.3, p[2] + Math.sin(a) * r], c = k.pick([0xe0483a, 0xf0c040, 0x3a90a8, 0xe88ab0, 0x58a060, 0xf4ece0]); const tie: V3 = [q[0], q[1] - 0.24, q[2]]; ghost(k, () => { string(k, p, tie); ball(k, q, 0.2, c); }); loose(k, { ...LOOSE.balloon, bits: [{ ...LOOSE.balloon.bits[0], hex: c }] }, (g) => balloon(g, q, 0.2, c), { tail: (g) => string(g, p, tie) }); } }
/** Fat at the top, drawn in to a knot. */
const balloon = (g: Kit, [x, y, z]: V3, r: number, tint: number) => lathe(g, "paint", [x, y, z], [[0.03, -1.32], [0.17, -1.3], [0.06, -1.18], [0.42, -0.86], [0.8, -0.42], [0.99, 0.08], [0.88, 0.6], [0.5, 0.94], [0, 1.06]].map(([a, b]): V2 => [a! * r, b! * r]), { seg: 9, tint });
/** Something round, for a tenth of a dome, and less than that when it's the size of an egg. */
export function ball(k: Kit, [x, y, z]: V3, r: number, tint: number, seg = r < 0.12 ? 5 : 8) {
  ghost(k, () => { for (const [r0, r1, a, b] of r < 0.12 ? ([[0.3, 1, -0.95, 0], [1, 0.3, 0, 0.95]] as const) : ([[0.1, 0.9, -1.25, -0.4], [0.9, 0.95, -0.4, 0.4], [0.95, 0.1, 0.4, 1.05]] as const)) k.cyl("paint", x, y + a * r, z, r0 * r, r1 * r, (b - a) * r, seg, { solid: false, caps: false, tint }); });
  const small = r < 0.19, n = small ? Math.min(7, seg) : 9, rows: V2[] = small ? [[0.0005, -1], [0.9, -0.46], [0.94, 0.4], [0.0005, 1]] : [[0.0005, -1.08], [0.66, -0.74], [1, -0.02], [0.72, 0.7], [0.0005, 1]];
  later(k, () => skin(k, "paint", Array.from({ length: n }, (_, i) => rows.map(([w, h]): V3 => { const a = (-i / n) * Math.PI * 2; return [x + Math.cos(a) * w * r, y + h * r, z + Math.sin(a) * w * r]; })), { closed: true, soup: false, crease: -1, tint }));
}
/** What a good night leaves on the road. */
export function litter(k: Kit, x0: number, x1: number, z0: number, z1: number, n: number, y = 0) { for (let i = 0; i < n; i++) { const x = k.rand(x0, x1), z = k.rand(z0, z1), a = k.rand(0, 3), s = k.rand(0.03, 0.085), c = Math.cos(a) * s, d = Math.sin(a) * s; k.poly("cloth", [[x - c, y + 0.012, z - d], [x - d, y + 0.014, z + c], [x + c, y + 0.012, z + d], [x + d, y + 0.014, z - c]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], k.pick([0xe0483a, 0xf0c040, 0x3a90a8, 0xf4ece0, 0x58a060, 0xe88ab0]), false, false); } }
