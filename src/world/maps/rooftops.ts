import type { Kit, MapPlan, Opening, Post } from "../kit";
import type { PropId } from "../props";
import { SIGNS, SIGN_SHEET, type SignId } from "../signs";
import { unseen } from "../parts/forms";
import { spirit, standing } from "../parts/drinks";
import { instead, luck, seen } from "../parts/hand";
import { hung } from "../parts/hung";
import { SHADE } from "../parts/inside";
import { tub as basin } from "../parts/pool";
import { bottled, comesOff, loose, ware } from "../parts/loose";
import { jar, tubes } from "../parts/lamps";
import type { SurfaceId } from "../surfaces";
import { dig, shop, type Trade } from "./rooftops/shops";
import { letterboxes, stairLamp } from "./rooftops/stairs";
import { ART } from "./rooftops/sheet";
import { frontDoor, grate, painting, plate, rolled, tiled, vent as airBrick } from "./rooftops/walls";

type V3 = [number, number, number];
type Opts = NonNullable<Parameters<Kit["box"]>[7]>;
type Dir = "x+" | "x-" | "z+" | "z-";
interface Paint { surf: SurfaceId; tint: number }

/** The street lies this far down so the roofs stay within the height bots can walk. */
const ST = -6;
/** Dressed stone and painted woodwork: a plain surface, so small pieces don't show wall joints. */
const TRIM: SurfaceId = "limewash";
const IRON = 0x2b3036, STONE = 0xe8dccb;
const SHEETS = [0xf4ede0, 0xe9a6a0, 0x8fb7c9, 0xf0cf8a, 0xf4ede0, 0xb7a3cf, 0xd96b5a, 0x7fb09a];
const SHUTTERS = [0x5fa3a0, 0xb8604a, 0x7d9a62, 0x5a80b0, 0xd8a058];
const ROSE: Paint = { surf: "rosePlaster", tint: 0xffe4da }, TEAL: Paint = { surf: "blue", tint: 0xd8e2de }, OCHRE: Paint = { surf: "ochre", tint: 0xfff0dc }, CREAM: Paint = { surf: "limewash", tint: 0xfff2e2 };
const BRICK: Paint = { surf: "oldBrick", tint: 0xffffff }, TAN: Paint = { surf: "tanBrick", tint: 0xffffff }, FLAKED: Paint = { surf: "flakedPlaster", tint: 0xffffff };

const posts: Post[] = [];

/** One half of the block. The other half is the same plan turned half way round, so both teams get the same jumps; `s` says which half, for giving each its own materials and stories. */
class Half {
  constructor(readonly k: Kit, readonly s: 1 | -1) {}
  /** north value, south value */
  by<T>(n: T, z: T) { return this.s > 0 ? n : z; }
  private turn(o: Opts): Opts { return this.s < 0 && (o.pitch || o.roll) ? { ...o, yaw: (o.yaw ?? 0) + Math.PI } : o; }
  at(p: V3): V3 { return [p[0] * this.s, p[1], p[2] * this.s]; }
  slab(m: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: Opts = {}) { this.k.slab(m, this.s * x0, this.s * x1, y0, y1, this.s * z0, this.s * z1, o); }
  box(m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: Opts = {}) { this.k.box(m, this.s * x, y, this.s * z, w, h, d, this.turn(o)); }
  cyl(m: SurfaceId, x: number, y: number, z: number, r0: number, r1: number, h: number, seg = 14, o: Opts & { caps?: boolean } = {}) { this.k.cyl(m, this.s * x, y, this.s * z, r0, r1, h, seg, this.turn(o)); }
  wall(m: SurfaceId, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, t: number, open: Opening[] = [], o: Opts = {}) {
    const s = this.s; this.k.wall(m, axis, fixed * s, s > 0 ? a : -b, s > 0 ? b : -a, y0, y1, t, open.map((g) => ({ ...g, at: g.at * s })), o);
  }
  /** Wall with openings stacked over each other. Built in upright strips, so the piers between windows stay whole. */
  skin(m: SurfaceId, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, t: number, open: Opening[], o: Opts = {}) {
    const span = open.map((g) => ({ l: Math.max(a, g.at - g.w / 2), r: Math.min(b, g.at + g.w / 2), lo: Math.max(y0, y0 + (g.sill ?? 0)), hi: Math.min(y1, y0 + (g.sill ?? 0) + g.h) })).filter((g) => g.r > g.l && g.hi > g.lo);
    const put = (p: number, q: number, lo: number, hi: number) => { if (q - p > 0.005 && hi - lo > 0.005) this.wall(m, axis, fixed, p, q, lo, hi, t, [], o); }, cuts = [...new Set([a, b, ...span.flatMap((g) => [g.l, g.r])])].sort((p, q) => p - q);
    let from = a;
    for (let i = 0; i < cuts.length - 1; i++) {
      const p = cuts[i]!, q = cuts[i + 1]!, mid = (p + q) / 2, through = span.filter((g) => g.l < mid && g.r > mid).sort((c, d) => c.lo - d.lo); if (!through.length) continue;
      put(from, p, y0, y1); from = q; let y = y0; for (const g of through) { put(p, q, y, g.lo); y = Math.max(y, g.hi); } put(p, q, y, y1);
    }
    put(from, b, y0, y1);
  }
  arch(m: SurfaceId, axis: "x" | "z", fixed: number, c: number, w: number, spring: number, y1: number, t: number, pointed: number, tint: number) { this.k.arch(m, axis, fixed * this.s, c * this.s, w, spring, y1, t, pointed, tint); }
  flight(m: SurfaceId, x: number, y: number, z: number, dir: Dir, w: number, run: number, rise: number, o: Opts = {}) { this.k.stairs(m, x * this.s, y, z * this.s, this.dir(dir), w, run, rise, o); }
  dir(d: Dir): Dir { return this.s > 0 ? d : ((d[0]! + (d[1] === "+" ? "-" : "+")) as Dir); }
  prop(id: PropId, x: number, y: number, z: number, yaw = 0, scale = 1) { this.k.prop(id, x * this.s, y, z * this.s, yaw + (this.s < 0 ? Math.PI : 0), scale); }
  ware(id: Parameters<typeof ware>[1], x: number, y: number, z: number, yaw = 0, scale = 1) { ware(this.k, id, x * this.s, y, z * this.s, yaw + (this.s < 0 ? Math.PI : 0), scale); }
  cable(a: V3, b: V3, sag: number, r?: number) { const p = this.k.cable(this.at(a), this.at(b), sag, r); return (t: number) => this.at(p(t)); }
  drape(a: V3, b: V3, c: V3, d: V3, sag: number, tints: number[], stripes = 1, held: Parameters<Kit["drape"]>[7] = 0) { this.k.drape(this.at(a), this.at(b), this.at(c), this.at(d), sag, tints, stripes, held); }
  lamp(p: V3, hex: number, power: number, r = 9) { this.k.lamp(this.at(p), hex, power, r); }
  sign(id: SignId, x: number, y: number, z: number, yaw: number, scale = 1) { sign(this.k, id, ...this.at([x, y, z]), yaw + (this.s < 0 ? Math.PI : 0), scale); }
  post(cover: V3, peek: V3, extra: Partial<Post> = {}) { const p = this.at(peek); posts.push({ cover: this.at(cover), peek: p, team: p[2] > 0 ? 0 : 1, ...extra }); }
}

/** Flat picture out of the sign sheet, centred on x,y,z and facing `yaw` (0 looks along +z). */
function sign(k: Kit, id: SignId, x: number, y: number, z: number, yaw: number, scale = 1) {
  const [px, py, pw, ph, metres] = SIGNS[id], w = (metres * scale) / 2, h = (w * ph) / pw, c = Math.cos(yaw), s = Math.sin(yaw), e = 2;
  const P = (u: number, v: number): V3 => [x + c * u * w, y + v * h, z - s * u * w], U = (u: number, v: number): [number, number] => [(u ? px + pw - e : px + e) / SIGN_SHEET, 1 - (v ? py + e : py + ph - e) / SIGN_SHEET];
  k.poly("signs", [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [s, 0, c], [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], 0xffffff, false);
}

// ---------------------------------------------------------------- facades

interface Face { h: Half; side: Dir; at: number }
/** Puts a box on a wall: `u` along it, `o` out from it. */
function on(f: Face, m: SurfaceId, u: number, y: number, o: number, wide: number, high: number, deep: number, opt: Opts = {}) {
  const sg = f.side[1] === "+" ? 1 : -1;
  if (f.side[0] === "x") f.h.box(m, f.at + sg * o, y, u, deep, high, wide, { solid: false, bevel: 0, ...opt }); else f.h.box(m, u, y, f.at + sg * o, wide, high, deep, { solid: false, bevel: 0, ...opt });
}
const yawOf = (d: Dir) => ({ "x+": Math.PI / 2, "x-": -Math.PI / 2, "z+": 0, "z-": Math.PI })[d];
const spot = (f: Face, u: number, y: number, o: number): V3 => { const p = f.at + (f.side[1] === "+" ? o : -o); return f.side[0] === "x" ? [p, y, u] : [u, y, p]; };

interface Facade { h: Half; side: Dir; at: number; a: number; b: number; y0: number; y1: number; paint: Paint; /** sill heights */ rows: number[]; high?: number; /** parts of the wall to leave blank */ skip?: [number, number][]; /** share of windows with a balcony you can climb onto */ balconies?: number; /** wall openings that are really open */ holes?: Opening[]; every?: number; thick?: number; lit?: number }

/** A street wall with real depth: windows set back in it, trims, balconies, and somebody home here and there. */
function facade(o: Facade) {
  const f: Face = { h: o.h, side: o.side, at: o.at }, k = o.h.k, T = o.thick ?? 0.24, sg = o.side[1] === "+" ? 1 : -1, high = o.high ?? 1.45, W = 1.0;
  const n = Math.max(1, Math.round((o.b - o.a - 0.6) / (o.every ?? 2.7))), pitch = (o.b - o.a) / n, open: Opening[] = [...(o.holes ?? [])], shut = k.pick(SHUTTERS), trim = { tint: STONE };
  for (const sill of o.rows) for (let i = 0; i < n; i++) {
    const u = o.a + pitch * (i + 0.5);
    if (o.skip?.some(([p, q]) => u > p - 0.75 && u < q + 0.75)) continue;
    const door = k.rand() < (o.balconies ?? 0), y = door ? sill - 0.8 : sill, H = door ? high + 0.8 : high, glow = k.rand() < (o.lit ?? 0.42);
    open.push({ at: u, w: W, h: H, sill: y - o.y0 });
    pane(f, u, y, W, H, glow);
    on(f, TRIM, u, y - 0.09, 0.05, W + 0.26, 0.09, 0.22, trim);
    on(f, TRIM, u, y + H, 0.02, W + 0.3, 0.16, 0.1, { ...trim, draw: { min: [0, -0.018, 0] } });
    for (const e of [-1, 1]) on(f, TRIM, u + e * (W / 2 + 0.07), y, 0.015, 0.13, H, 0.07, trim);
    if (door) balcony(f, u, y, W + 1.1);
    else {
      if (k.rand() < 0.55) for (const e of [-1, 1]) leaf(f, u + e * (W + 0.17), y + 0.02, W / 2 + 0.04, H - 0.04, shut);
      const r = k.rand();
      if (r < 0.14) { const p = spot(f, u, y - 0.82, 0.21); aircon(f.h, p[0], p[1], p[2], yawOf(o.side), 0.62);  }
      else if (r < 0.32) { on(f, "wood", u, y, 0.17, W + 0.1, 0.2, 0.2, { tint: 0xb98a5a }); const p = spot(f, u, y + 0.18, 0.18); shrub(f.h, p[0], p[1], p[2], 0.2, 0.34, 16, k.pick([0xd8506a, 0xe8b04a, 0xc06fb8])); }
    }
  }
  const lo = f.side[0] === "x" ? "z" : "x";
  o.h.skin(o.paint.surf, lo, o.at - (sg * T) / 2, o.a, o.b, o.y0, o.y1, T, open, { tint: o.paint.tint });
}
/** Louvred shutter, folded back. */
function leaf(f: Face, u: number, y: number, w: number, high: number, tint: number) {
  on(f, "enamel", u, y, 0.03, w, high, 0.04, { tint }); for (let q = 0.1; q < high - 0.12; q += 0.13) on(f, "enamel", u, y + q, 0.055, w - 0.12, 0.05, 0.02, { tint }); for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 - 0.03), y, 0.06, 0.06, high, 0.03, { tint });
}
/** What you see in a window: glass and frame, and behind some of them a lamp, a curtain, a plant or the television. */
function pane(f: Face, u: number, y: number, w: number, h: number, glow: boolean) {
  const k = f.h.k, tv = glow && k.rand() < 0.12, frame = { tint: 0xe9e2d4 };
  on(f, glow ? (tv ? "winBlue" : k.rand() < 0.3 ? "winDim" : "winWarm") : "pane", u, y, -0.215, w, h, 0.03);
  if (glow && !tv) {
    if (k.rand() < 0.6) { const c = k.rand(0.18, 0.34); for (const e of [-1, 1]) on(f, "winDim", u + e * (w / 2 - c / 2), y, -0.185, c, h, 0.02); }
    if (k.rand() < 0.4) { on(f, "wood", u + 0.1, y, -0.18, 0.2, 0.2, 0.03, { tint: 0x553322 }); on(f, "cloth", u + 0.1, y + 0.2, -0.18, 0.34, 0.26, 0.02, { tint: 0x27402a }); }
    else if (k.rand() < 0.25) { on(f, "rubber", u - 0.16, y, -0.18, 0.15, 0.25, 0.03); on(f, "rubber", u - 0.19, y + 0.24, -0.18, 0.13, 0.12, 0.03); on(f, "rubber", u - 0.24, y + 0.34, -0.18, 0.035, 0.05, 0.03); on(f, "rubber", u - 0.15, y + 0.34, -0.18, 0.035, 0.05, 0.03); }
  }
  for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 - 0.03), y, -0.15, 0.06, h, 0.08, frame);
  for (const q of [0, h - 0.06, h * 0.62]) on(f, "enamel", u, y + q, -0.15, w - 0.1, 0.06, 0.07, frame);
  on(f, "enamel", u, y, -0.15, 0.05, h, 0.06, frame);
}
/** A ledge good movers can use to climb back up from the street. */
function balcony(f: Face, u: number, y: number, w: number) {
  const k = f.h.k, D = 0.92, iron = { tint: IRON };
  on(f, "concrete", u, y - 0.14, D / 2, w, 0.13, D, { solid: true, bevel: 0.02, tint: 0xded6cc });
  for (const e of [-1, 1]) on(f, TRIM, u + e * (w / 2 - 0.2), y - 0.4, 0.2, 0.12, 0.26, 0.4, { tint: STONE });
  on(f, "enamel", u, y + 0.84, D - 0.04, w, 0.05, 0.05, { ...iron, solid: true }); on(f, "enamel", u, y + 0.06, D - 0.04, w, 0.03, 0.03, iron);
  for (let i = 0; i <= 10; i++) on(f, "enamel", u - w / 2 + 0.02 + ((w - 0.04) * i) / 10, y, D - 0.04, 0.022, 0.86, 0.022, iron);
  for (const e of [-1, 1]) { on(f, "enamel", u + e * (w / 2 - 0.02), y + 0.84, D / 2, 0.05, 0.05, D, { ...iron, solid: true }); for (const q of [0.25, 0.5, 0.75]) on(f, "enamel", u + e * (w / 2 - 0.02), y, D * q, 0.022, 0.86, 0.022, iron); }
  if (k.rand() < 0.55) { const p = spot(f, u + (w / 2 - 0.3), y, D - 0.3); tub(f.h, p[0], p[1], p[2], 0.17, k.pick([0xd8506a, 0xe8b04a, 0x5f8f4a])); }
  if (k.rand() < 0.4) { const t = k.pick(SHEETS), a = spot(f, u - w / 2 + 0.15, y + 0.9, D), b = spot(f, u + 0.1, y + 0.9, D), c = spot(f, u + 0.1, y + 0.15, D + 0.1), d = spot(f, u - w / 2 + 0.15, y + 0.15, D + 0.1); f.h.drape(a, b, c, d, 0.02, [t, k.pick(SHEETS)], 6, "wall"); }
}
/** Moulding along the top of a wall, and a thin course lower down. */
function cornice(f: Face, a: number, b: number, y: number, deep = 0.24) {
  const m = (a + b) / 2, w = b - a;
  on(f, TRIM, m, y - 0.16, deep / 2, w, 0.16, deep, { tint: STONE, bevel: 0.03 }); on(f, TRIM, m, y - 0.3, deep / 4, w, 0.14, deep / 2, { tint: STONE, bevel: 0.02 });
  for (let u = a + 0.3; u < b - 0.1; u += 0.62) on(f, TRIM, u, y - 0.32, deep * 0.36, 0.14, 0.16, deep * 0.7, { tint: STONE });
}

// ---------------------------------------------------------------- roofs

interface Gap { side: "x0" | "x1" | "z0" | "z1"; at: number; w: number }
interface Roof { x0: number; x1: number; z0: number; z1: number; y: number; paint: Paint; ph?: number; gaps?: Gap[]; /** sides with no parapet at all */ bare?: Gap["side"][]; floor?: SurfaceId; tint?: number; /** stair opening: x0, x1, z0, z1 */ hole?: [number, number, number, number] }

/** Roof deck with felt seams and repairs, inside a coped parapet with gaps where people cross. */
function roof(h: Half, r: Roof) {
  const k = h.k, { x0, x1, z0, z1, y } = r, PH = r.ph ?? 0.6, T = 0.28;
  for (const [a, b, c, d] of around(x0 + T, x1 - T, z0 + T, z1 - T, r.hole)) h.slab(r.floor ?? "tarRoof", a, b, y - 0.26, y, c, d, { bevel: 0, tint: r.tint ?? 0xffffff });
  for (const side of ["x0", "x1", "z0", "z1"] as const) {
    const gaps = (r.gaps ?? []).filter((g) => g.side === side).map((g) => ({ at: g.at, w: g.w, h: PH }));
    const alongZ = side[0] === "x", [a, b] = alongZ ? [z0, z1] : [x0 + T, x1 - T], e = side[1] === "0" ? 1 : -1, c = (alongZ ? r[side as "x0"] : r[side as "z0"]) + (e * T) / 2;
    // the strip under the parapet, so a gap in it is a clean threshold
    const edge: Opts = { bevel: 0, tint: 0xd8cfc6, draw: { min: [0, 0.008, 0], max: [0, 0.008, 0] } };
    if (alongZ) h.slab("concrete", c - T / 2, c + T / 2, y - 0.26, y, a, b, { ...edge, draw: { min: [e * h.s > 0 ? -0.035 : 0, 0.008, 0], max: [e * h.s < 0 ? 0.035 : 0, 0.008, 0] } }); else h.slab("concrete", a, b, y - 0.26, y, c - T / 2, c + T / 2, { ...edge, draw: { min: [0, 0.008, e * h.s > 0 ? -0.035 : 0], max: [0, 0.008, e * h.s < 0 ? 0.035 : 0] } });
    if (r.bare?.includes(side)) continue;
    h.wall(r.paint.surf, alongZ ? "z" : "x", c, a, b, y, y + PH, T, gaps, { tint: r.paint.tint });
    let cur = a; for (const g of [...gaps.sort((m, n) => m.at - n.at), { at: b + 1, w: 2, h: 0 }]) { const end = Math.min(b, g.at - g.w / 2); if (end - cur > 0.2) { if (alongZ) h.slab("concrete", c - T / 2 - 0.05, c + T / 2 + 0.05, y + PH, y + PH + 0.07, cur, end, { bevel: 0.02, tint: STONE }); else h.slab("concrete", cur, end, y + PH, y + PH + 0.07, c - T / 2 - 0.05, c + T / 2 + 0.05, { bevel: 0.02, tint: STONE }); } cur = g.at + g.w / 2; }
  }
  if (r.floor && r.floor !== "tarRoof") return;
  for (let z = z0 + 1.3; z < z1 - 0.5; z += 1.9) { const l = r.hole && z > r.hole[2] - 0.1 && z < r.hole[3] + 0.1 ? r.hole[1] + 0.1 : x0 + 0.3; h.slab("rubber", l, x1 - 0.3, y - 0.02, y + 0.006, z - 0.035, z + 0.035, { solid: false, bevel: 0, tint: 0x8a8a90 }); }
  for (let i = 0; i < 4; i++) h.box("tarRoof", k.rand((r.hole?.[1] ?? x0) + 1.6, x1 - 1.6), y - 0.03, k.rand(z0 + 1.4, z1 - 1.4), k.rand(1, 2.4), 0.042 + i * 0.008, k.rand(0.8, 1.9), { solid: false, bevel: 0, tint: k.pick([0xb7b2b8, 0xe9dccb, 0x9fa6b5]) });
}
/** The rectangle as pieces that leave out the hole. */
function around(x0: number, x1: number, z0: number, z1: number, hole?: [number, number, number, number]) {
  if (!hole) return [[x0, x1, z0, z1]] as const; const [a, b, c, d] = hole;
  return ([[x0, x1, z0, c], [x0, x1, d, z1], [x0, a, c, d], [b, x1, c, d]] as const).filter((q) => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01);
}
/** Sloped board or steel gangway whose top runs from `a` to `b`. Handrails when it's steep or high. */
function ramp(h: Half, m: SurfaceId, a: V3, b: V3, w: number, o: { tint?: number; rails?: boolean; cleats?: boolean; thick?: number } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz), L = Math.hypot(flat, dy), T = o.thick ?? 0.1, yaw = Math.atan2(dx, dz), pitch = -Math.asin(dy / L);
  // the slab hangs under the line from a to b
  const c = [(a[0] + b[0]) / 2 + (dx / flat) * (dy / L) * (T / 2), (a[1] + b[1]) / 2 - (flat / L) * (T / 2), (a[2] + b[2]) / 2 + (dz / flat) * (dy / L) * (T / 2)] as const;
  const put = (s: SurfaceId, side: number, up: number, ww: number, hh: number, ll: number, along: number, opt: Opts) => { const y = c[1] + (flat / L) * (T / 2 + up + hh / 2) + (dy / L) * along, back = (dy / L) * (T / 2 + up + hh / 2); h.box(s, c[0] + (dx / flat) * ((flat / L) * along - back) + (dz / flat) * side, y - hh / 2, c[2] + (dz / flat) * ((flat / L) * along - back) - (dx / flat) * side, ww, hh, ll, { yaw, pitch, bevel: 0, ...opt }); };
  h.box(m, c[0], c[1] - T / 2, c[2], w, T, L, { yaw, pitch, bevel: 0, tint: o.tint ?? 0xffffff, draw: dy === 0 ? { max: [0, 0.016, 0] } : undefined });
  if (o.cleats !== false) for (let t = -L / 2 + 0.2; t < L / 2 - 0.1; t += 0.36) put(m, 0, 0, w - 0.08, 0.025, 0.05, t, { solid: false, tint: 0xb0aaa0 });
  for (const e of [-1, 1]) {
    put("enamel", e * (w / 2 - 0.02), -T - 0.06, 0.05, 0.16, L, 0, { solid: false, tint: IRON });
    if (!o.rails) continue;
    put("enamel", e * (w / 2 - 0.02), 0.9, 0.045, 0.045, L, 0, { tint: IRON }); put("enamel", e * (w / 2 - 0.02), 0.46, 0.03, 0.03, L, 0, { tint: IRON });
    const n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + dx * t, a[1] + dy * t, a[2] + dz * t] as const; h.box("enamel", p[0] + (dz / flat) * e * (w / 2 - 0.02), p[1] - 0.12, p[2] - (dx / flat) * e * (w / 2 - 0.02), 0.04, 1.04, 0.04, { solid: false, bevel: 0, tint: IRON }); }
  }
}
/** Steel stairs bolted to a wall: open underneath, folded-plate treads, rails. `rail` picks which sides get one. */
function fireStairs(h: Half, x: number, y: number, z: number, dir: Dir, w: number, run: number, rise: number, rail: (1 | -1)[] = [1, -1]) {
  const sgn = dir[1] === "+" ? 1 : -1, ax = dir[0]!, n = Math.round(rise / 0.2), sr = run / n, sh = rise / n, P = (t: number, side: number, up: number): V3 => (ax === "x" ? [x + sgn * t, y + up, z + side] : [x + side, y + up, z + sgn * t]);
  const step = (t: number, side: number, up: number, along: number, high: number, wide: number, tint: number) => { const p = P(t, side, up); h.box("tread", p[0], p[1], p[2], ax === "x" ? along : wide, high, ax === "x" ? wide : along, { solid: false, bevel: 0, tint }); };
  for (let i = 0; i < n; i++) step(sr * (i + 0.5), 0, sh * i, sr + 0.02, sh, w - 0.1, i % 2 ? 0xffffff : 0xe8e4e0);
  ramp(h, "tread", P(0, 0, 0.02), P(run, 0, rise + 0.02), w - 0.06, { cleats: false, thick: 0.06 });
  for (const e of rail) {
    const a = P(0, e * (w / 2 - 0.03), 0), b = P(run, e * (w / 2 - 0.03), rise), m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], L = Math.hypot(run, rise), o = { yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pitch: -Math.asin(rise / L), bevel: 0, tint: IRON };
    h.box("enamel", m[0], m[1] + 0.92, m[2], 0.045, 0.045, L, o); h.box("enamel", m[0], m[1] + 0.5, m[2], 0.03, 0.03, L, o);
    for (let i = 0; i <= 4; i++) { const p = P((run * i) / 4, e * (w / 2 - 0.03), (rise * i) / 4); h.box("enamel", p[0], p[1], p[2], 0.04, 0.94, 0.04, { solid: false, bevel: 0, tint: IRON }); }
  }
}
/** Steel landing on brackets with a rail along the open sides. */
function landing(h: Half, x0: number, x1: number, y: number, z0: number, z1: number, rails: ("x0" | "x1" | "z0" | "z1")[] = []) {
  h.slab("tread", x0, x1, y - 0.08, y, z0, z1, { bevel: 0.01, draw: { max: [0, 0.016, 0] } }); h.slab("enamel", x0 + 0.05, x1 - 0.05, y - 0.2, y - 0.08, z0 + 0.05, z1 - 0.05, { bevel: 0, tint: IRON });
  for (const r of rails) for (const [q, solid] of [[0.92, true], [0.5, true]] as const) { const t = 0.022; if (r[0] === "x") { const c = r === "x0" ? x0 + 0.03 : x1 - 0.03; h.slab("enamel", c - t, c + t, y + q, y + q + 0.045, z0, z1, { bevel: 0, solid, tint: IRON }); if (q > 0.6) for (const z of [z0 + 0.03, (z0 + z1) / 2, z1 - 0.03]) h.box("enamel", c, y, z, 0.04, 0.94, 0.04, { solid: false, bevel: 0, tint: IRON }); } else { const c = r === "z0" ? z0 + 0.03 : z1 - 0.03; h.slab("enamel", x0, x1, y + q, y + q + 0.045, c - t, c + t, { bevel: 0, solid, tint: IRON }); if (q > 0.6) for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) h.box("enamel", x, y, c, 0.04, 0.94, 0.04, { solid: false, bevel: 0, tint: IRON }); } }
}

// ---------------------------------------------------------------- things on roofs

/** Loose foliage from small leaves, with the odd flower. */
function shrub(h: Half, x: number, y: number, z: number, r: number, high: number, n = 34, bloom?: number) {
  const k = h.k, G = [0x5f8a45, 0x47703a, 0x7ba050, 0x3a5e3a];
  for (let i = 0; i < (high > 0.9 ? 6 : high > 0.3 ? 2 : 0); i++) { const a = i * 1.05 + k.rand(0, 0.6), L = high * k.rand(0.6, 0.95); h.cyl("wood", x, y - 0.02, z, 0.012, 0.005, L, 5, { yaw: a, pitch: k.rand(0.05, 0.3), solid: false, caps: false, tint: 0x8a9a60 }); }
  for (let i = 0; i < n; i++) {
    const a = k.rand(0, 6.28), q = Math.sqrt(k.rand()) * r, t = k.rand(0.15, 1), cx = x + Math.cos(a) * q * (0.5 + t * 0.6), cy = y + t * high, cz = z + Math.sin(a) * q * (0.5 + t * 0.6), l = k.rand(0.09, 0.19) * (high > 0.6 ? 1.5 : 1), w = l * 0.36, up = k.rand(-0.2, 0.75);
    const d: V3 = [Math.cos(a), up, Math.sin(a)], e: V3 = [-Math.sin(a), k.rand(-0.3, 0.3), Math.cos(a)], P = (s: number, v: number): V3 => h.at([cx + d[0] * s + e[0] * v, cy + d[1] * s + e[1] * v, cz + d[2] * s + e[2] * v]);
    k.poly("cloth", [P(0, 0), P(l * 0.5, w), P(l, 0), P(l * 0.5, -w)], h.at([-up * Math.cos(a) * 0.7, 0.8, -up * Math.sin(a) * 0.7]), [[0, 0], [0.1, 0.1], [0.2, 0], [0.1, -0.1]], bloom && i % 5 === 0 && t > 0.5 ? bloom : k.pick(G), false);
  }
}
/** A pot with something growing in it. The big ones are for hiding behind and stay put, and the small ones smash. */
function tub(h: Half, x: number, y: number, z: number, r: number, bloom?: number, high = r * 3) { const draw = () => { h.cyl("terracotta", x, y, z, r * 0.74, r, r * 1.5, 12, { solid: r > 0.24, tint: 0xffffff }); h.cyl("gravel", x, y + r * 1.42, z, r * 0.86, r * 0.86, 0.02, 10, { solid: false, tint: 0x5a4436 }); shrub(h, x, y + r * 1.4, z, r * 1.5, high, r > 0.24 ? 60 : 22, bloom); }; if (r > 0.24) draw(); else comesOff(h.k, "pot", draw); }
/** Long planter of old boards you can crouch behind. */
function planter(h: Half, x: number, y: number, z: number, w: number, d: number, bloom?: number) {
  h.box("wood", x, y, z, w, 0.62, d, { tint: 0xf0d8b8 }); h.box("gravel", x, y + 0.6, z, w - 0.1, 0.04, d - 0.1, { solid: false, bevel: 0, tint: 0x5a4436 });
  for (const e of [-1, 1]) h.box("wood", x + (w > d ? e * (w / 2 - 0.042) : 0), y, z + (w > d ? 0 : e * (d / 2 - 0.042)), w > d ? 0.1 : w + 0.06, 0.68, w > d ? d + 0.06 : 0.1, { solid: false });
  const L = Math.max(w, d), n = Math.round(L / 0.5); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * (L - 0.2); shrub(h, x + (w > d ? t : 0), y + 0.6, z + (w > d ? 0 : t), 0.34, h.k.rand(0.35, 0.8), 30, bloom); }
}
/** Timber water tank on steel legs. The city keeps one on every tall roof. */
function tank(h: Half, x: number, y: number, z: number, legs = 1.9, r = 1.35) {
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) { h.box("enamel", x + a * r * 0.72, y, z + b * r * 0.72, 0.13, legs, 0.13, { tint: 0x4a3a34 }); h.box("concrete", x + a * r * 0.72, y, z + b * r * 0.72, 0.36, 0.14, 0.36); }
  for (const e of [-1, 1]) for (const f of [-1, 1]) { const L = Math.hypot(r * 1.44, legs - 0.3), p = Math.asin((legs - 0.3) / L) * f; h.box("enamel", x + e * r * 0.72, y + legs / 2, z, 0.04, 0.04, L, { pitch: p, solid: false, bevel: 0, tint: 0x4a3a34 }); h.box("enamel", x, y + legs / 2, z + e * r * 0.72, 0.04, 0.04, L, { yaw: Math.PI / 2, pitch: p, solid: false, bevel: 0, tint: 0x4a3a34 }); }
  h.box("wood", x, y + legs, z, r * 2, 0.14, r * 2, { tint: 0xc8b8a8 }); h.cyl("wood", x, y + legs + 0.14, z, r, r * 0.96, 2.2, 22, { tint: 0xffe6cc });
  for (const q of [0.25, 0.7, 1.15, 1.6, 2.0]) h.cyl("rubber", x, y + legs + q, z, r + 0.02 - q * 0.02, r + 0.018 - q * 0.02, 0.05, 22, { solid: false, caps: false, tint: 0x9a9088 });
  h.cyl("zinc", x, y + legs + 2.34, z, r + 0.16, 0.08, 0.85, 22, { tint: 0xc8c4c8 }); h.cyl("enamel", x + r * 0.5, y, z + r * 0.98, 0.05, 0.05, legs + 0.6, 8, { solid: false, tint: 0x6a5a50 });
}
function chimney(h: Half, x: number, y: number, z: number, high: number, w = 0.7, d = 1.1, paint: Paint = BRICK) {
  h.box(paint.surf, x, y, z, w, high, d, { tint: paint.tint, bevel: 0.01 }); h.box("concrete", x, y + high, z, w + 0.14, 0.09, d + 0.14, { tint: STONE });
  for (const e of [-0.28, 0.28]) { h.cyl("terracotta", x, y + high + 0.09, z + e * d, 0.13, 0.1, 0.42, 10, { tint: 0xffe2d0 }); h.cyl("rubber", x, y + high + 0.5, z + e * d, 0.07, 0.07, 0.02, 8, { solid: false }); }
}
/** Its stays hold it two thirds of the way up, and above them it twangs when it's hit. */
function aerial(h: Half, x: number, y: number, z: number, high: number, yaw = 0.4) {
  const stay = high * 0.7, r = 0.03 - 0.008 * 0.7; unseen(h.k, () => mast(h, x, y, z, high, yaw));
  seen(h.k, (g) => { const q = new Half(g, h.s); q.cyl("enamel", x, y, z, 0.03, r, stay, 6, { solid: false, tint: 0x9aa0a6 }); guys(q, x, y, z, high); hung(g, q.at([x, y + stay, z]), () => { q.cyl("enamel", x, y + stay, z, r, 0.022, high - stay, 6, { solid: false, tint: 0x9aa0a6 }); comb(q, x, y, z, high, yaw); }, { weight: 0.5, most: 0.3, beat: 17, dies: 0.05 }); });
}
/** What the bake knows of one. */
function mast(h: Half, x: number, y: number, z: number, high: number, yaw: number) { h.cyl("enamel", x, y, z, 0.03, 0.022, high, 6, { solid: false, tint: 0x9aa0a6 }); comb(h, x, y, z, high, yaw); guys(h, x, y, z, high); }
function comb(h: Half, x: number, y: number, z: number, high: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  h.box("enamel", x, y + high - 0.25, z, 0.025, 0.025, 1.5, { yaw, solid: false, bevel: 0, tint: 0x9aa0a6 });
  for (let i = 0; i < 7; i++) { const t = -0.68 + i * 0.22; h.box("enamel", x + s * t, y + high - 0.24, z + c * t, 0.95 - i * 0.08, 0.014, 0.014, { yaw, solid: false, bevel: 0, tint: 0xb8bec4 }); }
}
function guys(h: Half, x: number, y: number, z: number, high: number) {
  for (const a of [0.5, 2.6, 4.7]) h.cable([x, y + high * 0.7, z], [x + Math.cos(a) * high * 0.34, y, z + Math.sin(a) * high * 0.34], 0.02, 0.006);
}
/** It rings and shivers on its pole when it's hit. */
function dish(h: Half, x: number, y: number, z: number, yaw: number) { hung(h.k, h.at([x, y, z]), () => {
  h.cyl("enamel", x, y, z, 0.035, 0.035, 0.8, 8, { solid: false, tint: 0x70767c }); h.cyl("enamel", x, y + 0.8, z, 0.06, 0.42, 0.16, 18, { yaw, pitch: 1.05, solid: false, tint: 0xd8d8d4 });
  const s = Math.sin(yaw), c = Math.cos(yaw); h.box("enamel", x + s * 0.3, y + 0.9, z + c * 0.3, 0.03, 0.03, 0.6, { yaw, pitch: -0.45, solid: false, bevel: 0, tint: 0x70767c }); h.box("rubber", x + s * 0.56, y + 1.02, z + c * 0.56, 0.07, 0.07, 0.12, { yaw, solid: false });
}, { weight: 0.7, most: 0.12, beat: 15, dies: 0.1, cry: ["hit_metal", 0.5] });
}
function vent(h: Half, x: number, y: number, z: number, high = 0.8) { h.cyl("zinc", x, y, z, 0.17, 0.17, high, 12, { tint: 0xc4c8cc }); h.cyl("zinc", x, y + high + 0.06, z, 0.3, 0.06, 0.18, 12, { solid: false, tint: 0xb0b4b8 }); for (const e of [-1, 1]) h.box("enamel", x + e * 0.12, y + high - 0.02, z, 0.02, 0.12, 0.02, { solid: false, bevel: 0 }); h.box("rubber", x, y, z, 0.62, 0.05, 0.62, { solid: false, tint: 0x8a8a90 }); }
/** Outdoor unit standing on y. The scan sits off to one side of its own origin. */
function aircon(h: Half, x: number, y: number, z: number, yaw: number, scale = 1) { h.prop("exterior_aircon_unit", x - 0.51 * scale * Math.cos(yaw), y + 0.32 * scale, z + 0.51 * scale * Math.sin(yaw), yaw, scale); for (const e of [-0.25, 0.25]) h.box("rubber", x + Math.cos(yaw) * e * scale, y - 0.1, z - Math.sin(yaw) * e * scale, 0.06, 0.1, 0.42 * scale, { yaw, solid: false, bevel: 0 }); }
function trashCan(h: Half, x: number, y: number, z: number, yaw: number) { h.prop("metal_trash_can", x + 0.5 * Math.cos(yaw), y, z - 0.5 * Math.sin(yaw), yaw); }
/** Low glazed box that throws the light of the flat below up at the sky. */
function skylight(h: Half, x: number, y: number, z: number, w: number, d: number, power = 9) {
  h.box("concrete", x, y, z, w, 0.34, d, { tint: 0xc8c0b8 }); h.box("winDim", x, y + 0.34, z, w - 0.2, 0.05, d - 0.2, { solid: false, bevel: 0 });
  const n = Math.max(2, Math.round(w / 0.6)); for (let i = 0; i <= n; i++) h.box("enamel", x - w / 2 + 0.1 + ((w - 0.2) * i) / n, y + 0.34, z, 0.05, 0.09, d - 0.1, { solid: false, bevel: 0, tint: 0x3a4a4a }); for (const e of [-1, 0, 1]) h.box("enamel", x, y + 0.34, z + e * (d / 2 - 0.1), w - 0.1, 0.09, 0.05, { solid: false, bevel: 0, tint: 0x3a4a4a });
  h.lamp([x, y + 1.0, z], 0xffb070, power, 6);
}
/** Hut over a stair head. The door is on `door` side; it's a way through only when `open`. */
function hut(h: Half, x0: number, x1: number, y: number, z0: number, z1: number, high: number, paint: Paint, door: { side: Dir; at: number; w?: number }, open: boolean) {
  const T = 0.2, w = door.w ?? 1.25, gap = (s: Dir): Opening[] => (open && s === door.side ? [{ at: door.at, w, h: 2.1 }] : []);
  h.wall(paint.surf, "z", x0 + T / 2, z0, z1, y, y + high, T, gap("x-"), { tint: paint.tint }); h.wall(paint.surf, "z", x1 - T / 2, z0, z1, y, y + high, T, gap("x+"), { tint: paint.tint });
  h.wall(paint.surf, "x", z0 + T / 2, x0 + T, x1 - T, y, y + high, T, gap("z-"), { tint: paint.tint }); h.wall(paint.surf, "x", z1 - T / 2, x0 + T, x1 - T, y, y + high, T, gap("z+"), { tint: paint.tint });
  h.slab("concrete", x0 - 0.14, x1 + 0.14, y + high, y + high + 0.12, z0 - 0.14, z1 + 0.14, { tint: STONE, bevel: 0.02 }); h.slab("tarRoof", x0 - 0.05, x1 + 0.05, y + high + 0.1, y + high + 0.14, z0 - 0.05, z1 + 0.05, { bevel: 0 });
  const f: Face = { h, side: door.side, at: { "x+": x1, "x-": x0, "z+": z1, "z-": z0 }[door.side] }, u = door.at;
  for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 + 0.05), y, 0.02, 0.1, 2.16, 0.12, { tint: 0x3f5d60 }); on(f, "enamel", u, y + 2.1, 0.02, w + 0.2, 0.1, 0.12, { tint: 0x3f5d60 });
  if (!open) { on(f, "shutter", u, y, 0.02, w, 2.1, 0.05, { tint: 0x8fb0b0 }); on(f, "zinc", u + w * 0.36, y + 1, 0.07, 0.05, 0.16, 0.05); }
  on(f, "enamel", u, y + 2.42, 0.1, 0.24, 0.1, 0.2, { tint: IRON }); on(f, "lampWarm", u, y + 2.35, 0.13, 0.13, 0.08, 0.13); h.lamp(spot(f, u, y + 1.9, GLOW), 0xffb56c, 13, 7);
}
/** Washing on a line, blown a little off the vertical. */
function laundry(h: Half, a: V3, b: V3, wind = 0.22, first = 0.25) {
  const k = h.k, at = h.cable(a, b, 0.16, 0.009), L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L;
  const hang = (t0: number, w: number, top: number, high: number, tint: number[], stripes = 1) => { const p = at(t0 / L), q = at((t0 + w) / L), o = (wind * (high + top)) / 1.2, i = (wind * top) / 1.2; h.drape([p[0] + uz * i, p[1] - top, p[2] - ux * i], [q[0] + uz * i, q[1] - top, q[2] - ux * i], [q[0] + uz * o, q[1] - top - high, q[2] - ux * o], [p[0] + uz * o, p[1] - top - high, p[2] - ux * o], 0.03, tint, stripes, top); };
  let t = first;
  while (t < L - 1.1) {
    const r = k.rand(), c = k.pick(SHEETS);
    if (r < 0.34 && L - t > 1.8) { hang(t, 1.55, 0, k.rand(1.0, 1.25), k.rand() < 0.4 ? [c, 0xf7efe2] : [c], k.rand() < 0.5 ? 9 : 1); t += 1.75; }
    else if (r < 0.58) { hang(t, 0.55, 0, k.rand(0.7, 0.95), [c, k.pick(SHEETS)], 5); t += 0.72; }
    else if (r < 0.82) { hang(t + 0.2, 0.5, 0, 0.66, [c]); hang(t, 0.21, 0.05, 0.34, [c]); hang(t + 0.69, 0.21, 0.05, 0.34, [c]); t += 1.08; }
    else { const j = k.pick([0x3f5d8a, 0x57503f, 0x7a3f3a]); hang(t, 0.46, 0, 0.2, [j]); hang(t, 0.2, 0.2, 0.72, [j]); hang(t + 0.26, 0.2, 0.2, 0.72, [j]); t += 0.66; }
    t += k.rand(0.04, 0.4);
  }
}
/** Little bulbs along a wire. */
function bulbs(h: Half, a: V3, b: V3, n: number, sag = 0.4, power = 7) { const p = h.cable(a, b, sag, 0.008); for (let i = 1; i < n; i++) { const q = p(i / n); hung(h.k, h.at(q), () => { h.box("rubber", q[0], q[1] - 0.09, q[2], 0.04, 0.07, 0.04, { solid: false, bevel: 0 }); h.cyl("lampWarm", q[0], q[1] - 0.17, q[2], 0.028, 0.045, 0.09, 7, { solid: false }); }, { ...SHADE, most: 1 }); } for (const t of [0.3, 0.7]) { const q = p(t); h.lamp([q[0], q[1] - 0.3, q[2]], 0xffb870, power, 8); } }
function billboard(h: Half, id: SignId, x: number, y: number, z: number, face: Dir, legs: number) {
  const w = 6.5, f: Face = { h, side: face, at: z };
  on(f, "zinc", x, y + legs, -0.07, w + 0.16, 3.36, 0.1, { solid: true, tint: 0xe8dcd0 }); const p = spot(f, x, y + legs + 1.68, 0.0); h.sign(id, p[0], p[1], p[2], yawOf(face));
  for (const q of [-0.04, 3.3]) on(f, "enamel", x, y + legs + q, -0.02, w + 0.24, 0.1, 0.16, { tint: 0x5a4a44 }); for (const e of [-1, 1]) on(f, "enamel", x + e * (w / 2 + 0.07), y + legs, -0.02, 0.1, 3.36, 0.16, { tint: 0x5a4a44 });
  for (let i = 0; i < 5; i++) { const u = x - w / 2 + 0.3 + (i * (w - 0.6)) / 4; on(f, "enamel", u, y, -0.2, 0.12, legs + 3.2, 0.12, { tint: 0x4a3f3c, solid: true }); const L = 2.7, yaw = yawOf(face), sg = face[1] === "+" ? 1 : -1; h.box("enamel", u, y + 0.95, z - sg * 1.12, 0.07, 0.07, L, { yaw, pitch: -0.78, solid: false, bevel: 0, tint: 0x4a3f3c }); }
  for (const t of [0.6, 1.8, 2.9]) on(f, "enamel", x, y + legs + t, -0.17, w, 0.08, 0.05, { tint: 0x4a3f3c });
  for (const e of [-0.3, 0.3]) { const u = x + e * w; on(f, "enamel", u, y + legs - 0.12, 0.45, 0.04, 0.04, 0.95, { tint: IRON }); on(f, "enamel", u, y + legs - 0.16, 0.92, 0.4, 0.1, 0.16, { tint: IRON }); on(f, "lampWarm", u, y + legs - 0.06, 0.9, 0.34, 0.03, 0.1); const q = spot(f, u, y + legs + 0.6, GLOW); h.lamp(q, 0xffd9a8, 9, 7); }
}
/** Corrugated roof on posts, open at the sides. You can run across the top. */
function leanTo(h: Half, x0: number, x1: number, y: number, z0: number, z1: number, hi: number, lo: number, tint = 0xffffff) {
  ramp(h, "zinc", [x0, y + hi, (z0 + z1) / 2], [x1, y + lo, (z0 + z1) / 2], z1 - z0, { cleats: false, thick: 0.05, tint });
  for (const z of [z0 + 0.12, z1 - 0.12]) { h.box("wood", x0 + 0.1, y, z, 0.1, hi - 0.1, 0.1); h.box("wood", x1 - 0.1, y, z, 0.1, lo - 0.1, 0.1); }
  for (const t of [0.12, 0.5, 0.88]) h.box("wood", x0 + (x1 - x0) * t, y + hi + (lo - hi) * t - 0.17, (z0 + z1) / 2, 0.08, 0.1, z1 - z0, { solid: false });
}
function pigeonLoft(h: Half, x: number, y: number, z: number) {
  h.box("wood", x, y + 0.5, z, 2.6, 1.5, 1.3, { tint: 0xe8d8c0 }); for (const e of [-1.15, 1.15]) for (const d of [-0.5, 0.5]) h.box("wood", x + e, y, z + d, 0.1, 0.5, 0.1);
  h.box("zinc", x, y + 2.02, z, 3.0, 0.06, 1.8, { pitch: 0.12, tint: 0xd8b8a8 }); for (let i = 0; i < 5; i++) for (const q of [0.75, 1.35]) { h.box("rubber", x - 1.0 + i * 0.5, y + q, z - 0.655, 0.26, 0.3, 0.02, { solid: false, bevel: 0 }); h.box("wood", x - 1.0 + i * 0.5, y + q - 0.05, z - 0.74, 0.34, 0.03, 0.18, { solid: false, bevel: 0 }); }
  for (const [dx, dy, dz] of [[-0.6, 2.13, -0.3], [-0.2, 2.13, -0.4], [0.9, 2.1, 0.2], [-1, 0.76, -0.78]] as const) pigeon(h, x + dx, y + dy, z + dz, h.k.rand(0, 6));
}
function pigeon(h: Half, x: number, y: number, z: number, yaw: number) { const s = Math.sin(yaw), c = Math.cos(yaw), t = 0x7c8494; h.box("cloth", x, y + 0.05, z, 0.12, 0.12, 0.24, { yaw, pitch: -0.25, solid: false, bevel: 0.03, tint: t }); h.box("cloth", x + s * 0.11, y + 0.14, z + c * 0.11, 0.07, 0.1, 0.08, { yaw, solid: false, bevel: 0.02, tint: 0x4a6a6a }); h.box("cloth", x - s * 0.16, y + 0.06, z - c * 0.16, 0.08, 0.03, 0.14, { yaw, solid: false, bevel: 0, tint: 0x3a4048 }); }
/** Glowing tubes on tin letters: strokes on a grid one wide and two high. */
const LETTERS: Record<string, [number, number, number, number][]> = {
  P: [[0, 0, 0, 2], [0, 2, 0.8, 2], [0.8, 2, 1, 1.75], [1, 1.75, 1, 1.25], [1, 1.25, 0.8, 1], [0.8, 1, 0, 1]], A: [[0, 0, 0.5, 2], [0.5, 2, 1, 0], [0.2, 0.7, 0.8, 0.7]], L: [[0, 2, 0, 0], [0, 0, 0.95, 0]],
  O: [[0.25, 0, 0.75, 0], [0.75, 0, 1, 0.4], [1, 0.4, 1, 1.6], [1, 1.6, 0.75, 2], [0.75, 2, 0.25, 2], [0.25, 2, 0, 1.6], [0, 1.6, 0, 0.4], [0, 0.4, 0.25, 0]], M: [[0, 0, 0, 2], [0, 2, 0.5, 0.8], [0.5, 0.8, 1, 2], [1, 2, 1, 0]],
};
function neon(k: Kit, word: string, x: number, y: number, z: number, size: number, gap: number) {
  const W = size * 1.05, step = W + gap, left = x - (step * word.length - gap) / 2;
  [...word].forEach((ch, i) => {
    for (const [a, b, c, d] of LETTERS[ch]!) {
      const x0 = left + i * step + a * W, x1 = left + i * step + c * W, y0 = y + b * size, y1 = y + d * size, L = Math.hypot(x1 - x0, y1 - y0), roll = Math.atan2(y1 - y0, x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      k.box("enamel", cx, cy - 0.11, z, L + 0.2, 0.22, 0.14, { roll, tint: 0xe4d2c8, bevel: 0.01 });
      for (const e of [-1, 1]) k.box("neonRose", cx, cy - 0.03, z + e * 0.1, L + 0.02, 0.06, 0.05, { roll, solid: false, bevel: 0.012 });
    }
    k.lamp([left + i * step + W / 2, y + size, z + 0.9], 0xff4a74, 7, 8); k.lamp([left + i * step + W / 2, y + size, z - 0.9], 0xff4a74, 7, 8);
  });
}
/** Lights sit this far off a wall. Any closer and the baked light behind them turns the wall black. */
const GLOW = 1.4;
/** The same wall for the shared parts, which don't know about halves. */
const facing = ({ h, side, at }: Face) => ({ k: h.k, side: h.dir(side), at: at * h.s });
/** A shop window. The bake and the bullets still know the plain one it was built with. */
function window(h: Half, side: Dir, at: number, u: number, w: number, trade: Trade, id?: SignId) {
  instead(h.k, () => shopfront(h, side, at, u, w, "window", id), (g) => shop(g, facing({ h: new Half(g, h.s), side, at }), u * h.s, ST, w, trade, { other: h.s < 0 }));
}
/** Roller shutter, shop window or front door at street level. */
function shopfront(h: Half, side: Dir, at: number, u: number, w: number, kind: "shutter" | "window" | "door", id?: SignId) {
  const f: Face = { h, side, at }, k = h.k;
  if (kind === "door") {
    on(f, TRIM, u, ST, 0.05, w + 0.44, 2.75, 0.12, { tint: STONE }); on(f, "wood", u, ST + 0.12, 0.09, w, 2.2, 0.06, { tint: k.pick(SHUTTERS) }); for (const e of [-0.24, 0.24]) for (const q of [0.35, 1.25]) on(f, "wood", u + e * w, ST + q, 0.125, w * 0.36, 0.72, 0.02, { tint: 0xc8b8a8 });
    on(f, "winDim", u, ST + 2.36, 0.09, w, 0.28, 0.05); on(f, "concrete", u, ST, 0.3, w + 0.5, 0.11, 0.5, { solid: true, tint: STONE }); unseen(k, () => on(f, "zinc", u + w * 0.38, ST + 1.05, 0.15, 0.06, 0.06, 0.06));
  } else {
    on(f, "enamel", u, ST, 0.04, w + 0.3, 2.62, 0.1, { tint: 0x4a4a4e });
    if (kind === "shutter") on(f, "shutter", u, ST, 0.1, w, 2.45, 0.05, { tint: k.pick([0xffffff, 0xc8dcd8, 0xe8cfc0]) });
    else { on(f, "winDim", u, ST + 0.55, 0.075, w, 1.85, 0.05); for (let i = 0; i <= 3; i++) on(f, "enamel", u - w / 2 + (w * i) / 3, ST + 0.5, 0.12, 0.07, 1.95, 0.08, { tint: 0x2e3a38 }); on(f, "enamel", u, ST, 0.12, w + 0.1, 0.55, 0.1, { tint: 0x2e4a48 }); on(f, "enamel", u, ST + 1.75, 0.12, w, 0.05, 0.06, { tint: 0x2e3a38 }); h.lamp(spot(f, u, ST + 1.5, GLOW), 0xffae62, 17, 8); display(f, u, ST + 0.55, w, 1.85, 0.1); }
  }
  if (id) { const [, , pw, ph, m] = SIGNS[id], high = (m * ph) / pw, p = spot(f, u, ST + 2.72 + high / 2, 0.17); on(f, "enamel", u, ST + 2.7, 0.08, m + 0.08, high + 0.04, 0.16, { tint: 0x3a3a3e }); h.sign(id, ...p, yawOf(side)); }
}
/** Shelves, goods and hanging lamps seen through shop glass. */
function display(f: Face, u: number, y: number, w: number, high: number, o: number) {
  const k = f.h.k, goods = [0x8c3a2a, 0x2f5a4a, 0xc88a3a, 0x4a3a5a, 0xd8c0a0, 0x3a5a7a];
  for (const q of [0.42, 0.84]) { on(f, "wood", u, y + q, o, w - 0.1, 0.035, 0.03, { tint: 0x8a6a50 }); for (let t = -w / 2 + 0.14; t < w / 2 - 0.12; t += k.rand(0.13, 0.26)) { const g = k.rand(0.08, 0.16); on(f, "cloth", u + t, y + q + 0.035, o, g, k.rand(0.1, 0.28), 0.015, { tint: k.pick(goods) }); } }
  for (let t = -w / 2 + 0.2; t < w / 2 - 0.15; t += k.rand(0.22, 0.4)) on(f, "cloth", u + t, y, o, k.rand(0.14, 0.24), k.rand(0.12, 0.3), 0.015, { tint: k.pick(goods) });
  for (const e of [-0.28, 0.28]) { on(f, "rubber", u + e * w, y + high - 0.34, o, 0.012, 0.34, 0.01); on(f, "lampWarm", u + e * w, y + high - 0.44, o, 0.2, 0.11, 0.02); on(f, "winWarm", u + e * w, y + high - 0.62, o - 0.012, 0.62, 0.3, 0.01); }
}
/** Downpipe, meter box and a few posters, so long walls have a life. */
function clutter(h: Half, side: Dir, at: number, u: number, top: number, ids: SignId[] = [], move?: Moved) {
  if (move) return instead(h.k, () => clutter(h, side, at, u, top, ids), (g) => pinned(new Half(g, h.s), side, at, u, top, ids, move)); pinned(h, side, at, u, top, ids);
}
/** Where the meter and the posters are drawn, along from the pipe and up, when a shop needs the wall they were on. */
interface Moved { box?: number; posters?: [along: number, up: number][] }
function pinned(h: Half, side: Dir, at: number, u: number, top: number, ids: SignId[], { box = 0.5, posters = [] }: Moved = {}) {
  const f: Face = { h, side, at }; const p = spot(f, u, ST, 0.09); h.cyl("zinc", p[0], ST + 0.2, p[2], 0.055, 0.055, top - ST - 0.4, 10, { solid: false, tint: 0xb8a8a0 }); for (let y = ST + 0.9; y < top - 0.4; y += 1.7) on(f, "zinc", u, y, 0.06, 0.2, 0.05, 0.12, { tint: 0x9a8c84 });
  on(f, "enamel", u + box, ST + 1.15, 0.06, 0.34, 0.48, 0.12, { tint: 0x5f6e6a }); on(f, "enamel", u + box, ST + 1.19, 0.122, 0.28, 0.4, 0.012, { tint: 0x74847e }); on(f, "pane", u + box, ST + 1.42, 0.131, 0.12, 0.1, 0.006); on(f, "rubber", u + (box + 0.1), ST + 1.3, 0.131, 0.03, 0.06, 0.02); const c = spot(f, u + box, ST + 1.62, 0.05), d = spot(f, u + box, top - 0.5, 0.05); h.cable(c, d, 0, 0.014);
  ids.forEach((id, i) => { const q = spot(f, u + (posters[i]?.[0] ?? -0.75 - i * 0.62), posters[i] ? ST + posters[i]![1] : ST + 1.65 + (i % 2) * 0.12, 0.012 + i * 0.004); h.sign(id, q[0], q[1], q[2], yawOf(side), 0.95); });
}
function wallLamp(h: Half, side: Dir, at: number, u: number, y: number, power = 26, tint = 0xffb060) {
  const f: Face = { h, side, at }; on(f, "enamel", u, y, 0.02, 0.14, 0.34, 0.05, { tint: IRON }); on(f, "enamel", u, y + 0.3, 0.4, 0.045, 0.045, 0.8, { tint: IRON }); const p = spot(f, u, y + 0.12, 0.78);
  h.cyl("enamel", p[0], p[1] + 0.06, p[2], 0.24, 0.05, 0.16, 12, { solid: false, tint: IRON }); unseen(h.k, () => h.cyl("lampWarm", p[0], p[1] - 0.05, p[2], 0.07, 0.09, 0.12, 8, { solid: false })); jar(h.k, h.at([p[0], p[1] + 0.08, p[2]]), 0.095, 0.17); h.lamp(spot(f, u, y - 0.35, GLOW), tint, power * 1.3, 11);
}
/** Worn yellow edge: this is a jump people make. */
function takeoff(h: Half, x0: number, x1: number, y: number, z0: number, z1: number) { const n = 5, X = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) if (h.k.rand() < 0.86) { const a = i / n, b = (i + 0.8) / n; if (X) h.slab("limewash", x0 + (x1 - x0) * a, x0 + (x1 - x0) * b, y, y + 0.012, z0, z1, { solid: false, bevel: 0, tint: 0xe8b43c }); else h.slab("limewash", x0, x1, y, y + 0.012, z0 + (z1 - z0) * a, z0 + (z1 - z0) * b, { solid: false, bevel: 0, tint: 0xe8b43c }); } }

// ---------------------------------------------------------------- buildings

interface Mass { x0: number; x1: number; z0: number; z1: number; y0?: number; top: number; paint: Paint; rows: number[]; faces: Dir[]; high?: number; skip?: Partial<Record<Dir, [number, number][]>>; balconies?: number; holes?: Partial<Record<Dir, Opening[]>>; bands?: number[]; crown?: boolean }
/** Solid building with proper street walls on the listed sides. */
function mass(h: Half, m: Mass) {
  const T = 0.24, y0 = m.y0 ?? ST, has = (d: Dir) => (m.faces.includes(d) ? T : 0);
  h.slab(m.paint.surf, m.x0 + has("x-"), m.x1 - has("x+"), y0, m.top - 0.26, m.z0 + has("z-"), m.z1 - has("z+"), { bevel: 0, tint: m.paint.tint });
  for (const side of m.faces) {
    const X = side[0] === "x", at = { "x+": m.x1, "x-": m.x0, "z+": m.z1, "z-": m.z0 }[side], a = X ? m.z0 : m.x0 + has("x-"), b = X ? m.z1 : m.x1 - has("x+"), f: Face = { h, side, at };
    facade({ h, side, at, a, b, y0, y1: m.top, paint: m.paint, rows: m.rows, high: m.high, skip: m.skip?.[side], balconies: X ? m.balconies : 0, holes: m.holes?.[side] });
    if (m.crown !== false) cornice(f, X ? a : m.x0, X ? b : m.x1, m.top);
    for (const y of m.bands ?? []) on(f, TRIM, (a + b) / 2, y, 0.03, b - a, 0.14, 0.08, { tint: STONE });
    if (y0 === ST) on(f, "blocks", (a + b) / 2, ST, 0.03, b - a, 0.5, 0.08, { tint: 0xb8b0b0 });
  }
}

function westRoofs(h: Half) {
  const one = h.by(BRICK, TEAL), two = h.by(OCHRE, BRICK), three = h.by(FLAKED, ROSE);
  // the long low roof you start on
  mass(h, { x0: -24, x1: -11, z0: 31, z1: 50, top: 0, paint: one, rows: [-2.1], faces: ["x+", "z-"], balconies: 0, skip: { "x+": [[34, 46.5]] }, bands: [-3.05] });
  roof(h, { x0: -24, x1: -11, z0: 31, z1: 50, y: 0, paint: one, bare: ["z1"], gaps: [{ side: "x1", at: 45.2, w: 1.5 }, { side: "z0", at: -14, w: 1.5 }, { side: "z0", at: -19.5, w: 2.8 }] });
  takeoff(h, -20.8, -18.2, 0, 31.06, 31.2);
  ramp(h, "tread", [-14, 0, 31.05], [-14, 2, 27.95], 1.45, { rails: true });
  hut(h, -19.6, -17.1, 0, 43.6, 46.2, 2.5, one, { side: "x+", at: 44.9 }, false);
  skylight(h, -15.4, 0, 38.6, 2.0, 3.0); chimney(h, -22.6, 0, 39.4, 1.9); chimney(h, -12.4, 0, 48.6, 2.3, 0.7, 1.3, one);
  leanTo(h, -23.7, -20.6, 0, 32.4, 36.0, 2.45, 1.95, 0xe8d0c0); vent(h, -17.6, 0, 33.6); vent(h, -13.0, 0, 41.9, 0.6);
  aerial(h, -18.3, 2.64, 45.6, 3.2); aerial(h, -22.6, 1.99, 39.0, 2.6, 1.2); dish(h, -21.2, 0, 47.6, -2.2);
  planter(h, -13.6, 0, 35.2, 3.2, 0.6, h.by(0xe8b04a, undefined)); tub(h, -23.0, 0, 42.6, 0.3, 0xd8506a);
  h.prop("wooden_crate_02", -22.9, 0, 34.9, 0.3); h.prop("small_lpg_tank", -23.2, 0, 33.4, 1); h.prop("wooden_ladder", -21.6, 0, 36.7, 0.5);
  // two steps up, then the tall one with the tank
  mass(h, { x0: -24, x1: -11, z0: 19, z1: 28, top: 2, paint: two, rows: [-2.0, 0.35], high: 1.25, faces: ["x+", "z+"], balconies: 0.5, bands: [-2.85, -0.45] });
  roof(h, { x0: -24, x1: -11, z0: 19, z1: 28, y: 2, paint: two, bare: ["z0"], gaps: [{ side: "z1", at: -14, w: 1.5 }, { side: "z1", at: -19.5, w: 2.8 }, { side: "x1", at: 25, w: 1.5 }] });
  skylight(h, -17.2, 2, 24.6, 2.4, 1.8); chimney(h, -23.2, 2, 25.4, 1.7); vent(h, -12.4, 2, 21.4); vent(h, -12.6, 2, 22.6, 0.5); dish(h, -23.2, 2, 23.4, -1.9); planter(h, -16.4, 2, 20.2, 2.6, 0.6); aircon(h, -13.0, 2.1, 19.4, 0, 0.9);
  fireStairs(h, -21.8, 2, 22.5, "z-", 1.45, 3.48, 2.4);
  mass(h, { x0: -24, x1: -11, z0: 10, z1: 19, top: 4.4, paint: three, rows: [-2.0, 0.4, 2.75], high: 1.3, faces: ["x+", "z-", "z+"], balconies: 0.45, skip: { "x+": [[9, 14.6]], "z+": [[-24, -11]] }, bands: [-2.85, 1.95] });
  roof(h, { x0: -24, x1: -11, z0: 10, z1: 19, y: 4.4, paint: three, ph: 0.75, gaps: [{ side: "z1", at: -21.8, w: 1.5 }, { side: "x1", at: 12, w: 3.4 }, { side: "z0", at: -21.4, w: 1.5 }, { side: "z0", at: -15, w: 2.6 }] });
  takeoff(h, -16.2, -13.8, 4.4, 10.06, 10.2);
  tank(h, -17.6, 4.4, 16.1); chimney(h, -13.2, 4.4, 17.6, 1.6, 1.2, 0.7, three); vent(h, -12.6, 4.4, 15.4); aerial(h, -23.2, 4.4, 17.9, 3.4, 0.9); h.prop("wooden_crate_01", -19.6, 4.4, 13.2, 0.5); h.prop("old_tyre", -23.1, 4.7, 14.0, 1.2); h.prop("Barrel_01", -23.2, 4.4, 12.2, 0);
  ramp(h, "tread", [-21.4, 4.4, 10.05], [-21.4, 2.3, 6.95], 1.45, { rails: true });
  crossing(h, three);
  lane(h);
}

/** The house that grew over the street. Its roof carries on from the tall one and steps up to the hotel. */
function crossing(h: Half, p: Paint) {
  const o = { tint: p.tint }, x0 = -11, x1 = -4.4, z0 = 10, z1 = 14, lo = -2.6, top = 4.4;
  h.slab(p.surf, x0, -6, lo, top - 0.26, z0 + 0.24, z1 - 0.24, { bevel: 0, ...o, draw: h.s > 0 ? { max: [-0.018, 0, 0] } : { min: [0.018, 0, 0] } }); h.slab(p.surf, -6, x1 - 0.24, 0, top - 0.26, z0 + 0.24, z1 - 0.24, { bevel: 0, ...o, draw: h.s > 0 ? { min: [-0.018, 0, 0] } : { max: [0.018, 0, 0] } });
  for (const [side, at] of [["z-", z0], ["z+", z1]] as const) { facade({ h, side, at, a: x0, b: -6, y0: lo, y1: top, paint: p, rows: [-1.35, 1.35], high: 1.3, every: 2.5, lit: 0.8 }); h.wall(p.surf, "x", at + (side === "z-" ? 0.12 : -0.12), -6, x1, 0, top, 0.24, [], o); cornice({ h, side, at }, x0, x1, top, 0.2); }
  facade({ h, side: "x+", at: x1, a: z0 + 0.24, b: z1 - 0.24, y0: 0, y1: top, paint: p, rows: [2.6], high: 1.2, every: 4 });
  h.arch(p.surf, "x", (z0 + z1) / 2, -8.5, 5, -4.75, lo, z1 - z0, 0, p.tint);
  for (const z of [z0 + 0.6, z1 - 0.6]) for (const x of [x0 + 0.1, -6.1]) h.box("blocks", x, ST, z, 0.34, 1.3, 0.8, { solid: false, tint: 0xc8c0b8 });
  roof(h, { x0, x1, z0, z1, y: top, paint: p, ph: 0.75, bare: ["x0"], gaps: [{ side: "z0", at: -5.2, w: 1.5 }] });
  h.flight("concrete", -5.2, top, 12.4, "z-", 1.5, 2.2, 1.5, { tint: 0xd8d0c8 }); h.slab("concrete", -5.95, -4.45, 5.62, 5.9, 8.98, 10.2, { bevel: 0.02, tint: 0xd8d0c8 }); h.slab(p.surf, -5.95, -4.45, 4.2, 5.62, 10.0, 10.2, { bevel: 0, ...o });
  for (const e of [-5.93, -4.47]) { for (const q of [0.5, 0.92]) h.box("enamel", e, 5.9 + q, 9.6, 0.045, 0.045, 1.2, { tint: IRON, bevel: 0 }); for (const z of [9.03, 9.6, 10.17]) h.box("enamel", e, 5.9, z, 0.04, 0.94, 0.04, { tint: IRON, solid: false, bevel: 0 }); }
  wallLamp(h, "z-", z0, -8.5, -2.2, 20); wallLamp(h, "z+", z1, -8.5, -2.2, 20);
}

// ---------------------------------------------------------------- middle

/** A real way through a wall: stone or timber round the hole, both sides. */
function surround(f: Face, u: number, y: number, w: number, high: number, sill: boolean, thick = 0.3) {
  for (const o of [0.02, -thick - 0.028]) {
    for (const e of [-1, 1]) on(f, TRIM, u + e * (w / 2 + 0.07), y, o, 0.14, high, 0.08, { tint: STONE });
    on(f, TRIM, u, y + high, o, w + 0.3, 0.16, 0.1, { tint: STONE, draw: { min: [0, -0.018, 0] } });
  }
  if (sill) on(f, TRIM, u, y - 0.08, -thick / 2, w + 0.24, 0.085, thick + 0.22, { tint: STONE });
}
/** Two casements thrown open against the wall, with a curtain blowing out. */
function casement(f: Face, u: number, y: number, w: number, high: number, curtain?: number) {
  for (const e of [-1, 1]) { on(f, "enamel", u + e * (w / 2 + w / 4 + 0.05), y + 0.02, 0.1, w / 2, 0.06, 0.05, { tint: 0xe9e2d4 }); on(f, "enamel", u + e * (w / 2 + w / 4 + 0.05), y + high - 0.08, 0.1, w / 2, 0.06, 0.05, { tint: 0xe9e2d4 }); for (const t of [0.04, w / 2 - 0.03]) on(f, "enamel", u + e * (w / 2 + 0.05 + t), y + 0.02, 0.1, 0.06, high - 0.04, 0.05, { tint: 0xe9e2d4 }); for (const q of [0.34, 0.67]) on(f, "enamel", u + e * (w / 2 + w / 4 + 0.05), y + high * q, 0.1, w / 2 - 0.06, 0.035, 0.03, { tint: 0xe9e2d4 }); }
  if (curtain !== undefined) for (const e of [-1, 1]) f.h.drape(spot(f, u + e * (w / 2 - 0.02), y + high - 0.02, -0.34), spot(f, u + e * (w / 2 - 0.36), y + high - 0.02, -0.34), spot(f, u + e * (w / 2 - 0.28), y - 0.2, -0.42), spot(f, u + e * (w / 2 + 0.05), y - 0.2, -0.42), 0.02, [curtain], 4, "wall");
}
/** Thin painted lining so rooms don't show the street side of the wall. */
function lining(h: Half, m: SurfaceId, tint: number, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, open: Opening[]) {
  h.skin(m, axis, fixed, a, b, y0, y1, 0.06, open, { tint });
}
function skirting(h: Half, axis: "x" | "z", fixed: number, a: number, b: number, y: number, gaps: [number, number][] = [], tint = 0xe8ded0) {
  let cur = a; for (const [p, q] of [...gaps.sort((m, n) => m[0] - n[0]), [b, b]] as [number, number][]) { if (p - cur > 0.05) { if (axis === "x") h.slab("wood", cur, p, y, y + 0.13, fixed - 0.02, fixed + 0.02, { solid: false, bevel: 0, tint }); else h.slab("wood", fixed - 0.02, fixed + 0.02, y, y + 0.13, cur, p, { solid: false, bevel: 0, tint }); } cur = q; }
}
function washer(h: Half, x: number, y: number, z: number, face: 1 | -1, on_: boolean) {
  h.box("enamel", x, y, z, 0.72, 1.02, 0.68, { tint: 0xe8ecec }); const f = z + face * 0.345;
  h.cyl("zinc", x, y + 0.5, f, 0.25, 0.25, 0.03, 20, { pitch: face * Math.PI / 2, solid: false }); h.cyl(on_ ? "winBlue" : "pane", x, y + 0.5, f + face * 0.012, 0.19, 0.19, 0.03, 18, { pitch: face * Math.PI / 2, solid: false });
  h.box("rubber", x, y + 0.86, f, 0.64, 0.1, 0.02, { solid: false, bevel: 0 }); h.box(on_ ? "lampTeal" : "lampAmber", x + 0.24, y + 0.89, f + face * 0.012, 0.05, 0.04, 0.02, { solid: false, bevel: 0 });
}
function tubeLight(h: Half, x: number, y: number, z: number, len: number, axis: "x" | "z", hex = 0xdfeaff, power = 13) {
  const w = axis === "x" ? len : 0.16, d = axis === "x" ? 0.16 : len; h.box("enamel", x, y - 0.07, z, w + 0.08, 0.07, d + 0.06, { solid: false }); { const q = h.at([x, y - 0.1, z]); tubes(h.k, ...q, w - 0.06, 0.04, d === 0.16 ? 0.07 : d - 0.06, "cool"); } h.lamp([x, y - 0.35, z], hex, power, 8);
}
/** Shade on a flex. */
function pendant(h: Half, x: number, top: number, z: number, drop: number, power = 18, tint = 0x9c3f34) { hung(h.k, h.at([x, top, z]), () => { h.cyl("rubber", x, top - drop, z, 0.01, 0.01, drop, 5, { solid: false }); h.cyl("enamel", x, top - drop - 0.2, z, 0.26, 0.07, 0.22, 16, { solid: false, tint }); h.cyl("lampWarm", x, top - drop - 0.2, z, 0.08, 0.06, 0.1, 10, { solid: false }); }, SHADE); h.lamp([x, top - drop - 0.42, z], 0xffb878, power, 8); }

/** Spawn roof, the walk-up with the laundromat, and the terrace bar. */
function middle(h: Half) {
  const a = h.by(TAN, OCHRE), b = h.by(CREAM, TAN), c = h.by(TEAL, CREAM), N = h.s > 0;
  // spawn roof
  mass(h, { x0: -6, x1: 6, z0: 40, z1: 50, top: 0, paint: a, rows: [-2.1], faces: ["x+", "x-", "z-"], bands: [-3.05] });
  roof(h, { x0: -6, x1: 6, z0: 40, z1: 50, y: 0, paint: a, bare: ["z1"], gaps: [{ side: "x0", at: 45.2, w: 1.5 }, { side: "x1", at: 43, w: 1.6 }, { side: "z0", at: 2.5, w: 1.5 }, { side: "z0", at: -2.2, w: 2.4 }] });
  takeoff(h, -3.3, -1.1, 0, 40.06, 40.2);
  hut(h, 1.4, 4.0, 0, 46.4, 48.8, 2.5, a, { side: "z-", at: 2.7 }, false); aerial(h, 3.6, 2.64, 48.0, 3.0, 1.0); chimney(h, -4.9, 0, 48.6, 2.0); vent(h, 5.0, 0, 41.2); vent(h, -0.2, 0, 47.9, 0.6);
  h.prop("wooden_crate_01", 5.0, 0, 46.0, 0.8); aircon(h, -5.2, 0.1, 41.2, Math.PI / 2, 0.9); tub(h, 0.7, 0, 49.3, 0.32, 0xe8b04a); tub(h, -0.1, 0, 49.4, 0.26, 0xc06fb8);
  if (N) { h.prop("football", -2.2, 0.02, 45.6, 0.4); for (const [x0, x1, y0, y1] of [[-2.8, -2.7, 0, 2], [-0.3, -0.2, 0, 2], [-2.8, -0.2, 2, 2.1]] as const) h.slab("limewash", x0, x1, y0, y1, 49.985, 50.03, { solid: false, bevel: 0, tint: 0xf8f4ec }); }
  else { h.prop("sofa_02", -2.0, 0, 49.3, Math.PI); h.prop("wooden_crate_02", -3.4, 0, 49.0, 0.3); }
  ramp(h, "woodLight", [2.5, 0, 40.12], [2.5, 0, 36.88], 1.45, { thick: 0.09, tint: 0xd8c0a0 });
  walkUp(h, b);
  // terrace
  mass(h, { x0: -6, x1: 6, z0: 9, z1: 19, top: 0, paint: c, rows: [-2.1], faces: ["x+", "x-", "z+"], skip: { "x-": [[9, 14.4]] }, bands: [-3.05], balconies: 0.4 });
  roof(h, { x0: -6, x1: 6, z0: 9, z1: 19, y: 0, paint: c, floor: "terracotta", bare: ["z0"], gaps: [{ side: "z1", at: -2.5, w: 1.5 }, { side: "x1", at: 11, w: 1.6 }] });
  ramp(h, "woodLight", [-2.5, 0, 22.12], [-2.5, 0, 18.88], 1.45, { thick: 0.09, tint: 0xd8c0a0 });
  bar(h);
  shopfront(h, "x-", -6, 16.4, 2.6, "shutter"); window(h, "x+", 6, 12, 3.2, h.by("keys", "bread"), h.by("keys", "bread")); shopfront(h, "x+", 6, 16.8, 2.4, "shutter");
}

/** Bar on the terrace: counter under a tin roof, tables, bulbs strung to the hotel. */
function bar(h: Half) {
  const N = h.s > 0;
  h.box("wood", 1.9, 0, 15.2, 3.4, 1.08, 0.5, { tint: 0xd8a878 }); h.box("woodLight", 1.9, 1.08, 15.2, 3.7, 0.07, 0.72); h.box("wood", 3.4, 0, 16.2, 0.5, 1.08, 1.6, { tint: 0xd8a878 }); h.box("woodLight", 3.4, 1.08, 16.2, 0.72, 0.07, 1.7);
  leanTo(h, -0.2, 4.2, 0, 14.6, 17.6, 2.75, 2.4, h.by(0xc8e0dc, 0xf0c8b0)); h.box("wood", 1.9, 0, 17.45, 3.2, 1.9, 0.3, { tint: 0xc89870 });
  for (const y of [0.7, 1.15, 1.6]) { h.box("woodLight", 1.9, y, 17.22, 3.1, 0.04, 0.26, { solid: false }); for (let i = 0; i < 11; i++) if (h.k.rand() < 0.8) { const x = 0.55 + i * 0.27, t = h.k.pick([0x2f6a4a, 0x8c4a2a, 0xc8a050, 0x4a6a8a]); const at: [number, number, number] = [h.s * x, y + 0.04, h.s * 17.2]; instead(h.k, () => { h.cyl("enamel", x, y + 0.04, 17.2, 0.035, 0.035, 0.2, 8, { solid: false, tint: t }); h.cyl("enamel", x, y + 0.24, 17.2, 0.014, 0.012, 0.08, 6, { solid: false, tint: t }); }, (g) => { const l = luck(at); loose(g, bottled(t), (g) => spirit(standing(g, at, h.s > 0 ? Math.PI : 0), l, l(0.24, 0.31), 0.037)); }); } }
  h.sign("tejados", 1.0, 1.15, 17.62, 0, 1); h.sign("slipper", 2.1, 1.2, 17.62, 0, 0.9); for (const [x, y, a] of [[3.0, 0, 0.1], [3.0, 0.27, 0.3], [2.3, 0, -0.2]] as const) h.prop("plastic_crate_02", x, y, 17.95, a);
  pendant(h, 1.0, 2.5, 15.4, 0.35, 14); pendant(h, 3.0, 2.4, 15.4, 0.3, 14);
  for (const x of [0.7, 1.7, 2.7]) { h.cyl("enamel", x, 0, 14.5, 0.17, 0.03, 0.05, 12, { solid: false, tint: IRON }); h.cyl("enamel", x, 0, 14.5, 0.025, 0.025, 0.7, 8, { solid: false, tint: IRON }); h.cyl("wood", x, 0.7, 14.5, 0.18, 0.18, 0.06, 14, { solid: false, tint: 0xb85a40 }); }
  h.prop("outdoor_table_chair_set_01", -1.9, 0, 16.9, 0.4); h.prop("outdoor_table_chair_set_01", 3.9, 0, 13, 1.9);
  planter(h, -4.8, 0, 17.4, 0.6, 2.4, 0xd8506a); planter(h, 0.4, 0, 11.6, 2.6, 0.6); tub(h, 5.3, 0, 9.7, 0.34, 0xe8b04a, 1.3); tub(h, 1.6, 0, 9.6, 0.3); tub(h, -5.2, 0, 14.9, 0.3, 0xc06fb8);
  bulbs(h, [-5.8, 2.7, 18.8], [2.5, 3.3, 9.05], 14, 0.45); bulbs(h, [5.8, 2.7, 18.8], [-2.5, 3.3, 9.05], 14, 0.45, 5);
  for (const x of [-5.8, 5.8]) h.cyl("enamel", x, 0, 18.8, 0.035, 0.03, 2.8, 8, { tint: IRON });
  if (N) h.prop("boombox", 2.6, 1.15, 15.2, 2.9); else h.ware("jug_01", 2.8, 1.15, 15.2, 0.4);
  h.sign("tejados", -4.38, 1.4, 12.3, Math.PI / 2, 1.3);
}

/** Laundromat below, a flat you can run through in the middle, stairs all the way to the roof. */
function walkUp(h: Half, p: Paint) {
  const k = h.k, N = h.s > 0, Z0 = 22, Z1 = 37, IX = -4, KITCHEN = h.by(TEAL, OCHRE), LIVING = h.by(OCHRE, ROSE);
  const L = "whiteTile", W = -5.7, E = 5.7, S = 22.3, T = 36.7;
  // holes: ground doors at -6, flat openings at 0
  const at = (u: number, y: number, w: number, high: number): Opening => ({ at: u, w, h: high, sill: y - ST });
  const holes = {
    "x-": [at(36, ST, 1.35, 2.25)],
    "x+": [at(27, ST, 1.6, 2.3), at(33.4, ST, 1.6, 2.3), at(24.6, 0.85, 1.5, 1.45), at(31.9, 0.85, 1.5, 1.45)],
    "z-": [at(2, ST, 1.6, 2.3), at(-2.5, 0, 1.45, 2.2), at(1.3, 0.85, 1.4, 1.4), at(4.1, 0.85, 1.2, 1.4)],
    "z+": [at(-1, ST, 1.6, 2.3), at(2.5, 0, 1.45, 2.2), at(-2.2, 0, 1.9, 2.4)],
  } satisfies Record<Dir, Opening[]>;
  for (const side of ["x-", "x+", "z-", "z+"] as const) {
    const X = side[0] === "x", face = { "x+": 6, "x-": -6, "z+": Z1, "z-": Z0 }[side], u0 = X ? Z0 : -5.76, u1 = X ? Z1 : 5.76, f: Face = { h, side, at: face };
    facade({ h, side, at: face, a: u0, b: u1, y0: ST, y1: 3, paint: p, rows: [-2.1], holes: holes[side], every: 2.6, balconies: X ? 0.3 : 0 });
    if (side === "x-") facadeExtras(f, [[24, 0.9], [27.4, 0.9], [32.6, 1.2]]);
    cornice(f, X ? Z0 : -6, X ? Z1 : 6, 3); on(f, TRIM, (u0 + u1) / 2, -3.05, 0.03, u1 - u0, 0.14, 0.08, { tint: STONE }); on(f, TRIM, (u0 + u1) / 2, -0.32, 0.03, u1 - u0, 0.14, 0.08, { tint: STONE });
    for (const g of holes[side]) { const y = ST + g.sill!; surround(f, g.at, y, g.w, g.h, y > 0.1); if (y > 0.1 || g.w === 1.9) casement(f, g.at, y, g.w, g.h, k.pick([0xf4e8d8, 0xd8a090, 0xa8c4c0])); }
    const inner = side === "x+" ? E : side === "x-" ? W : side === "z+" ? T : S, i = side[1] === "+" ? 1 : -1, ax = X ? "z" : "x", a0 = X ? S : IX, a1 = X ? T : E, sh = (lo: number, hi: number) => holes[side].filter((g) => ST + g.sill! >= lo - 0.01 && ST + g.sill! < hi).map((g) => ({ ...g, sill: ST + g.sill! - lo }));
    if (side === "x-") { lining(h, "limewash", 0xd8ccb8, "z", W - 0.03, S, T, ST, 2.74, holes["x-"]); continue; }
    lining(h, L, 0xffffff, ax, inner + i * 0.03, a0, a1, ST, -3.3, sh(ST, -3.3)); if (X) { lining(h, KITCHEN.surf, KITCHEN.tint, ax, inner + i * 0.03, 29.7, a1, 0, 2.74, sh(0, 2.7).filter((g) => g.at > 29.7)); lining(h, LIVING.surf, LIVING.tint, ax, inner + i * 0.03, a0, 29.7, 0, 2.74, sh(0, 2.7).filter((g) => g.at < 29.7)); }
    else { const c = side === "z+" ? KITCHEN : LIVING; lining(h, c.surf, c.tint, ax, inner + i * 0.03, a0, a1, 0, 2.74, sh(0, 2.7)); }
    if (!X) for (const [lo, hi] of [[ST, -3.0], [-3, 2.74]] as const) h.slab("limewash", W, IX - 0.2, lo, hi, Math.min(inner, inner + i * 0.06), Math.max(inner, inner + i * 0.06), { bevel: 0, tint: 0xd8ccb8 });
    skirting(h, ax, inner - i * 0.02, a0, a1, 0, sh(0, 0.1).map((g): [number, number] => [g.at - g.w / 2, g.at + g.w / 2]));
  }
  // storey between, floors, stairwell partition
  h.slab("concrete", IX, E, -3.3, -0.06, S, T, { bevel: 0, tint: 0xe8e4dc }); h.slab("parquet", IX, E, -0.06, 0, S, T, { bevel: 0 });
  h.slab("parquet", -6 + 0.02, 6 - 0.02, -0.05, -0.002, Z0 + 0.02, Z0 + 0.3, { bevel: 0, solid: false });
  for (const [x, z, w] of [[-2.5, Z0 + 0.15, 1.45], [2.5, Z1 - 0.15, 1.45], [-2.2, Z1 - 0.15, 1.9]] as const) h.box(TRIM, x, -0.1, z, w, 0.1, 0.34, { tint: STONE, bevel: 0, draw: { max: [0, 0.018, 0] } });
  h.slab("floorTile", IX - 0.2, E, ST - 0.02, ST + 0.012, S, T, { bevel: 0, tint: 0xd8e0e0 }); h.slab("floorTile", W, IX, ST - 0.02, ST + 0.012, 35.2, T, { bevel: 0, tint: 0xc8b8a8 });
  h.slab("limewash", W, E, 2.68, 2.74, S, 30.9, { bevel: 0, tint: 0xf0e8dc }); h.slab("limewash", IX - 0.2, E, 2.68, 2.74, 30.9, T, { bevel: 0, tint: 0xf0e8dc }); h.slab("limewash", W, IX - 0.2, 2.68, 2.74, 34.2, T, { bevel: 0, tint: 0xf0e8dc });
  h.skin("limewash", "z", IX - 0.1, S, T, ST, 2.68, 0.2, [at(36, ST, 1.3, 2.2), at(36, 0, 1.3, 2.15), at(23.9, 0, 1.4, 2.15)], { tint: 0xe0d4c0 });
  const o = { tint: 0xd0c4b4 }; h.slab("concrete", W, IX - 0.2, ST, -3, S, 29.6, { bevel: 0, ...o }); h.slab("concrete", W, IX - 0.2, ST, -3, 29.6, 30.9, { bevel: 0, ...o }); h.slab("concrete", W, IX - 0.2, -3, 0, S, 25.3, { bevel: 0, ...o }); h.slab("concrete", W, IX - 0.2, -0.24, 0, 29.6, T, { bevel: 0, ...o });
  h.flight("concrete", -4.95, ST, 35.2, "z-", 1.5, 4.3, 3, o); h.flight("concrete", -4.95, -3, 29.6, "z-", 1.5, 4.3, 3, o); h.flight("concrete", -4.95, 0, 35.2, "z-", 1.5, 4.3, 3, o);
  for (const [z, y, top] of [[36.0, -3.6, -0.24], [30.3, -0.5, -0.24], [24, 2.6, 2.68], [36, 2.6, 2.68]] as const) { instead(k, () => h.cyl("lampWarm", -4.95, y - 0.1, z, 0.1, 0.13, 0.09, 12, { solid: false }), (g) => stairLamp(g, h.at([-4.95, y - 0.055, z]), top)); h.lamp([-4.95, y - 0.4, z], 0xffc080, 10, 6); }
  for (const q of [0.5, 0.92]) h.slab("enamel", W, IX - 0.2, q, q + 0.04, 29.58, 29.62, { bevel: 0, tint: IRON });
  instead(k, () => { for (let i = 0; i < 6; i++) h.box("enamel", -4.25, ST + 1.2 + (i % 3) * 0.3, 35.6, 0.05, 0.26, 0.2, { solid: false, bevel: 0, tint: 0x8a9a90 }); }, (g) => letterboxes(facing({ h: new Half(g, h.s), side: "z-", at: T }), -4.95 * h.s, ST + 0.012, 1.02, !N));
  for (const [c, z0, z1] of [[LIVING, S, 29.62], [KITCHEN, 29.78, T]] as const) lining(h, c.surf, c.tint, "z", IX + 0.03, z0, z1, 0, 2.68, [at(36, 0, 1.3, 2.15), at(23.9, 0, 1.4, 2.15)].map((g) => ({ ...g, sill: 0 })).filter((g) => g.at > z0 && g.at < z1));
  laundromat(h); flat(h, KITCHEN, LIVING);
  // roof
  roof(h, { x0: -6, x1: 6, z0: Z0, z1: Z1, y: 3, paint: p, ph: 0.65, hole: [-5.7, -4.2, 30.9, 34.2], gaps: [{ side: "x0", at: 25, w: 1.5 }, { side: "x1", at: 29, w: 1.5 }, { side: "x1", at: 35.9, w: 2.0 }, { side: "z0", at: 1, w: 2.6 }, { side: "z1", at: 4.5, w: 2.2 }] });
  takeoff(h, -0.2, 2.2, 3, 22.06, 22.2); takeoff(h, 3.5, 5.5, 3, 36.8, 36.94); takeoff(h, 5.8, 5.94, 3, 35.0, 36.7);
  hut(h, -6, -4.0, 3, 29.4, 34.6, 2.45, p, { side: "z-", at: -4.98, w: 1.35 }, true);
  billboard(h, h.by("sardine", "soap"), -0.3, 3, 35.4, "z-", 1.5);
  chimney(h, 5.0, 3, 25.2, 1.7, 0.7, 1.2, p); vent(h, -3.2, 3, 23.2); vent(h, 3.4, 3, 31.4, 0.7); skylight(h, 1.2, 3, 27.2, 2.6, 1.8); dish(h, -5.3, 3, 28.6, -2.4); aerial(h, 5.2, 3, 33.2, 3.6, 0.2); planter(h, -2.6, 3, 31.6, 0.6, 2.4); aircon(h, 2.7, 3.1, 24.0, 0.2);
  ramp(h, "tread", [-5.95, 3, 25], [-11.05, 2, 25], 1.45, { rails: true }); ramp(h, "tread", [5.95, 3, 29], [11.05, 2, 29], 1.45, { rails: true });
  if (N) laundry(h, [-3.6, 5.2, 28.2], [3.4, 5.1, 33.6]); else laundry(h, [-3.6, 5.2, 29.2], [4.6, 5.0, 25.8]);
}
function facadeExtras(f: Face, at: [number, number][]) { for (const [u, y] of at) { on(f, "winWarm", u, y, 0.012, 0.8, 1.2, 0.02); for (const e of [-1, 1]) on(f, TRIM, u + e * 0.46, y - 0.05, 0.04, 0.14, 1.3, 0.1, { tint: STONE }); on(f, TRIM, u, y + 1.2, 0.04, 1.1, 0.14, 0.12, { tint: STONE }); on(f, TRIM, u, y - 0.1, 0.06, 1.15, 0.1, 0.18, { tint: STONE }); on(f, "enamel", u, y, 0.04, 0.05, 1.2, 0.05, { tint: 0xe9e2d4 }); on(f, "enamel", u, y + 0.72, 0.04, 0.8, 0.05, 0.05, { tint: 0xe9e2d4 }); } }

function laundromat(h: Half) {
  const k = h.k, y = ST;
  h.slab("panel", -4, 5.7, -3.36, -3.3, 22.3, 36.7, { bevel: 0, tint: 0xf0f0ec });
  h.slab("whiteTile", -1.4, 3.0, y, y + 0.1, 28.9, 30.5, { bevel: 0.01 }); for (let i = 0; i < 6; i++) { washer(h, -1.0 + i * 0.73, y + 0.1, 29.33, -1, k.rand() < 0.4); washer(h, -1.0 + i * 0.73, y + 0.1, 30.05, 1, k.rand() < 0.4); }
  h.box("enamel", 0.82, y + 1.12, 29.69, 4.4, 0.05, 1.42, { tint: 0xb8c8c8 }); h.ware("wicker_basket_01", 2.2, y + 1.17, 29.6, 0.4); h.ware("wicker_basket_01", -0.6, y + 1.17, 29.8, 1.4);
  for (const z of [24.2, 24.95, 25.7]) { h.box("enamel", -3.62, y, z, 0.72, 2.0, 0.72, { tint: 0xe0e4e0 }); for (const q of [0.5, 1.45]) { h.cyl("zinc", -3.25, y + q, z, 0.27, 0.27, 0.03, 20, { roll: -Math.PI / 2, solid: false }); h.cyl("pane", -3.235, y + q, z, 0.22, 0.22, 0.03, 18, { roll: -Math.PI / 2, solid: false }); } }
  h.prop("painted_wooden_bench", 4.9, y, 30.2, Math.PI / 2); h.prop("painted_wooden_bench", -3.5, y, 32.2, Math.PI / 2); h.prop("plastic_monobloc_chair_01", -3.2, y, 28.2, 1.3);
  h.box("wood", 4.2, y, 24.3, 1.8, 0.9, 0.8, { tint: 0xd8c0a0 }); h.drape([3.4, y + 0.98, 24.0], [4.2, y + 0.98, 24.0], [4.2, y + 0.95, 24.6], [3.4, y + 0.95, 24.6], 0.0, [0xe9a6a0]);
  for (const [z, l] of [[25.6, 5], [29.7, 5], [33.8, 5]] as const) tubeLight(h, 1, -3.36, z, l, "x", 0xe4f0ee, 24);
  h.prop("street_rat", -3.7, y, 34.2, 1.2); h.box("cloth", 1.4, y + 0.02, 34.4, 0.2, 0.05, 0.1, { solid: false, yaw: 0.5, tint: 0xd96b5a });
  const f: Face = { h, side: "x+", at: -3.99 }; on(f, "shutter", 29.8, y + 1.0, 0.03, 0.9, 0.9, 0.06, { tint: 0xe0a0a0 }); h.sign("slipper", -3.92, y + 1.7, 33.4, Math.PI / 2); h.sign("street", 0.4, y + 2.2, 22.39, 0, 0.8);
}

function flat(h: Half, kitchen: Paint, living: Paint) {
  const N = h.s > 0, warm = 0xffb070;
  // wall between kitchen and sitting room
  for (const [c, z] of [[living, 29.66], [kitchen, 29.74]] as const) h.wall(c.surf, "x", z, -4, 5.7, 0, 2.68, 0.08, [{ at: -2.2, w: 1.5, h: 2.15 }, { at: 4.3, w: 1.5, h: 2.15 }], { tint: c.tint });
  for (const x of [-2.2, 4.3]) for (const z of [29.6, 29.8]) { for (const e of [-1, 1]) h.box("wood", x + e * 0.8, 0, z, 0.12, 2.2, 0.05, { solid: false, tint: 0xe8ded0 }); h.box("wood", x, 2.15, z, 1.72, 0.13, 0.05, { solid: false, tint: 0xe8ded0 }); }
  // kitchen
  h.prop("electric_stove", 0.6, 0, 30.12, 0); for (const [x, w] of [[1.5, 1.2], [2.65, 1.0]] as const) { h.box("wood", x, 0, 30.1, w, 0.86, 0.6, { tint: h.by(0x9fb8a8, 0xe0c890) }); h.box("granite", x, 0.86, 30.1, w + 0.04, 0.05, 0.66); for (const e of [-0.24, 0.24]) h.box("wood", x + e * w, 0.1, 30.41, w * 0.44, 0.68, 0.02, { solid: false, tint: h.by(0xb4ccbc, 0xf0dca8) }); }
  h.box("wood", 1.9, 1.55, 29.95, 2.2, 0.7, 0.34, { tint: h.by(0x9fb8a8, 0xe0c890) }); h.ware("jug_01", 2.6, 0.91, 30.1, 1); h.cyl("zinc", 0.6, 0.87, 30.1, 0.13, 0.15, 0.16, 14, { solid: false });
  h.slab("whiteTile", 0.2, 3.2, 0.9, 1.5, 29.785, 29.8, { solid: false, bevel: 0 });
  h.prop("wooden_table_02", 0.2, 0, 33.6, 0.1); h.prop("plastic_monobloc_chair_01", 0.3, 0, 34.5, Math.PI + 0.3); h.prop("plastic_monobloc_chair_01", -0.6, 0, 32.9, 0.6); h.ware("jug_01", 0.35, 0.8, 33.6, 0.3); pendant(h, 0.2, 2.68, 33.6, 0.6, 20, h.by(0x4a7a70, 0xc86a3c));
  h.prop("painted_wooden_cabinet", 5.35, 0, 34.8, -Math.PI / 2); h.prop("steel_frame_shelves_01", -3.65, 0, 32.4, Math.PI / 2);
  // sitting room
  h.prop("sofa_02", 1.6, 0, 26.2, 0); h.box("cloth", 1.4, 0.0, 27.4, 3.4, 0.018, 2.4, { solid: false, bevel: 0, tint: h.by(0xa04a3a, 0x3f6a78) }); h.box("cloth", 1.4, 0.012, 27.4, 3.0, 0.012, 2.0, { solid: false, bevel: 0, tint: h.by(0xd8a868, 0xc8b088) });
  h.box("wood", 1.5, 0, 27.6, 1.1, 0.36, 0.55, { tint: 0xc89060 }); h.box("cloth", 1.3, 0.36, 27.6, 0.28, 0.03, 0.2, { solid: false, yaw: 0.3, tint: 0xe8d8b8 });
  h.box("wood", 1.8, 0, 29.3, 2.0, 0.5, 0.45, { tint: 0xa87850 }); h.box("rubber", 1.8, 0.5, 29.3, 0.95, 0.66, 0.42, { solid: false }); h.box("winBlue", 1.8, 0.57, 29.085, 0.78, 0.5, 0.02, { solid: false, bevel: 0 }); h.lamp([1.8, 0.9, 28.4], 0x7fa8ff, 10, 6);
  h.cyl("enamel", 5.2, 0, 27.9, 0.16, 0.14, 0.03, 14, { solid: false, tint: IRON }); h.cyl("enamel", 5.2, 0, 27.9, 0.014, 0.014, 1.5, 6, { solid: false, tint: IRON }); h.cyl("winWarm", 5.2, 1.45, 27.9, 0.24, 0.15, 0.3, 16, { solid: false }); h.lamp([5.0, 1.5, 27.7], warm, 18, 8);
  { const x = -3.72; h.box("wood", x, 0, 28.0, 0.34, 2.05, 1.3, { tint: 0xb08058 }); for (const y of [0.15, 0.62, 1.09, 1.56]) { h.box("rubber", x + 0.16, y, 28.0, 0.03, 0.4, 1.2, { solid: false, bevel: 0 }); for (let z = 27.46; z < 28.5; z += h.k.rand(0.05, 0.09)) if (h.k.rand() < 0.86) h.box("cloth", x + 0.17, y, z, 0.05, h.k.rand(0.22, 0.34), 0.045, { solid: false, bevel: 0, tint: h.k.pick([0xa04a3a, 0x3f6a78, 0xd8a868, 0x5a7a4a, 0xe8d8c0, 0x6a4a6a]) }); } }
  for (const [x, z] of [[-0.6, 22.42], [2.75, 22.42]] as const) { for (let i = 0; i < 8; i++) h.box("enamel", x - 0.28 + i * 0.08, 0.12, z, 0.055, 0.56, 0.1, { solid: false, tint: 0xe8e0d4 }); }
  h.box("wood", 5.3, 0, 26.4, 0.6, 0.78, 1.1, { tint: 0xa87048 }); h.prop("classic_laptop", 5.3, 0.78, 26.4, -Math.PI / 2); h.prop("plastic_monobloc_chair_01", 4.6, 0, 26.4, Math.PI / 2);
  for (const [x, w, hh, t] of [[-0.9, 0.6, 0.8, 0x5a8a90], [0.0, 0.4, 0.5, 0xd8a868]] as const) { h.box("wood", x, 1.25, 29.6, w, hh, 0.04, { solid: false, tint: 0x6a4a30 }); h.box("cloth", x, 1.3, 29.575, w - 0.1, hh - 0.1, 0.01, { solid: false, bevel: 0, tint: t }); }
 tub(h, -3.4, 0, 26.7, 0.28, undefined, 1.5);
  for (const [x, y, z, w, hh, t] of [[-3.96, 1.6, 25.6, 0.7, 0.9, 0xc87850], [-3.96, 1.6, 32.9, 0.5, 0.6, 0x5a8a90]] as const) { h.box("wood", x, y - hh / 2, z, 0.04, hh, w, { solid: false, tint: 0x6a4a30 }); h.box("cloth", x + 0.025, y - hh / 2 + 0.05, z, 0.01, hh - 0.1, w - 0.1, { solid: false, bevel: 0, tint: t }); }
  pendant(h, -2.3, 2.68, 25.6, 0.35, 12); h.sign(N ? "nobody" : "moth", 1.8, 1.75, 29.615, Math.PI, N ? 1 : 0.18);
}

// ---------------------------------------------------------------- east side

function eastRoofs(h: Half) {
  const one = h.by(FLAKED, TAN), two = h.by(ROSE, BRICK), three = h.by(TAN, OCHRE), N = h.s > 0;
  // spawn end: a garden on one side of town, a party on the other
  mass(h, { x0: 11, x1: 24, z0: 34, z1: 50, top: 0, paint: one, rows: [-2.1], faces: ["x-", "z-"], skip: { "x-": [[35, 47]] }, bands: [-3.05] });
  roof(h, { x0: 11, x1: 24, z0: 34, z1: 50, y: 0, paint: one, bare: ["z1"], gaps: [{ side: "x0", at: 43, w: 1.6 }, { side: "x0", at: 36.2, w: 1.5 }, { side: "z0", at: 13, w: 1.5 }, { side: "z0", at: 18.5, w: 2.8 }] });
  takeoff(h, 17.2, 19.8, 0, 34.06, 34.2); hut(h, 17.4, 20.0, 0, 46.4, 48.9, 2.5, one, { side: "x-", at: 47.6 }, false); aerial(h, 19.4, 2.64, 48.3, 3.2, 0.7);
  chimney(h, 23.2, 0, 41.0, 2.2); vent(h, 15.4, 0, 48.6); skylight(h, 19.4, 0, 38.0, 1.8, 2.4);
  if (N) garden(h); else party(h);
  mass(h, { x0: 11, x1: 24, z0: 16, z1: 31, top: 2, paint: two, rows: [-2.0, 0.35], high: 1.25, faces: ["x-", "z-", "z+"], balconies: 0.45, bands: [-2.85, -0.45], skip: { "z-": [[19.4, 24]], "z+": [[11, 14]] } });
  roof(h, { x0: 11, x1: 24, z0: 16, z1: 31, y: 2, paint: two, gaps: [{ side: "x0", at: 29, w: 1.5 }, { side: "z1", at: 13, w: 1.5 }, { side: "z1", at: 18.5, w: 2.8 }, { side: "z0", at: 22, w: 1.5 }, { side: "z0", at: 16, w: 2.8 }] });
  takeoff(h, 14.7, 17.3, 2, 16.06, 16.2); ramp(h, "tread", [13, 2, 30.95], [13, 0, 34.05], 1.45, { rails: true }); ramp(h, "tread", [22, 0, 12.95], [22, 2, 16.05], 1.45, { rails: true });
  hut(h, 16.4, 18.8, 2, 22.6, 25.0, 2.45, two, { side: "x-", at: 23.8 }, false); leanTo(h, 23.6, 20.4, 2, 25.6, 29.4, 2.5, 2.0, h.by(0xf0c8b8, 0xc8dcd8)); h.prop("painted_wooden_cabinet", 23.3, 2, 27.4, -Math.PI / 2); h.prop("tool_cart", 21.2, 2, 28.4, 0.4);
  chimney(h, 11.9, 2, 24.6, 1.8, 0.7, 1.2, two); chimney(h, 23.2, 2, 19.4, 2.0); vent(h, 13.6, 2, 19.0); vent(h, 14.4, 2, 19.4, 0.55); aerial(h, 17.6, 4.59, 23.4, 3.0); dish(h, 12.0, 2, 17.0, 2.2); planter(h, 14.0, 2, 26.6, 2.4, 0.6, 0xe8b04a); aircon(h, 20.4, 2.1, 18.6, 1.2);
  laundry(h, [18.9, 4.3, 22.8], [23.8, 4.1, 21.4]); h.box("enamel", 23.75, 2, 21.4, 0.07, 2.2, 0.07, { tint: IRON });
  corner(h, three);
}

function garden(h: Half) {
  planter(h, 14.2, 0, 40.0, 3.0, 0.7, 0xd8506a); planter(h, 21.6, 0, 43.4, 0.8, 3.0, 0xe8b04a); planter(h, 15.0, 0, 45.4, 2.6, 0.7);
  leanTo(h, 23.6, 20.8, 0, 34.6, 38.0, 2.4, 1.9, 0xc8dcd8); h.box("wood", 23.2, 0, 36.2, 0.6, 0.8, 2.6); for (let i = 0; i < 5; i++) tub(h, 23.2, 0.8, 35.2 + i * 0.5, 0.13, i % 2 ? 0xd8506a : undefined);
  h.ware("garden_gnome", 14.6, 0, 39.2, 0.9); h.ware("watering_can_metal_01", 20.8, 0, 42.6, 2.0); tub(h, 12.2, 0, 41.4, 0.36, 0xc06fb8, 1.4); tub(h, 12.0, 0, 46.4, 0.32, undefined, 1.2); tub(h, 22.9, 0, 47.8, 0.36, 0xe8b04a, 1.5);
  h.prop("plastic_monobloc_chair_01", 21.9, 0, 39.8, 2.4); h.prop("wooden_ladder", 17.0, 0, 48.9, 0.2);
}
function party(h: Half) {
  for (const [x, z] of [[12, 38.4], [22.8, 38.4], [12, 46.8], [22.8, 46.0]] as const) { h.cyl("enamel", x, 0.0, z, 0.035, 0.03, 2.9, 8, { tint: IRON }); h.box("concrete", x, 0, z, 0.42, 0.2, 0.42); }
  bulbs(h, [12, 2.85, 38.4], [22.8, 2.85, 46.0], 16, 0.5); bulbs(h, [22.8, 2.85, 38.4], [12, 2.85, 46.8], 16, 0.5); bulbs(h, [12, 2.85, 38.4], [22.8, 2.85, 38.4], 13, 0.4, 5);
  h.prop("wooden_table_02", 15.2, 0, 39.8, 0.05); h.prop("boombox", 15.2, 0.81, 39.8, 0.3); h.prop("outdoor_table_chair_set_01", 21.4, 0, 42.4, 0.6); h.prop("plastic_monobloc_chair_01", 13.6, 0, 40.4, 1.2); h.prop("plastic_monobloc_chair_01", 13.0, 0, 45.6, 2.2); h.prop("Barrel_01", 14.6, 0, 45.4, 0.6); h.prop("plastic_crate_02", 14.9, 0, 46.6, 0.3); planter(h, 21.6, 0, 47.6, 2.6, 0.7);
  h.sign("dancing", 17.38, 1.75, 46.9, -Math.PI / 2, 1);
}

/** Low corner building by the hotel: a cafe in the street, pigeons or washing on the roof, a shack up in the corner. */
function corner(h: Half, p: Paint) {
  const N = h.s > 0, k = h.k, X0 = 11, X1 = 24, Z0 = -7, Z1 = 13, I = 17.5, C = -3.2, o = { bevel: 0, tint: p.tint };
  h.slab(p.surf, I, X1, ST, C, Z0 + 0.24, Z1 - 0.24, { ...o, draw: N ? { min: [0.018, 0, 0] } : { max: [-0.018, 0, 0] } }); h.slab(p.surf, X0 + 0.24, I, ST, C, 4, Z1 - 0.24, o); h.slab(p.surf, X0 + 0.24, 13.75, ST, C, Z0 + 0.24, -5, o); h.slab(p.surf, 15.25, I, ST, C, Z0 + 0.24, -5, o); h.slab(p.surf, 13.75, 15.25, ST + 2.3, C, Z0 + 0.24, -5, o);
  h.slab(p.surf, X0 + 0.24, X1, C, -0.26, Z0 + 0.24, Z1 - 0.24, o);
  const doors: Opening[] = [{ at: 2.2, w: 1.6, h: 2.3 }, { at: -3.3, w: 1.6, h: 2.3 }, { at: -0.55, w: 2.9, h: 1.55, sill: 0.95 }], back: Opening[] = [{ at: 14.5, w: 1.5, h: 2.3 }];
  facade({ h, side: "x-", at: X0, a: Z0, b: Z1, y0: ST, y1: 0, paint: p, rows: [-2.1], holes: doors, balconies: 0.4, skip: [[-7, -6.8]] });
  facade({ h, side: "z-", at: Z0, a: X0 + 0.24, b: X1, y0: ST, y1: 0, paint: p, rows: [], holes: back }); facade({ h, side: "z+", at: Z1, a: X0 + 0.24, b: X1, y0: ST, y1: 0, paint: p, rows: [-2.1] });
  const west: Face = { h, side: "x-", at: X0 }, south: Face = { h, side: "z-", at: Z0 }; cornice(west, Z0, Z1, 0); cornice({ h, side: "z+", at: Z1 }, X0, X1, 0); cornice(south, X0, X1, 0, 0.12);
  for (const g of doors) surround(west, g.at, ST + (g.sill ?? 0), g.w, g.h, !!g.sill, 0.24); surround(south, 14.5, ST, 1.5, 2.3, false, 0.24); on(west, TRIM, 3, -3.05, 0.03, 20, 0.14, 0.08, { tint: STONE });
  // cafe
  h.slab("floorTile", X0, I, ST - 0.02, ST + 0.012, -5, 4, { bevel: 0, tint: h.by(0xd8b0a0, 0xa8c0b8) }); h.slab("limewash", X0 + 0.24, I, C - 0.05, C, -5, 4, { bevel: 0, tint: 0xf0e4d0, draw: N ? { max: [0.018, 0, 0.018] } : { min: [-0.018, 0, -0.018] } });
  for (const [m, y0, y1, t] of [["whiteTile", ST, -4.7, h.by(0xc8e0d4, 0xe8d0b0)], ["limewash", -4.7, C, 0xf0d8b8]] as const) {
    lining(h, m, t, "z", X0 + 0.27, -5, 4, y0, y1, doors.map((g) => ({ ...g, sill: ST + (g.sill ?? 0) - y0 })).filter((g) => g.sill + g.h > 0).map((g) => (g.sill < 0 ? { ...g, sill: 0, h: g.h + g.sill } : g))); h.slab(m, I - 0.05, I, y0, y1, -5, 4, { bevel: 0, tint: t }); h.slab(m, X0 + 0.3, I - 0.05, y0, y1, 3.95, 4, { bevel: 0, tint: t });
    h.wall(m, "x", -4.975, X0 + 0.3, I - 0.05, y0, y1, 0.05, [{ at: 14.5, w: 1.5, h: m === "whiteTile" ? 1.3 : 1.0 }], { tint: t });
  }
  h.box("wood", 15.1, ST, 1.0, 0.6, 1.05, 3.2, { tint: 0xb87850 }); h.box("granite", 15.1, ST + 1.05, 1.0, 0.76, 0.06, 3.4); h.prop("CoffeeCart_01", 16.9, ST, 1.4, -Math.PI / 2); for (const y of [1.35, 1.8]) { h.box("woodLight", 17.3, ST + y, 1.6, 0.26, 0.04, 3.4, { solid: false }); for (let i = 0; i < 9; i++) if (k.rand() < 0.8) h.cyl("enamel", 17.28, ST + y + 0.04, 0.2 + i * 0.34, 0.06, 0.07, k.rand(0.1, 0.22), 8, { solid: false, tint: k.pick([0xf0e8d8, 0xc87850, 0x4a7a70]) }); }
  for (const [x, z] of [[12.7, -0.6], [16.4, -3.2]] as const) { h.cyl("enamel", x, ST, z, 0.24, 0.04, 0.05, 14, { tint: IRON }); h.cyl("enamel", x, ST, z, 0.03, 0.03, 0.74, 8, { tint: IRON }); h.cyl("granite", x, ST + 0.74, z, 0.4, 0.4, 0.04, 22); h.prop("plastic_monobloc_chair_01", x, ST, z + 0.75, Math.PI); h.ware("jug_01", x + 0.1, ST + 0.78, z, 1); }
  for (const z of [-0.1, 1.9]) pendant(h, 15.1, C - 0.05, z, 0.5, 15, h.by(0x3f6a60, 0xb8543c)); pendant(h, 13.0, C - 0.05, -3.2, 0.5, 14);
  h.sign(N ? "nobody" : "pigeons", 14.0, ST + 1.95, 3.93, Math.PI, 0.9);
  instead(k, () => { on(west, "enamel", -0.55, ST + 2.72, 0.08, 4.3, 0.84, 0.16, { tint: 0x3a3a3e }); { const q = spot(west, -0.55, ST + 3.12, 0.17); h.sign("cafe", ...q, -Math.PI / 2); } }, (g) => { const w: Face = { h: new Half(g, h.s), side: "x-", at: X0 }, q = spot(w, -0.55, ST + 2.48, 0.19); on(w, "enamel", -0.55, ST + 2.27, 0.12, 2.3, 0.42, 0.12, { tint: 0x3a3a3e }); w.h.sign("cafe", ...q, -Math.PI / 2, 0.52); }); wallLamp(h, "x-", X0, 0.9, ST + 2.5, 18);
  shopfront(h, "x-", X0, 7.2, 2.6, "shutter"); shopfront(h, "x-", X0, 10.8, 1.1, "door");
  // roof
  roof(h, { x0: X0, x1: X1, z0: Z0, z1: Z1, y: 0, paint: p, gaps: [{ side: "x0", at: 11, w: 1.6 }, { side: "x0", at: 2.4, w: 2.4 }, { side: "z0", at: 11.95, w: 1.35 }, { side: "z1", at: 22, w: 1.5 }, { side: "z1", at: 16, w: 2.8 }] }); takeoff(h, 11.06, 11.2, 0, 1.3, 3.5);
  ramp(h, "tread", [5.9, 0, 11], [11.1, 0, 11], 1.45, { rails: true });
  const Y = 2.3, q = h.by(CREAM, TEAL); h.slab(q.surf, 19, 23.7, 0, Y - 0.2, -6.98, -3.5, { bevel: 0.02, tint: q.tint }); h.slab("zinc", 18.85, 23.72, Y - 0.2, Y, -7, -3.35, { bevel: 0.02, tint: 0xc8bcb8 });
  const shack: Face = { h, side: "z+", at: -3.5 }; on(shack, "shutter", 22.4, 0, 0.02, 1.05, 2.0, 0.06, { tint: 0x9fc0b8 }); on(shack, "winWarm", 21.3, 1.0, 0.012, 0.6, 0.7, 0.02); surround(shack, 21.3, 1.0, 0.6, 0.7, true, 0.02);
  fireStairs(h, 19.9, 0, -0.15, "z-", 1.45, 3.32, Y); for (const y of [0.92, 0.5]) { h.slab("enamel", 19.0, 19.04, Y + y, Y + y + 0.04, -7, -3.5, { bevel: 0, tint: IRON }); h.slab("enamel", 20.7, 23.7, Y + y, Y + y + 0.04, -3.52, -3.48, { bevel: 0, tint: IRON }); } for (const [x, z] of [[19.02, -6.9], [19.02, -5.2], [19.02, -3.5], [20.72, -3.5], [22.2, -3.5], [23.66, -3.5]] as const) h.box("enamel", x, Y, z, 0.04, 0.95, 0.04, { solid: false, bevel: 0, tint: IRON });
  hut(h, 14.4, 16.9, 0, 4.4, 7.0, 2.5, p, { side: "z-", at: 15.6 }, false); aerial(h, 15.4, 2.64, 6.2, 3.4, 1.9); chimney(h, 23.1, 0, 8.6, 1.9); chimney(h, 12.0, 0, -4.2, 1.7, 0.7, 1.1, p); vent(h, 17.8, 0, 9.4); vent(h, 13.2, 0, 7.6, 0.6); skylight(h, 14.2, 0, -1.2, 1.8, 2.4); planter(h, 19.2, 0, 11.4, 2.6, 0.6, 0xd8506a); dish(h, 22.9, 0, 11.6, 2.0);
  if (N) { pigeonLoft(h, 20.4, 0, 4.6); h.sign("pigeons", 15.0, 1.6, 4.385, Math.PI, 1); h.prop("concrete_cat_statue", 18.6, 0, 3.6, 0.4); for (let i = 0; i < 7; i++) pigeon(h, k.rand(18.6, 22), 0, k.rand(1.4, 3.4), k.rand(0, 6)); laundry(h, [17.0, 2.35, 8.6], [23.8, 2.3, 8.2]); }
  else { for (const z of [2.4, 5.0]) { for (const x of [18.2, 23.7]) { h.box("wood", x, 0, z, 0.09, 2.3, 0.09); h.box("wood", x, 2.2, z, 0.09, 0.07, 0.7, { solid: false }); } laundry(h, [18.2, 2.22, z], [23.7, 2.22, z]); laundry(h, [18.2, 2.22, z + 0.33], [23.7, 2.22, z + 0.33], 0.22, 1.8); } h.ware("wicker_basket_01", 20.6, 0, 3.7, 0.5); }
}

// ---------------------------------------------------------------- streets

/** West street and the alleys off it, with the stairs back up. */
function lane(h: Half) {
  const N = h.s > 0;
  fireStairs(h, -10.25, ST, 34.5, "z+", 1.4, 4.3, 3); landing(h, -10.98, -9.5, -3, 38.75, 40.25, ["x1"]); fireStairs(h, -10.25, -3, 40.2, "z+", 1.4, 4.3, 3);
  landing(h, -11.02, -5.98, 0, 44.45, 46.0, ["z1"]); h.slab("enamel", -9.5, -5.98, 0.92, 0.965, 44.46, 44.5, { bevel: 0, tint: IRON }); h.slab("enamel", -9.5, -5.98, 0.5, 0.53, 44.46, 44.5, { bevel: 0, tint: IRON });
  for (const [z, y] of [[38.8, -3], [40.2, -3], [44.5, 0], [45.9, 0]] as const) h.box("enamel", -9.56, ST, z, 0.09, y - 0.1 - ST, 0.09, { tint: IRON });
  // stairs in the side alley, up to the corner roof
  fireStairs(h, -22.6, ST, 7.75, "x+", 1.4, 4.3, 3); landing(h, -18.35, -16.85, -3, 7.02, 8.45, ["z1"]); fireStairs(h, -16.9, -3, 7.75, "x+", 1.4, 4.3, 3); landing(h, -12.65, -11.2, 0, 6.98, 8.45, ["z1", "x1"]);
  for (const x of [-18.3, -16.9, -12.6, -11.25]) h.box("enamel", x, ST, 8.4, 0.09, x < -15 ? 2.9 : 5.9, 0.09, { tint: IRON });
  shopfront(h, "x+", -11, 48.3, 1.1, "door"); shopfront(h, "x+", -11, 32.5, 1.1, "door"); window(h, "x+", -11, 25.4, 3.2, h.by("bread", "keys"), h.by("bread", "keys")); shopfront(h, "x+", -11, 21.2, 2.4, "shutter"); shopfront(h, "x+", -11, 16.7, 2.6, "shutter");
  shopfront(h, "x-", -6, 47.6, 2.4, "shutter"); window(h, "x-", -6, 42.0, 3.0, h.by("clocks", "tailor")); shopfront(h, "x-", -6, 30.0, 2.4, "shutter"); shopfront(h, "x-", -6, 24.6, 1.1, "door");
  wallLamp(h, "x-", -6, 36.7, ST + 3.2); wallLamp(h, "x-", -6, 27.2, ST + 3.0); wallLamp(h, "x+", -11, 19.4, ST + 3.1); wallLamp(h, "x+", -11, 47, ST + 3.1, 20); wallLamp(h, "x-", -6, 4.6, ST + 3.0); wallLamp(h, "z-", 10, -16.0, ST + 3.0, 20); wallLamp(h, "z+", 28, -17, ST + 3.0, 16);
  h.prop("covered_car", -7.15, ST, 20.4, 0.03); trashCan(h, -10.4, ST, 29.4, 0.7); h.prop("trashbag", -10.5, ST, 28.6, 1.0); h.prop("trashbag", -11.6, ST, 29.8, 2.3); h.prop("wooden_crate_02", -10.5, ST, 14.8, 0.1); h.prop("wooden_crate_01", -10.5, ST, 13.9, 0.4); h.prop("concrete_road_barrier", -9.4, ST, 7.0, 0.25); h.prop("utility_box_02", -6.35, ST, 8.2, -Math.PI / 2); h.prop("old_tyre", -14.0, ST, 9.7, 0.3); h.prop("Barrel_01", -19.0, ST, 9.5, 0); h.prop("barrel_03", -19.8, ST, 9.55, 0.7);
  h.prop("steel_frame_shelves_01", -22.6, ST, 30.55, Math.PI); h.prop("sofa_02", -19.6, ST, 30.4, Math.PI); h.prop("cardboard_box_01", -17.6, ST, 30.4, 0.5); h.prop("cardboard_box_01", -17.2, ST, 30.6, 1.4);
  h.prop("concrete_road_barrier", -8.0, ST, 32.4, 0.1); h.prop("wooden_crate_02", -6.6, ST, 40.6, 0.2); h.prop("wooden_crate_02", -6.6, ST + 0.45, 40.7, 0.3, 0.8);
  clutter(h, "x+", -11, 37.4, 0, ["nobody", "slipper", "dancing"]); clutter(h, "x+", -11, 22.8, 2); clutter(h, "x+", -11, 18.6, 4.4, ["tejados"]); clutter(h, "x-", -6, 44.6, 0, ["pigeons"], { posters: [[-0.55, 1.65]] }); clutter(h, "x-", -6, 22.6, 3); clutter(h, "x-", -6, 6.9, 5.9, ["nobody", "tejados"]); clutter(h, "z-", 10, -13.4, 4.4, ["slipper"]); clutter(h, "z+", 28, -20.2, 2, ["nobody"]);
  stall(h, -7.5, 16.1, N ? 0xd96b5a : 0x8fb7c9);
  for (const [z, y] of [[33.4, -1.2], [22.6, -0.4], [17.2, -0.8], [5.5, -1.2]] as const) laundry(h, [-10.9, y, z], [-6.1, y + 0.2, z + 0.4], 0.12);
  for (const [z, y] of [[36.6, 1.8], [20.4, 3.4], [8.6, 3.8]] as const) h.cable([-11, y, z], [-6, y + 0.4, z - 0.6], 0.35, 0.014);
}
/** Barrow with a striped awning, shut for the night. */
function stall(h: Half, x: number, z: number, tint: number) {
  h.box("wood", x, ST + 0.55, z, 1.5, 0.4, 1.9, { tint: 0xd8b890 }); for (const a of [-0.65, 0.65]) for (const b of [-0.8, 0.8]) h.box("wood", x + a, ST, z + b, 0.08, 2.25, 0.08, { tint: 0xb89060 });
  h.drape([x - 0.95, ST + 2.35, z - 1.1], [x - 0.95, ST + 2.35, z + 1.1], [x + 0.95, ST + 2.1, z + 1.1], [x + 0.95, ST + 2.1, z - 1.1], 0.06, [tint, 0xf4ede0], 8); for (let i = 0; i < 4; i++) h.prop("plastic_crate_02", x - 0.35 + (i % 2) * 0.7, ST + 0.95, z - 0.5 + (i >> 1) * 0.9, i, 0.9);
}

/** East street, the other stairs, and the alleys round the middle blocks. */
function eastLane(h: Half) {
  fireStairs(h, 10.25, ST, 47, "z-", 1.4, 4.3, 3); landing(h, 9.5, 10.98, -3, 41.25, 42.75, ["x0"]); fireStairs(h, 10.25, -3, 41.3, "z-", 1.4, 4.3, 3); landing(h, 9.5, 11.02, 0, 35.4, 37.05, ["x0", "z0"]);
  for (const [z, y] of [[42.7, -3], [41.3, -3], [37, 0], [35.5, 0]] as const) h.box("enamel", 9.56, ST, z, 0.09, y - 0.1 - ST, 0.09, { tint: IRON });
  ramp(h, "tread", [5.9, 0, 43], [11.1, 0, 43], 1.5, { rails: true });
  shopfront(h, "x-", 11, 48.8, 1.1, "door"); shopfront(h, "x-", 11, 34.7, 0.9, "door"); shopfront(h, "x-", 11, 28.4, 2.6, "shutter"); window(h, "x-", 11, 22.6, 3.2, h.by("keys", "wash"), h.by("keys", "wash")); shopfront(h, "x-", 11, 18.4, 1.1, "door");
  window(h, "x+", 6, 46.0, 3.0, h.by("radio", "pharmacy")); shopfront(h, "x+", 6, 41.6, 1.1, "door"); wallLamp(h, "x+", 6, 40.8, ST + 3.1); wallLamp(h, "x+", 6, 23.4, ST + 3.1, 18); wallLamp(h, "x-", 11, 30.7, ST + 3.1); wallLamp(h, "x-", 11, 16.6, ST + 3.1, 18); wallLamp(h, "z+", 19, 1.6, ST + 3.0, 22); wallLamp(h, "z-", 40, -2.4, ST + 3.0, 22); wallLamp(h, "z-", 22, -3.4, ST + 2.6, 20); wallLamp(h, "z-", 34, 15.2, ST + 3.0, 18); wallLamp(h, "z+", 13, 14.6, ST + 3.0, 18);
  { const f: Face = { h, side: "x+", at: 6 }; on(f, "enamel", 30.2, ST + 2.72, 0.08, 4.3, 0.84, 0.16, { tint: 0x3a3a3e }); h.sign("wash", ...spot(f, 30.2, ST + 3.14, 0.17), Math.PI / 2); instead(h.k, () => { on(f, "winDim", 30.2, ST + 0.7, 0.03, 3.2, 1.6, 0.04); for (let i = 0; i < 4; i++) { on(f, "enamel", 29.0 + i * 0.8, ST + 0.7, 0.054, 0.66, 0.92, 0.01, { tint: 0xc8d0d0 }); const q = spot(f, 29.0 + i * 0.8, ST + 1.14, 0.062); h.box("rubber", q[0], q[1], q[2], 0.01, 0.4, 0.4, { solid: false, bevel: 0.1 }); } for (let i = 0; i <= 4; i++) on(f, "enamel", 28.6 + i * 0.8, ST + 0.65, 0.07, 0.07, 1.7, 0.07, { tint: 0xc8d0d0 }); for (const q of [0.62, 2.3]) on(f, "enamel", 30.2, ST + q, 0.07, 3.3, 0.08, 0.1, { tint: 0xc8d0d0 }); }, (g) => shop(g, facing({ h: new Half(g, h.s), side: "x+", at: 6 }), 30.2 * h.s, ST, 3.2, "wash", { deep: 0.2, other: h.s < 0, bare: true })); }
  h.prop("concrete_road_barrier", 7.4, ST, 9.6, 0.2); h.prop("covered_car", 9.9, ST, 25.6, 0.02); h.prop("concrete_road_barrier", 7.0, ST, 35.0, -0.15); h.prop("trashbag", 10.4, ST, 14.4, 0.4); trashCan(h, 10.4, ST, 15.2, 2.0); h.prop("trashbag", 11.8, ST, 14.0, 1.7); h.prop("Barrel_01", 11.6, ST, 32.0, 0); h.prop("wooden_crate_02", 14.4, ST, 33.3, 0.4); h.prop("wooden_crate_01", 14.2, ST, 31.6, 1.4); h.prop("small_lpg_tank", 17.0, ST, 13.6, 0); h.prop("small_lpg_tank", 17.5, ST, 13.6, 1);
  aircon(h, 3.0, ST + 2.7, 19.35, 0, 0.8); h.prop("trashbag", 3.6, ST, 19.7, 0.2); trashCan(h, 4.5, ST, 19.8, 0.9); h.prop("plastic_crate_02", -3.4, ST, 39.5, 0.3); h.prop("plastic_crate_02", -3.4, ST + 0.28, 39.5, 0.5); h.prop("wooden_crate_02", 4.6, ST, 39.2, 0.1); h.prop("barrel_03", -5.2, ST, 19.6, 0);
  for (const [z, y] of [[32.4, -0.8], [19.6, -0.6], [12.8, -1.4]] as const) laundry(h, [6.1, y, z], [10.9, y + 0.2, z - 0.4], 0.12); laundry(h, [3.9, -1.5, 19.1], [3.6, -1.4, 21.9], 0.1); laundry(h, [-3.4, -1.3, 37.1], [-3.2, -1.4, 39.9], 0.1);
  clutter(h, "x-", 11, 45.4, 0, ["dancing", "tejados"]); clutter(h, "x-", 11, 30.2, 2, []); clutter(h, "x-", 11, 20.6, 2, ["pigeons"], { box: -0.4, posters: [[-1.0, 1.65]] }); clutter(h, "x-", 11, 8.9, 0, ["nobody"]); clutter(h, "x+", 6, 43.6, 0); clutter(h, "x+", 6, 14.6, 0, ["slipper", "nobody"], { posters: [[-0.46, 1.25], [-0.46, 2.05]] }); clutter(h, "z+", 19, -3.4, 0, ["tejados"]); clutter(h, "z-", 40, 3.2, 0, ["pigeons", "slipper"]); clutter(h, "z-", 34, 17.4, 0, ["nobody"]);
  h.sign("street", 6.03, ST + 2.6, 22.2, Math.PI / 2);
}

/** What's on the street walls besides windows. A picture only, and different on the two halves wherever they'd be seen one after the other. */
function fronts(h: Half) {
  seen(h.k, (g) => {
    const q = new Half(g, h.s), on_ = (side: Dir, at: number) => facing({ h: q, side, at }), u = (z: number) => z * h.s, A = on_("x-", -6), B = on_("x+", -11), C = on_("x-", 11), D = on_("x+", 6);
    const door = (f: ReturnType<typeof on_>, z: number, w: number, n: string, tint: number, kind: "panels" | "double" | "studs", bells = false) => frontDoor(f, u(z), ST, w, n, tint, kind, bells);
    // west street, both sides
    door(A, 24.6, 1.1, h.by("14", "31"), h.by(0x2f6a64, 0xc8963c), h.by("double", "panels"), true); rolled(A, u(47.6), ST, 2.4, h.by("bicycles", "wine"), h.by(0x3a6a8a, 0x7a3040)); rolled(A, u(30), ST, 2.4, h.by("piano", "removals"), h.by(0x5a3a5a, 0x2f5a6a), { low: h.by(undefined, "heart") }); rolled(A, u(16.4), ST, 2.6, h.by("ice", "noParking"), 0x8a9a98);
    door(B, 48.3, 1.1, h.by("9", "26"), h.by(0xb8862f, 0x3a5a88), "panels", true); door(B, 32.5, 1.1, h.by("7", "24"), h.by(0x3f5f8a, 0x8a3030), h.by("studs", "double")); rolled(B, u(21.2), ST, 2.4, h.by("carpenter", "wedding"), h.by(0x4a6a4a, 0x9a5a6a)); rolled(B, u(16.7), ST, 2.6, h.by("noParking", "bicycles"), h.by(0xa8a090, 0x3a6a5a), { low: h.by("arrow", undefined) });
    painting(B, u(35.35), ST + 3.6, 3.4, h.by("matches", "lastCoffee"), { much: 0.85 }); grate(B, u(44.6), ST); grate(B, u(40.7), ST, 1.0); airBrick(B, u(42.6), ST + 1.9); painting(B, u(43.4), ST + 1.2, 0.95, "arrow", { tint: h.by(0xf0e4cc, 0x2a3a3a) });
    grate(A, u(27.3), ST, 0.9, 0.004); airBrick(A, u(33.0), ST + 2.1); airBrick(A, u(26.3), ST + 2.2); plate(A, u(33.6), ST + 1.4, 0.5, h.by(ART.rain, ART.noonish));
    // east street
    door(C, 48.8, 1.1, h.by("40", "3"), h.by(0x7a2f3a, 0x2f6a5a), "double"); door(C, 34.7, 0.9, h.by("38", "5"), h.by(0x3a6a5a, 0xb87a3a), "studs"); door(C, 18.4, 1.1, h.by("34", "11"), h.by(0xc8a04a, 0x35507a), "panels", true); rolled(C, u(28.4), ST, 2.6, h.by("wine", "carpenter"), h.by(0x6a2f48, 0x3f6a48)); door(C, 10.8, 1.1, h.by("32", "13"), h.by(0x3f6a8a, 0x6a3a52), h.by("panels", "double")); rolled(C, u(7.2), ST, 2.6, h.by("removals", "piano"), h.by(0x3a5a78, 0x6a4a38), { low: h.by("heart", undefined) });
    grate(C, u(44.4), ST); grate(C, u(39.6), ST, 1.0); airBrick(C, u(41.4), ST + 2.0); tiled(C, u(35.5), u(43.4), ST + 0.5, 0.75, h.by(0x8ab0a8, 0xe0c088), h.by(0x2f5a5a, 0x8a4a30));
    door(D, 41.6, 1.1, h.by("19", "28"), h.by(0x8a3a30, 0x2f5a7a), h.by("panels", "studs")); rolled(D, u(16.8), ST, 2.4, h.by("wedding", "ice"), h.by(0x8a5a68, 0x4a7a8a), { low: h.by(undefined, "arrow") });
    const tile = h.by(0x9ac4c0, 0xe8dcc0), band = h.by(0x1f6a70, 0x2f7a5a); for (const [a, b] of [[22.25, 26.0], [34.4, 36.95]] as const) tiled(D, u(a), u(b), ST, 1.0, tile, band); for (const [a, b] of [[28.0, 28.32], [32.05, 32.4]] as const) tiled(D, u(a), u(b), ST, 1.0, tile, band); airBrick(D, u(35.7), ST + 2.1); plate(D, u(24.4), ST + 1.42, 0.62, ART.socks); grate(D, u(35.7), ST, 0.8, 0.03);
    // the far end of each street
    const E = on_("z-", 50); rolled(E, u(-8.5), ST, 2.6, h.by("removals", "ice"), h.by(0x7a4a34, 0x4a6a80), { low: h.by(undefined, "heart") }); rolled(E, u(8.5), ST, 2.6, h.by("noParking", "bicycles"), h.by(0x9a9484, 0x8a5a2f));
    // the alleys: a painted word or an old advert each, and plain wall between
    const side = (d: Dir, z: number) => on_(d, z), low = ST + 0.68, one = h.by("matches", "lastCoffee"), two = h.by("lastCoffee", "matches");
    painting(side("z-", 22), u(-2.7), low, 3.9, two, { much: 0.8 }); painting(side("z+", 19), u(2.6), ST + 1.3, 2.5, h.by("wine", "piano"), { much: 0.85, tint: h.by(undefined, 0x5a3a48) }); grate(side("z+", 19), u(0.4), ST);
    painting(side("z-", 40), u(-2.4), ST + 1.3, 2.7, h.by("bicycles", "carpenter"), { much: 0.8 }); grate(side("z-", 40), u(0.8), ST); airBrick(side("z+", 37), u(3.6), ST + 2.0); tiled(side("z+", 37), u(0.1), u(5.7), ST, 1.0, tile, band);
    painting(side("z+", 28), u(-15.6), low, 4.1, one, { much: 0.8 }); grate(side("z-", 31), u(-13.6), ST); painting(side("z-", 31), u(-17.4), ST + 1.3, 2.6, h.by("carpenter", "wine"), { much: 0.75 }); airBrick(side("z-", 31), u(-20.6), ST + 1.9);
    painting(side("z-", 10), u(-18.6), ST + 1.3, 2.7, h.by("noParking", "ice"), { much: 0.8 }); grate(side("z-", 10), u(-15.4), ST);
    painting(side("z+", 31), u(17.2), low, 4.1, two, { much: 0.8 }); grate(side("z+", 31), u(21.4), ST); painting(side("z-", 34), u(13.6), ST + 1.3, 2.4, h.by("ice", "bicycles"), { much: 0.85, tint: h.by(0x3a5a88, undefined) }); airBrick(side("z-", 34), u(20.8), ST + 1.9);
    painting(side("z-", 16), u(17.8), low, 4.1, one, { much: 0.8 }); grate(side("z-", 16), u(13.4), ST); painting(side("z+", 13), u(19.2), ST + 1.3, 2.6, h.by("piano", "removals"), { much: 0.8 }); airBrick(side("z+", 13), u(12.8), ST + 2.0);
    // the long red side of the hotel
    painting(D, u(5.9), ST + 0.66, 4.3, h.by("lastCoffee", "matches"), { much: 0.92 }); grate(D, u(3.2), ST); grate(D, u(8.2), ST, 0.7);
  });
}

function ground(k: Kit) {
  k.slab("asphalt", -24.3, 24.3, ST - 0.5, ST, -50.3, 50.3, { bevel: 0 });
  const strip = (m: SurfaceId, x0: number, x1: number, z0: number, z1: number, up: number, tint = 0xffffff) => k.slab(m, x0, x1, ST - 0.1, ST + up, z0, z1, { solid: false, bevel: 0.01, tint });
  for (const s of [-1, 1]) for (const [a, b] of [[6, 6.75], [10.25, 11]] as const) for (let z = -50; z < 50; z += 2) strip("slab", Math.min(s * a, s * b), Math.max(s * a, s * b), z, z + 1.985, 0.035, k.pick([0xffffff, 0xeee4dc, 0xd8d4d4]));
  for (const s of [-1, 1]) { for (const [z0, z1, x0, x1] of [[19, 22, -6, 6], [37, 40, -6, 6], [28, 31, -24, -11], [7, 10, -24, -11], [31, 34, 11, 24], [13, 16, 11, 24]] as const) strip("cobble", s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1), 0.018); for (const z of [6, 24, 41]) { k.cyl("tread", s * 8.6, ST, s * z, 0.42, 0.42, 0.016, 20, { solid: false }); } }
  strip("cobble", -6, 6, -1.7, 1.7, 0.018);
}

// ---------------------------------------------------------------- hotel

function hotel(k: Kit) {
  const T = 0.24, P = ROSE, RY = 5.9, H = [new Half(k, 1), new Half(k, -1)] as const, o = { bevel: 0, tint: P.tint };
  const win = [-6.3, -2.7, 2.7, 6.3];
  for (const h of H) {
    const holes: Opening[] = [{ at: 0, w: 3.4, h: 3.3 }, ...win.map((z) => ({ at: z, w: 1.5, h: 1.5, sill: 0.9 - ST }))], f: Face = { h, side: "x-", at: -6 }, front: Face = { h, side: "z+", at: 9 };
    facade({ h, side: "x-", at: -6, a: -9, b: 9, y0: ST, y1: RY, paint: P, rows: [-2.1, 3.85], high: 1.3, holes, every: 2.6, lit: 0.6, skip: [[-0.4, 0.4]] }); cornice(f, -9, 9, RY, 0.32);
    for (const y of [-2.95, -0.3, 3.1]) on(f, TRIM, 0, y, 0.03, 18, 0.16, 0.09, { tint: STONE }); for (const e of [-1, 1]) on(f, "blocks", e * 5.35, ST, 0.03, 7.3, 0.5, 0.08, { tint: 0xb8b0b0 });
    for (const z of win) { surround(f, z, 0.9, 1.5, 1.5, true, 0.3); casement(f, z, 0.9, 1.5, 1.5, 0xc85a6a); }
    const doors: Opening[] = [{ at: 3, w: 1.6, h: 2.35 }, { at: -0.6, w: 1.7, h: 1.45, sill: 0.9 }];
    facade({ h, side: "z+", at: 9, a: -5.76, b: 5.76, y0: 0, y1: RY, paint: P, rows: [3.85], high: 1.3, holes: doors, lit: 0.6, skip: [[-6, -4]] }); cornice(front, -6, 6, RY, 0.32); on(front, TRIM, 0.8, 3.1, 0.03, 10.4, 0.16, 0.09, { tint: STONE }); surround(front, 3, 0, 1.6, 2.35, false, 0.3); surround(front, -0.6, 0.9, 1.7, 1.45, true, 0.3); casement(front, -0.6, 0.9, 1.7, 1.45, 0xc85a6a);
    h.drape([1.6, 2.95, 9.1], [4.4, 2.95, 9.1], [4.4, 2.55, 10.5], [1.6, 2.55, 10.5], 0.03, [0xc85a6a, 0xf4e8dc], 9); for (const x of [1.62, 4.38]) h.cable([x, 2.95, 9.05], [x, 2.55, 10.5], 0, 0.015);
    // ground floor round the passage
    h.slab(P.surf, -6 + T, 6 - T, ST, -2.7, 2.0, 9, o); h.slab("whiteTile", -6 + 0.02, 6 - 0.02, ST, ST + 1.5, 1.7, 2.0, { bevel: 0, tint: 0xd8a8a0 }); h.slab("limewash", -6 + 0.02, 6 - 0.02, ST + 1.5, -2.7, 1.72, 2.0, { bevel: 0, tint: 0xf0d8c8 }); h.box(TRIM, 0, ST + 1.5, 1.69, 11.9, 0.08, 0.08, { solid: false, tint: STONE });
    k.arch(P.surf, "z", h.s * -5.88, 0, 3.4, -4.1, -2.7, 0.24, 0, P.tint);
    for (const x of [-3.6, 0.2]) { h.box(TRIM, x, -2.95, 0, 0.3, 0.25, 3.4, { solid: false, tint: STONE }); }
    h.sign("tejados", -2.0, ST + 2.1, 1.7 - 0.01, Math.PI, 1.2); trashCan(h, 4.2, ST, 1.2, 2);
    lobby(h, win, doors);
  }
  k.slab(P.surf, -6 + T, 6 - T, -2.7, -0.06, -9, 9, o); k.slab("floorTile", -6 + T, 6 - T, -0.06, 0, -9 + 0.02, 9 - 0.02, { bevel: 0, tint: 0xe8c0b0 }); k.slab("limewash", -5.7, 5.7, 2.94, 3, -8.7, 8.7, { bevel: 0, tint: 0xf4e4d4 }); k.slab(P.surf, -6 + T, 6 - T, 3, RY - 0.26, -9 + T, 9 - T, o);
  for (const x of [-3, 3]) { k.cyl("lampWarm", x, -3.12, 0, 0.13, 0.17, 0.12, 12, { solid: false }); k.cyl("enamel", x, -3.0, 0, 0.2, 0.04, 0.3, 12, { solid: false, tint: IRON }); k.lamp([x, -3.4, 0], 0xff9a70, 24, 9); }
  // front desk, back to back with the bar
  k.box("wood", 0, 0, 0.75, 3.8, 1.08, 0.5, { tint: 0xc07850 }); k.box("granite", 0, 1.08, 0.75, 4.0, 0.06, 0.72); k.box("wood", 0, 0, -0.75, 3.8, 1.08, 0.5, { tint: 0xc07850 }); k.box("granite", 0, 1.08, -0.75, 4.0, 0.06, 0.72); k.box("wood", 0, 0, 0, 4.2, 2.94, 0.3, { tint: 0xa86848 });
  for (const s of [-1, 1]) { for (const y of [1.4, 1.75, 2.1]) { k.box("woodLight", 0, y, s * 0.2, 3.4, 0.03, 0.14, { solid: false }); for (let i = 0; i < 12; i++) if (k.rand() < 0.75) { if (s > 0) { k.box("zinc", -1.55 + i * 0.28, y + 0.12, 0.17, 0.03, 0.12, 0.02, { solid: false, bevel: 0 }); k.box("cloth", -1.55 + i * 0.28, y + 0.05, 0.18, 0.05, 0.08, 0.015, { solid: false, bevel: 0, tint: 0xc85a6a }); } else k.cyl("enamel", -1.55 + i * 0.28, y + 0.03, -0.21, 0.035, 0.03, 0.22, 7, { solid: false, tint: k.pick([0x2f6a4a, 0x8c4a2a, 0xc8a050]) }); } } k.lamp([0, 2.3, s * 0.9], 0xffb080, 12, 6); }
  ware(k, "brass_vase_03", 1.5, 1.14, 0.75, 0); k.cyl("zinc", -0.6, 1.14, 0.8, 0.09, 0.02, 0.06, 12, { solid: false, tint: 0xe8c870 }); k.box("cloth", 0.3, 1.14, 0.78, 0.42, 0.04, 0.3, { solid: false, tint: 0x7a2f3a });
  // roof with the sign and a paddling pool
  const top = H[0]; roof(top, { x0: -6, x1: 6, z0: -9, z1: 9, y: RY, paint: P, ph: 0.65, gaps: [{ side: "z1", at: -5.2, w: 1.45 }, { side: "z0", at: 5.2, w: 1.45 }, { side: "z1", at: 2.5, w: 2.6 }, { side: "z0", at: -2.5, w: 2.6 }] }); for (const h of H) takeoff(h, 1.3, 3.7, RY, 8.8, 8.94);
  neon(k, "PALOMA", 0, RY + 1.35, 0, 1.05, 0.42);
  for (let i = 0; i < 7; i++) { const x = -4.5 + i * 1.5; k.box("enamel", x, RY, -0.02, 0.1, 3.5, 0.1, { tint: 0x4a3f3c }); } for (const y of [1.2, 2.35, 3.45]) k.box("enamel", 0, RY + y, 0, 9.2, 0.07, 0.06, { solid: false, tint: 0x4a3f3c });
  for (const s of [-1, 1]) for (const x of [-4.5, 0, 4.5]) k.box("enamel", x, RY + 0.95, s * 0.95, 0.06, 0.06, 2.6, { pitch: s * 0.8, solid: false, bevel: 0, tint: 0x4a3f3c });
  basin(k, "enamel", [4.2, RY, 4.8], [[1.15, 0], [1.2, 0.34], [1.15, 0.34], [1.11, 0.025], [0, 0.025]], 26, 0x6ab4c8); k.cyl("enamel", 4.2, RY, 4.8, 1.12, 1.12, 0.03, 26, { solid: false, tint: 0x8accd8 }); k.cyl("water", 4.2, RY + 0.22, 4.8, 1.12, 1.12, 0.03, 26, { solid: false }); ware(k, "rubber_duck_toy", 4.5, RY + 0.2, 4.5, 0.6, 1.3); k.prop("plastic_monobloc_chair_01", 4.9, RY, 6.5, -2.4);
  for (const h of H) { hut(h, -3.0, -0.6, RY, 3.0, 5.4, 2.4, P, { side: "x-", at: 4.2 }, false); vent(h, 4.9, RY, 2.4); vent(h, 5.0, RY, 1.6, 0.55); chimney(h, -5.0, RY, 2.2, 1.7, 0.7, 1.1, P); aerial(h, -1.2, RY + 2.54, 4.6, 2.6, h.by(0.5, 1.9)); aircon(h, 5.1, RY + 0.1, 7.8, -Math.PI / 2); }
  skylight(H[1], 2.4, RY, 5.2, 2.0, 1.6);
}
function lobby(h: Half, win: number[], doors: Opening[]) {
  lining(h, "rosePlaster", 0xffe8dc, "z", -5.73, -8.7, 8.7, 0, 2.94, win.map((z) => ({ at: z, w: 1.5, h: 1.5, sill: 0.9 }))); lining(h, "rosePlaster", 0xffe8dc, "x", 8.73, -5.7, 5.7, 0, 2.94, doors); h.box(TRIM, 3, -0.05, 8.9, 1.6, 0.056, 0.5, { tint: STONE, bevel: 0 });
  skirting(h, "z", -5.68, -8.7, 8.7, 0, [], 0x7a4a38); skirting(h, "x", 8.68, -5.7, 5.7, 0, [[2.2, 3.8]], 0x7a4a38);
  for (const x of [-3.7, 3.7]) { h.cyl(TRIM, x, 0, 3.6, 0.24, 0.21, 2.94, 18, { tint: STONE }); h.box(TRIM, x, 0, 3.6, 0.6, 0.18, 0.6, { tint: STONE }); h.box(TRIM, x, 2.74, 3.6, 0.62, 0.2, 0.62, { tint: STONE }); }
  h.box("cloth", 0.2, 0, 5.4, 4.0, 0.016, 3.0, { solid: false, bevel: 0, tint: 0x7a2f3a }); h.box("cloth", 0.2, 0.01, 5.4, 3.5, 0.012, 2.5, { solid: false, bevel: 0, tint: 0xc8a070 });
  h.prop("sofa_02", -0.4, 0, 6.9, Math.PI); h.prop("wooden_table_02", -0.4, 0, 5.0, 0); h.ware("antique_ceramic_vase_01", -0.4, 0.81, 5.0, 0); h.prop("potted_plant_02", -5.1, 0, 8.1, 0.4); h.prop("potted_plant_02", 5.1, 0, 4.5, 1.7);
  pendant(h, 0, 2.94, 5.2, 0.35, 26, 0xc8a050); pendant(h, 3.8, 2.94, 6.6, 0.3, 14, 0xc8a050); h.lamp([-4.6, 2.2, 2.0], 0xffa878, 10, 6);
}

// ---------------------------------------------------------------- the rest of the city

function edges(k: Kit) {
  const A = new Half(k, 1);
  // taller neighbours along the east
  for (const [z0, z1, top, paint, rows] of [[31, 50, 7.4, OCHRE, [1.0, 4.1]], [13, 31, 9.2, BRICK, [3.1, 6.1]], [-10, 13, 6.3, CREAM, [1.0, 3.7]], [-29, -10, 9.8, TEAL, [5.4, 7.6]], [-50, -29, 6.9, ROSE, [1.0, 3.8]]] as const) { mass(A, { x0: 24, x1: 32, z0, z1, top, paint, rows: [...rows], faces: ["x-"] }); k.slab("roof", 24.2, 32, top - 0.02, top + 0.1, z0 + 0.1, z1 - 0.1, { bevel: 0, solid: false }); chimney(A, 26, top, (z0 + z1) / 2 + 3, 1.8, 0.8, 1.6, paint); aerial(A, 27, top, z0 + 4, 3.2, k.rand(0, 3)); }
  // ends of the streets
  for (const s of [1, -1] as const) { const h = new Half(k, s); let i = 0;
    for (const [x0, x1, top] of [[-25, -11, 6.2], [-11, -6, 3.2], [-6, 6, 7.8], [6, 11, 4.2], [11, 25, 5.4]] as const) { const paint = [CREAM, OCHRE, TEAL, FLAKED, ROSE, TAN, BRICK][(i++ * 2 + (s > 0 ? 0 : 3)) % 7]!, street = x1 - x0 < 6; mass(h, { x0, x1, z0: 50, z1: 58, y0: ST, top, paint, rows: street ? [-2.2, 0.8] : [1.0, 3.6].filter((y) => y + 1.6 < top), high: 1.3, faces: ["z-"] }); if (street) { shopfront(h, "z-", 50, (x0 + x1) / 2, 2.6, "shutter"); wallLamp(h, "z-", 50, (x0 + x1) / 2 + 1.8, ST + 3.1, 18); } h.slab("roof", x0, x1, top - 0.02, top + 0.08, 50.3, 58, { bevel: 0, solid: false }); chimney(h, x0 + 2, top, 53, 1.6, 0.7, 1.2, paint); if (!street) aerial(h, x1 - 2, top, 54, 3); }
    // painted wall ads on the end blocks
    h.sign(h.by("orbit", "moth"), -15.6, 2.9, 49.9, Math.PI, 0.86);
  }
  // the block stands on a cliff, so to the west there is only air, then the lower town and the sea
  k.slab("blocks", -24.9, -24, -34, ST - 0.02, -58, 58, { bevel: 0, tint: 0xc8b8b0 }); for (let z = -54; z < 56; z += 9) k.slab("blocks", -25.7, -24.8, -34, -9.5, z, z + 1.4, { bevel: 0.03, tint: 0xb8a8a0 });
  for (const [z0, z1] of [[28, 31], [7, 10], [-34, -31], [-16, -13]] as const) {
    k.slab("blocks", -24.4, -24, ST, ST + 0.95, z0, z1, { bevel: 0, tint: 0xe0d0c4 }); k.slab(TRIM, -24.46, -23.94, ST + 0.95, ST + 1.05, z0, z1, { bevel: 0.02, tint: STONE });
    k.slab("enamel", -24.23, -24.18, ST + 1.4, ST + 1.45, z0, z1, { bevel: 0, tint: IRON }); for (let z = z0 + 0.1; z < z1; z += 0.4) k.box("enamel", -24.2, ST + 1.05, z, 0.03, 0.36, 0.03, { solid: false, bevel: 0, tint: IRON });
  }
  const block = (x: number, z: number, w: number, d: number, base: number, top: number) => { const P = k.pick([CREAM, ROSE, OCHRE, TAN, BRICK, FLAKED, TEAL]); k.box(P.surf, x, base, z, w, top - base, d, { solid: false, bevel: 0, tint: P.tint }); k.box("roof", x, top, z, w + 0.4, 0.25, d + 0.4, { solid: false, bevel: 0 });
    const windows = new Set<string>(), glow = (x: number, y: number, z: number, w: number, h: number, d: number) => { const m = k.rand() < 0.25 ? "winDim" : "winWarm", at = `${x},${y},${z},${w}`; if (!windows.has(at)) k.box(m, x, y, z, w, h, d, { solid: false, bevel: 0 }); windows.add(at); };
    for (let n = 0; n < (top - base) * 0.9; n++) { const y = top - 2.2 - Math.floor(k.rand(0, Math.max(1, (top - base - 2) / 2.9))) * 2.9; if (k.rand() < 0.5) glow(x - Math.sign(x) * (w / 2 + 0.02), y, z + Math.round(k.rand(-d / 2 + 1, d / 2 - 1)), 0.06, 1.3, 0.9); else glow(x + Math.round(k.rand(-w / 2 + 1, w / 2 - 1)), y, z - Math.sign(z) * (d / 2 + 0.02), 0.9, 1.3, 0.06); } };
  for (let i = 0; i < 46; i++) { const x = k.rand(36, 100), z = k.rand(-105, 105); block(x, z, k.rand(8, 14), k.rand(8, 14), -6, k.rand(3, 8) + (x - 30) * k.rand(0.06, 0.28)); }
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const z = s * k.rand(66, 115), x = k.rand(-60, 36); block(x, z, k.rand(8, 14), k.rand(8, 14), x < -24 ? -36 : -10, x < -24 ? k.rand(-13, -8) : k.rand(1, 8) + (Math.abs(z) - 60) * 0.12); }
  for (let i = 0; i < 60; i++) { const x = -k.rand(38, 105), z = k.rand(-110, 110); block(x, z, k.rand(7, 12), k.rand(7, 12), -36, -13 + (x + 36) * 0.16 + k.rand(-1, 1.8)); }
  // church on the slope, a landmark in the west
  k.box("limewash", -78, -20, 24, 4.4, 25, 4.4, { solid: false, bevel: 0, tint: 0xe8d8c8 }); k.box("limewash", -78, 5, 24, 5, 0.5, 5, { solid: false, bevel: 0, tint: STONE }); for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) k.box("limewash", -78 + a, 5.5, 24 + b, 0.9, 3.4, 0.9, { solid: false, bevel: 0, tint: 0xe8d8c8 }); k.box("winWarm", -78, 5.6, 24, 1.0, 1.6, 1.0, { solid: false, bevel: 0 }); k.box("limewash", -78, 8.9, 24, 5, 0.5, 5, { solid: false, bevel: 0, tint: STONE }); k.cyl("zinc", -78, 9.4, 24, 2.9, 0.05, 6.5, 8, { solid: false, tint: 0x8ab0a8 }); k.box("roof", -86, -20, 24, 14, 20, 9, { solid: false, bevel: 0 });
  for (const [x, z] of [[58, -34], [74, 40]] as const) { k.cyl("oldBrick", x, -6, z, 1.6, 1.1, 38, 16, { solid: false }); k.cyl("lampAmber", x, 32, z, 0.25, 0.25, 0.4, 8, { solid: false, tint: 0xff5544 }); }
  k.slab("sea", -3200, -25, -40, -34, -3200, 3200, { solid: false, bevel: 0 }); k.slab("asphalt", 24.4, 170, -7, ST - 0.02, -170, 170, { solid: false, bevel: 0 }); for (const s of [-1, 1]) k.slab("asphalt", -24.8, 24.4, -7, ST - 0.03, Math.min(s * 50.4, s * 170), Math.max(s * 50.4, s * 170), { solid: false, bevel: 0 }); k.slab("roof", -112, -25, -35, -33, -125, 125, { solid: false, bevel: 0, tint: 0x6a5a5a });
}

function clips(k: Kit) {
  k.clip(-26, 26, 13.5, 14.5, -51, 51);
  // The sides stand flush with the inner face of the parapets, or a prop beside one could squeeze you over it.
  k.clip(-26, -23.7, ST, 14, -51, 51); k.clip(23.7, 26, ST, 14, -51, 51);
  // No room to stand on the cabinets under the lean-tos.
  k.clip(23, 23.8, 2, 4.4, 26.8, 28); k.clip(-23.8, -23, 2, 4.4, -28, -26.8);
  // Nor in the slots beside the street shelves.
  k.clip(-23.8, -23.1, ST, -3.9, 30.2, 31.05); k.clip(23.1, 23.8, ST, -3.9, -31.05, -30.2);
  for (const s of [-1, 1]) k.clip(-26, 26, ST, 14, Math.min(s * 50.05, s * 52), Math.max(s * 50.05, s * 52));
}

function build(k: Kit) {
  posts.length = 0; ground(k);
  for (const h of [new Half(k, 1), new Half(k, -1)]) { westRoofs(h); middle(h); eastRoofs(h); eastLane(h); fronts(h); fights(h); }
  hotel(k); edges(k); clips(k); dig(k);
}

// ---------------------------------------------------------------- bots

/** Where people fight from. Cover first, then the spot they lean out to. */
function fights(h: Half) {
  const at = (y: number, ...l: [number, number, number, number, Partial<Post>?][]) => { for (const [cx, cz, px, pz, extra] of l) h.post([cx, y, cz], [px, y, pz], extra); };
  const far = { marksman: true };
  // long roofs, west to east
  at(0, [-16.4, 32.4, -17.4, 35.4], [-18.4, 47.4, -16.2, 46.6], [-12.4, 33.0, -12.0, 36.8], [-5.2, 46.4, -4.6, 42.4], [2.4, 45.4, 0.4, 41.4], [19, 45.6, 15.6, 41.0], [21.4, 40.6, 22.2, 36.2], [12.0, 44.8, 12.2, 40.6]);
  at(2, [-14.6, 21.6, -12.0, 23.6], [-19.6, 21.0, -18.6, 26.6], [17.6, 26.0, 15.6, 21.6], [18.0, 26.0, 19.6, 20.4, far], [12.6, 26.4, 12.4, 21.4], [22.6, 23.6, 22.8, 17.6]);
  at(4.4, [-13.2, 18.2, -12.0, 15.2, far], [-17.6, 17.9, -15.6, 11.4, far], [-19.6, 16.4, -18.8, 11.4], [-10.2, 13.0, -7.4, 11.0, far]);
  at(0, [15.4, 8.0, 13.2, 4.4], [15.8, 8.0, 17.8, 5.2, far], [12.0, -3.1, 13.4, -5.4], [18.0, -0.6, 18.2, -5.6], [22.4, 6.8, 22.6, 2.0]); h.post([21.0, 0, -2.6], [21.6, 2.3, -5.4], far);
  // the walk-up: roof, flat, laundry
  at(3, [5.0, 26.5, 1.8, 23.2], [4.3, 26.6, 3.6, 23.4, far], [-1.2, 28.8, -0.6, 24.4], [3.2, 33.0, 4.6, 29.6]);
  at(0, [-0.4, 25.0, 1.3, 23.4], [2.6, 25.2, 4.1, 23.4], [3.6, 28.6, 4.2, 24.0], [2.6, 34.8, 4.7, 31.9], [-3.0, 34.6, -2.2, 35.8], [-3.2, 24.8, -2.5, 23.4]);
  at(ST, [-2.6, 31.0, -3.0, 28.4], [4.4, 32.2, 3.9, 35.9], [-1.8, 24.2, 3.9, 23.2]);
  // terrace, lobby, hotel roof
  at(0, [2.0, 16.1, -0.8, 13.6], [5.0, 14.6, 4.8, 10.6], [-4.0, 18.2, -3.4, 15.4], [-1.4, 1.5, -4.6, 2.7], [1.4, 1.5, 4.6, 2.6], [1.4, 7.6, 3.0, 7.6], [-2.4, 7.4, -0.6, 7.8]);
  at(5.9, [-1.8, 6.3, -4.0, 3.4, far], [-1.0, 6.4, 0.6, 3.2, far], [-4.9, 3.6, -3.8, 1.4]);
  // streets and alleys
  at(ST, [-12.4, 29.6, -9.6, 30.2], [-4.8, 38.4, -7.4, 38.4], [-4.6, 21.2, -7.0, 22.8], [-12.6, 9.0, -9.4, 8.6], [-4.4, 1.0, -7.2, 0.8], [-10.2, 32.6, -8.8, 33.8]);
  at(ST, [12.6, 14.4, 9.4, 14.0], [12.6, 32.6, 9.0, 32.4], [4.6, 20.4, 7.2, 20.2], [4.8, 38.4, 7.4, 38.6], [13.6, 3.3, 12.2, 2.2], [13.4, -4.1, 12.2, -2.9], [13.0, -8.6, 9.4, -9.0]);
}

const turned = (l: V3[]): V3[] => l.map((p): V3 => [-p[0], p[1], -p[2]]).reverse();
const LANES: V3[][] = [
  [[-16, 0, 45], [-14, 0, 33], [-15, 2, 26], [-21.8, 2, 23.5], [-20, 4.4, 14], [-21.4, 2.3, 5.5], [-19.9, 0, 1.5], [-17, 0, -8], [-22, 0, -12], [-20, 2, -20], [-13, 2, -30], [-13, 0, -35], [-16, 0, -44]],
  [[2, 0, 44], [2.5, 0, 39], [2.4, 0, 35], [-2.2, 0, 29], [-2.5, 0, 23.5], [-2.5, 0, 17], [3, 0, 10], [4.4, 0, 0], [-3, 0, -10], [2.5, 0, -17], [2.5, 0, -23.5], [2.2, 0, -29], [-2.4, 0, -35], [-2.5, 0, -39], [-2, 0, -44]],
  [[-8.2, ST, 47], [-8.2, ST, 36], [-8.4, ST, 24], [-8.6, ST, 12], [-8.4, ST, 0], [-8.4, ST, -12], [-8, ST, -24], [-8, ST, -38], [-8, ST, -47]],
];
const SPAWN: V3[] = [[-3, 0, 44], [3, 0, 44.5], [-15.5, 0, 46.5], [-20.5, 0, 45], [15, 0, 43], [18.5, 0, 44.5], [-13, 0, 43.5], [22, 0, 41]];

const rooftops: MapPlan = {
  id: "rooftops",
  sound: { music: "rooftops", bed: "rooftops" },
  bounds: { min: [-25, -7.2, -51], max: [25, 10, 51] },
  sky: { hdr: "blue_hour", sunAzimuth: -1.57, sunColor: [3.2, 1.3, 1.1], skyScale: 1 },
  look: { exposure: 1.1, fogDensity: 0.0035, fogHeight: 9, fogTint: [0.95, 0.95, 1.12], shafts: 0.8, lift: [0.004, 0.006, 0.016], gain: [0.95, 1.06, 1.01], saturation: 1.02, bloom: 0.1 },
  uniform: { enemy: 0xf8efd8, friend: 0x3f6f8a },
  lanes: [LANES[0]!, LANES[1]!, turned(LANES[0]!), LANES[2]!, turned(LANES[2]!)],
  spawns: [SPAWN, SPAWN.map((p): V3 => [-p[0], p[1], -p[2]])],
  posts,
  menu: { pos: [13, 7.2, 17], look: [-8.5, 3.6, -4.5] },
  // traffic in the two street canyons, and the units on the roofs (the plan is point-symmetric, so each has a twin)
  ambience: [
    { cue: "traffic", at: [-8.2, ST, 12], radius: 32, gain: 0.8 },
    { cue: "traffic", at: [8.2, ST, -12], radius: 32, gain: 0.8 },
    { cue: "aircon", at: [-13, 2.6, 19.4], radius: 12, gain: 0.6 },
    { cue: "aircon", at: [13, 2.6, -19.4], radius: 12, gain: 0.6 },
  ],
  build,
};
export default rooftops;
