/** What keeps the street in Crossing Guard from being a row of boxes: a bar over an arcade, a house over the lane, a turret, a portico, attics, and a floor nobody finished. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { balcony, mass, STYLES, type Style } from "../../parts/buildings";
import { beam, IRON, on, paint, pole, prism, spot, STONE, type Face, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { instead, luck, near, seen } from "../../parts/hand";
import { crock } from "../../parts/odds";
import { colonnade } from "../../parts/masonry";
import { tank } from "../../parts/steel";
import { flat } from "../../shapes";
import { drawBoxes } from "./joints";
import { capped } from "./thin";
import { shade as shadeOf } from "../../steelwork";

const bare = (st: Style, o: Partial<Style>): Style => ({ ...st, ...o, window: { ...st.window, ...o.window } });

/** The corner bar. Its upstairs hangs over the pavement on arches, so you can run along under it, and there's a room on the roof. */
export function bar(k: Kit, [x0, x1, z0, z1]: Rect, y: number, out: number, south: boolean) {
  const low = bare(STYLES.townhouse, { wall: paint(south ? "limewash" : "tanBrick", south ? 0xe8d8b8 : 0xf4e4d8), quoins: false, crown: undefined, roof: { kind: "flat", m: paint("tarRoof") }, window: { kind: "shop", w: 2.2, h: 1.9, sill: 0.55, every: 4 } });
  const up = south ? bare(STYLES.timbered, { storey: 3.2, base: undefined, crown: undefined, roof: { kind: "flat", m: paint("terracotta", 0xf0d0c0) }, window: { ...STYLES.timbered.window, boxes: 0, every: 3.4 } }) : bare(STYLES.tenement, { storey: 3.2, base: undefined, wall: paint("tanBrick", 0xf4e4d8), arch: true, roof: { kind: "flat", m: paint("terracotta", 0xf0d0c0) }, window: { ...STYLES.tenement.window, w: 0.95, h: 1.8, sill: 0.6, every: 2.8 } });
  // no roof to see on the ground floor, since the upstairs stands on all of it
  let below!: ReturnType<typeof mass>; capped(k, y + 3.2, () => { below = mass(k, { x0, x1, z0, z1, y, floors: 1, style: low, faces: ["x-", "x+", "z-", "z+"], doors: [["z-", (x0 + x1) / 2, 0, { w: 2, shut: true }]] }); });
  colonnade(k, "z-", out + 0.28, x0 + 0.3, x1 - 0.3, y, { bay: 2.9, high: 2.3, top: 3.2, m: low.wall, thick: 0.5 });
  const above = mass(k, { x0, x1, z0: out, z1, y: y + 3.2, floors: 1, style: up, faces: ["x-", "x+", "z-", "z+"] });
  // the room on the roof, set back at the corner
  const den = mass(k, { x0: x0 + 0.6, x1: x0 + 5, z0: out + 1.6, z1: out + 6.4, y: y + 6.4, floors: 1, style: bare(STYLES.cottage, { storey: 2.5, wall: paint("limewash", south ? 0xe8c0a0 : 0xc0d4d0), base: undefined, quoins: false, roof: { kind: "gable", m: paint("roof"), pitch: 0.6, over: 0.4 } }), faces: ["x-", "x+", "z-", "z+"], ridge: "z" });
  return { below, above, den };
}
/** A room somebody built across the lane. Run under it, or over its tiles from one roof to the next. */
export function across(k: Kit, [x0, x1, z0, z1]: Rect, y: number, south: boolean) {
  const st = bare(STYLES.cottage, { storey: 2.7, wall: south ? paint("wood", 0xb89878) : paint("siding", 0xa8c0bc), base: undefined, quoins: false, chimney: undefined, window: { ...STYLES.cottage.window, every: 2.2 }, roof: { kind: "gable", m: paint("roof", 0xf0e0d8), pitch: 0.55, over: 0.4 } });
  // At the ridge the two fascia boards meet. Recess the inside face of one.
  drawBoxes(k, (s, _x, _y, _z, w, h, _d, o) => s === "wood" && w === 0.06 && h === 0.3 && o?.yaw === 0
    ? { min: [0.006, 0, 0], max: [-0.006, 0, 0] } : undefined,
    () => mass(k, { x0, x1, z0, z1, y, floors: 1, style: st, faces: ["z-", "z+"], ridge: "x" }));
  for (const z of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) { beam(k, paint("wood", 0x8a6a50), [x0, y - 0.12, z], [x1, y - 0.12, z], 0.22, 0.24); for (const [a, b] of [[x0, x0 + 0.9], [x1, x1 - 0.9]] as const) beam(k, paint("wood", 0x8a6a50), [a, y - 1, z], [b, y - 0.2, z], 0.16, 0.16); }
}
/** A round turret on a corner, from the first floor up past the roof. */
export function turret(k: Kit, x: number, y: number, z: number, r: number, high: number, wall: Paint, cone: Paint) {
  const trim = paint("limewash", STONE); k.cyl(trim.surf, x, y - 0.9, z, 0.35, r, 0.9, 20, { tint: trim.tint }); k.cyl(wall.surf, x, y, z, r, r, high, 20, { tint: wall.tint }); for (const h of [0, 3.4, high - 0.3]) { const ring = (g: Kit, v: number) => g.cyl(trim.surf, x, v, z, r + 0.12, r + 0.12, 0.2, 20, { solid: false, tint: trim.tint }); if (h) ring(k, y + h); else /* a hair lower than the wall it goes round */ instead(k, () => ring(k, y), (g) => ring(g, y - 0.012)); }
  k.cyl(cone.surf, x, y + high, z, r + 0.4, 0.05, r * 2.1, 20, { tint: cone.tint }); k.cyl("enamel", x, y + high + r * 2.1 - 0.1, z, 0.03, 0.02, 1.1, 6, { solid: false, tint: 0xd8b04a });
  for (let h = 0.75; h < high - 1.8; h += 3.4) for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.9 - i * 0.2), c = Math.cos(a), s = Math.sin(a), R = r * 0.985;
    instead(k, () => { for (const [surf, w, e, d, t] of [["limewash", 0.86, 1.86, 0, STONE], ["pane", 0.62, 1.6, 0.05, 0xffffff]] as const) k.box(surf, x + c * (R + d), y + h + (1.86 - e) / 2, z + s * (R + d), w, e, 0.08, { yaw: Math.PI / 2 - a, solid: false, bevel: 0, tint: t }); }, (g) => sash(g, [x + c * R, y + h + 0.13, z + s * R], a, Math.round(h) + i)); }
}
/** A window in a turret: a stone frame, glass between curtains somebody drew, bars, and a sill with a pot on it. Nothing's drawn behind anything else, and it's all one stone wash, since paint costs more to draw than its wall does. `p` is the foot of the glass and `a` is the way it looks. */
function sash(g: Kit, p: V3, a: number, n: number) {
  const l = luck(p, n), c = Math.cos(a), s = Math.sin(a), W = 0.31, H = 1.6, E = 0.43, LO = -0.13, HI = 1.73, F = 0.046, at = (u: number, v: number, o: number): V3 => [p[0] + c * o - s * u, p[1] + v, p[2] + s * o + c * u];
  const quad = (surf: "pane" | "limewash", u0: number, u1: number, v0: number, v1: number, tint: number, o = F) => flat(g, surf, [at(u1, v0, o), at(u0, v0, o), at(u0, v1, o), at(u1, v1, o)], tint, false);
  for (const [u0, u1, v0, v1] of [[-E, -W, -0.09, HI], [W, E, -0.09, HI], [-W, W, H, HI], [-W, W, -0.09, 0]] as const) quad("limewash", u0, u1, v0, v1, STONE);
  for (const e of [-E, E]) flat(g, "limewash", ([[-0.04, LO], [F, LO], [F, HI], [-0.04, HI]] as V2[]).map(([o, v]) => at(e, v, o))[e > 0 ? "slice" : "reverse"](), STONE, false); flat(g, "limewash", [at(E, HI, F), at(-E, HI, F), at(-E, HI, -0.04), at(E, HI, -0.04)], STONE, false);
  const drawn = [-1, 1].map((e) => { if (l.one(5)) return 0; const w = l(0.08, 0.22), t = near(l, 0xd8c0a0, 0.15), m = w * l(0.4, 0.65), fold = shadeOf(t, 0.78); if (e < 0) { quad("limewash", -W, -W + m, 0, H, t); quad("limewash", -W + m, -W + w, 0, H, fold); } else { quad("limewash", W - m, W, 0, H, t); quad("limewash", W - w, W - m, 0, H, fold); } return w; }) as [number, number];
  quad("pane", -W + drawn[0], W - drawn[1], 0, H, 0xffffff); quad("limewash", -0.016, 0.016, 0, H, 0xe8dcc8, 0.06); for (const v of [0.4, 0.8, 1.2]) quad("limewash", -W, W, v - 0.014, v + (v === 0.8 ? 0.044 : 0.014), 0xe8dcc8, 0.059);
  g.box("limewash", ...at(0, -0.15, 0.017), 0.92, 0.06, 0.13, { yaw: Math.PI / 2 - a, solid: false, bevel: 0, tint: STONE }); if (l.one(4)) crock(g, "planter", at(l(-0.2, 0.2), -0.09, 0.027), 0.045, 0.1, l, { seg: 7 });
}
/** Four columns and a flat lid over a front door. The lid is a terrace under the first-floor windows. */
export function portico(k: Kit, x: number, z: number, out: number, y: number, top: number, tint: number) {
  const m = paint("limewash", tint); for (const u of [-3.1, -1.5, 1.5, 3.1]) { k.box(m.surf, x + u, y - 0.2, out + 0.45, 0.72, 0.4, 0.72, { tint }); k.cyl(m.surf, x + u, y + 0.2, out + 0.45, 0.29, 0.24, top - y - 0.95, 16, { tint }); k.box(m.surf, x + u, top - 0.75, out + 0.45, 0.66, 0.2, 0.66, { tint, solid: false }); }
  k.slab(m.surf, x - 3.6, x + 3.6, top - 0.55, top - 0.1, out, z, { tint, bevel: 0.03 }); k.slab("slab", x - 3.75, x + 3.75, top - 0.1, top, out - 0.15, z, { tint: 0xe8e0d8, bevel: 0.03 });
}
/** What stands over the middle of a front: a stone gable, or one that goes up in steps. It's built on the low wall round the roof at `roof`, and stayed from behind. */
export function crest(k: Kit, x: number, z: number, roof: number, w: number, m: Paint, steps: boolean) {
  const wall = roof + 0.65, y = roof + 0.9; k.slab("limewash", x - w - 0.12, x + w + 0.12, wall, y, z - 0.05, z + 0.45, { bevel: 0.02, tint: STONE });
  seen(k, (g) => { for (const s of [-1, 1]) { const u = x + s * w * 0.45, iron = paint("enamel", 0x3a3634); beam(g, iron, [u, y + 0.75, z + 0.38], [u, roof + 0.02, z + 1.7], 0.07, 0.07); g.box("enamel", u, y + 0.62, z + 0.42, 0.26, 0.26, 0.04, { solid: false, tint: iron.tint }); g.box("limewash", u, roof, z + 1.7, 0.34, 0.12, 0.34, { solid: false, tint: STONE }); } });
  if (!steps) { prism(k, m, "z", z, z + 0.4, [[x - w, y], [x + w, y], [x, y + w * 0.5]]); for (const s of [-1, 1]) beam(k, paint("limewash", STONE), [x + s * (w + 0.1), y + 0.05, z + 0.15], [x, y + w * 0.5 + 0.1, z + 0.15], 0.6, 0.18, true); k.cyl("limewash", x, y + w * 0.2, z - 0.02, 0.42, 0.42, 0.06, 20, { pitch: -Math.PI / 2, solid: false, tint: 0x4a5a60 }); return; }
  for (let i = 0; i < 4; i++) { const h = w * (1 - i * 0.24); k.slab(m.surf, x - h, x + h, y + i * 0.6, y + (i + 1) * 0.6, z, z + 0.4, { bevel: 0, tint: m.tint }); for (const s of [-1, 1]) k.box("limewash", x + s * (h - w * 0.12), y + (i + 1) * 0.6, z + 0.2, w * 0.24 + 0.1, 0.09, 0.52, { tint: STONE, solid: false }); }
}
/** Another floor, as far as it got: columns with their rods showing, beams, and half a slab. */
export function unfinished(k: Kit, [x0, x1, z0, z1]: Rect, y: number) {
  const C = paint("concrete", 0xe0d8cc), H = 2.9, xs = [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2], zs = [z0 + 0.2, z1 - 0.2];
  for (const x of xs) for (const z of zs) { k.box(C.surf, x, y, z, 0.36, H, 0.36, { tint: C.tint, bevel: 0.02, draw: { max: [0, -0.03, 0] } }); if (x === xs[2]) for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]] as const) pole(k, paint("rust"), [x + a, y + H, z + b], [x + a * 1.8, y + H + 0.9, z + b * 1.4], 0.015); }
  for (const z of zs) beam(k, C, [x0, y + H - 0.16, z], [x1, y + H - 0.16, z], 0.3, 0.32, true); // The crossbeams sit within the depth of the main beams.
  for (const x of xs) k.box(C.surf, x, y + H - 0.16 - 0.32 / 2, (z0 + z1) / 2, 0.3, 0.32, z1 - z0,
    { yaw: 0, pitch: -0, tint: C.tint, solid: true, bevel: 0, draw: { min: [0, 0.006, 0], max: [0, -0.006, 0] } }); k.slab(C.surf, x0 - 0.15, xs[1]! + 0.4, y + H, y + H + 0.16, z0 - 0.15, z1 + 0.15, { tint: C.tint, bevel: 0.02 });
  for (let i = 0; i < 4; i++) k.slab("blocks", x0 + 0.4, xs[1]! - 0.2 - i * 0.5, y + i * 0.24, y + (i + 1) * 0.24, z1 - 0.3, z1 - 0.1, { bevel: 0.01, tint: 0xd0c8c0 });
}
/** An attic on the bit of a block that still has walls: a tall tiled gable, or a tin box with a water tank on it. */
export function attic(k: Kit, [x0, x1, z0, z1]: Rect, y: number, wall: Paint, gable: boolean) {
  const room = mass(k, { x0, x1, z0, z1, y: y - 0.26, floors: 1, style: bare(gable ? STYLES.townhouse : STYLES.tenement, { storey: 2.5, wall, base: undefined, quoins: false, bands: false, crown: undefined, chimney: undefined, window: { kind: "casement", w: 0.9, h: 1.2, sill: 0.8, every: 2.4 }, arch: gable, roof: gable ? { kind: "gable", m: paint("roof"), pitch: 0.8, over: 0.3 } : { kind: "flat", m: paint("tarRoof") } }), faces: ["x-", "x+", "z-", "z+"], ridge: "z" });
  if (!gable) tank(k, (x0 + x1) / 2, y + 2.24, (z0 + z1) / 2, { r: 1.05, high: 1.7, legs: 1.1 });
  return room;
}
/** Shade on a roof: posts and a sheet of tin you can stand on, with a table under it. */
export function shade(k: Kit, [x0, x1, z0, z1]: Rect, y: number, tin: number) {
  for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of [z0 + 0.15, z1 - 0.15]) k.box("wood", x, y, z, 0.12, 2.4, 0.12, { tint: 0xa88868 }); for (const z of [z0 + 0.15, z1 - 0.15]) beam(k, paint("wood", 0xa88868), [x0, y + 2.42, z], [x1, y + 2.42, z], 0.1, 0.14);
  k.slab("corrugated", x0 - 0.3, x1 + 0.3, y + 2.5, y + 2.56, z0 - 0.3, z1 + 0.3, { tint: tin, bevel: 0 });
}
/** Cut stones up the corners of a house. The shared ones have every edge rounded, all the way round. These have a front, and four sides that lean back to the wall. */
export function quoins(k: Kit, [x0, x1, z0, z1]: Rect, y: number, foot: number, top: number, tint: number, surf: SurfaceId = "limewash") {
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", [a, c] = X ? [z0, z1] : [x0, x1], f: Face = { k, side, at: { "x-": x0, "x+": x1, "z-": z0, "z+": z1 }[side] };
    const each = (make: (u: number, y: number, w: number, tint: number) => void) => { for (const e of [a, c]) for (let v = y + foot + 0.08, i = 0; v < top - 0.5; v += 0.42, i++) { const w = i % 2 ? 0.52 : 0.32; make(e + (e === a ? 1 : -1) * (w / 2 - 0.03), v, w, shadeOf(tint, i % 3 ? 1 : 0.94)); } };
    instead(k, () => each((u, v, w, t) => on(f, surf, u, v, 0.012, w, 0.39, 0.07, { tint: t, bevel: 0.015 })), (g) => { const n = side === "z+" || side === "x-" ? 1 : -1, o: Face = { ...f, k: g }; each((u, v, w, t) => { const p = (s: number, h: number, r: number): V3 => spot(o, u + n * s * (w / 2 - r), h > 0 ? v + 0.39 - r : v + r, r ? 0.047 : 0), q = [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const; flat(g, surf, q.map(([s, h]) => p(s, h, 0.018)), t, false); q.forEach(([s, h], i) => { const [s2, h2] = q[(i + 1) % 4]!; flat(g, surf, [p(s, h, 0), p(s2, h2, 0), p(s2, h2, 0.018), p(s, h, 0.018)], t, false); }); }); }); }
}
/** Balconies along a front, each `[along, height, width]`. */
export const balconies = (k: Kit, z: number, list: [number, number, number][]) => { for (const [u, y, w] of list) balcony({ k, side: "z-", at: z }, u, y, w, 1.15, { tint: IRON }); };
