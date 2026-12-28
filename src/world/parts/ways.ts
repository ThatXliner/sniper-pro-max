import type { Kit } from "../kit";
import { ends, luck, own, pare, seen, there, under } from "./hand";
import { bird } from "./odds";
import { leftOn, notice } from "./street";
import { nest, railMarks, tunnelMarks, weeds } from "./used";
import { shade } from "../steelwork";
import { GLOW, IRON, STONE, barrier, beam, mix, unseen, paint, pole, prism, spot, on, step, type Dir, type Face, type Paint, type V2, type V3 } from "./forms";
import { jar } from "./lamps";
import { place } from "./plan";
import { mark } from "./wear";

const PLANK = paint("woodLight", 0xd8c4a8), TREAD = paint("tread"), TIMBER = 0x9a7a5c;

export type RailKind = "iron" | "wood" | "rope" | "bars";
/** Handrail between two points on the floor, level or sloping. It stops feet and lets bullets through. */
export function rail(k: Kit, a: V3, b: V3, kind: RailKind = "iron", tint = kind === "iron" || kind === "bars" ? IRON : TIMBER, high = 1.0) {
  const flat = Math.hypot(b[0] - a[0], b[2] - a[2]); if (flat < 0.1) return;
  const wood = kind === "wood", m = paint(wood ? "wood" : kind === "rope" ? "cloth" : "enamel", tint), at = (t: number, up: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t], n = Math.max(1, Math.round(flat / (wood ? 1.7 : 1.4))), T = wood ? 0.09 : 0.04, yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), l = luck(at(0.5, 0), 40);
  seen(k, (g) => railMarks(g, l, at, kind, high));
  for (let i = 0; i <= n; i++) { const p = at(i / n, 0); own(k, l, () => pare(k, () => k.box(kind === "rope" ? "wood" : m.surf, p[0], p[1] - 0.05, p[2], T, high + 0.05, T, { yaw, solid: false, bevel: 0, tint: kind === "rope" ? TIMBER : tint }), kind === "rope" ? under : ends), wood ? 0.14 : 0.08, wood ? 18 : 0); }
  if (kind === "rope") for (const h of [high * 0.55, high - 0.04]) for (let i = 0; i < n; i++) k.cable(at(i / n, h), at((i + 1) / n, h), 0.07, 0.016);
  else for (const [h, w, d] of wood ? [[high, 0.1, 0.05], [high * 0.72, 0.035, 0.1], [high * 0.38, 0.035, 0.1]] as const : [[high, 0.05, 0.045], ...(kind === "bars" ? [] : [[high * 0.52, 0.03, 0.03]] as const), [0.1, 0.03, 0.03]] as const) own(k, l, () => beam(k, m, at(0, h), at(1, h), w, d), 0.1, wood ? 16 : 0);
  if (kind === "bars") { const c = Math.round(flat / 0.16); pare(k, () => { for (let i = 1; i < c; i++) { const p = at(i / c, 0.08); k.box("enamel", p[0], p[1], p[2], 0.018, high - 0.1, 0.018, { yaw, solid: false, bevel: 0, tint }); } }, ends); }
  barrier(k, () => place(k, { x: a[0], y: a[1], z: a[2], yaw }, () => prism(k, m, "x", -0.03, 0.03, [[0, 0], [flat, b[1] - a[1]], [flat, b[1] - a[1] + high], [0, high]])));
}

export interface RampOpts { m?: Paint; rails?: RailKind | false; cleats?: boolean; thick?: number; tint?: number }
/** Sloped board or gangway, `w` wide, whose top runs from `a` to `b`. Keep it under 38 degrees or bots won't use it. */
export function ramp(k: Kit, a: V3, b: V3, w: number, o: RampOpts = {}) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1], T = o.thick ?? 0.1, m = o.m ?? PLANK, steel = m.surf !== "wood" && m.surf !== "woodLight", side = paint(steel ? "enamel" : "wood", steel ? IRON : TIMBER);
  place(k, { x: a[0], y: a[1], z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }, () => {
    const l = luck([0, 0, 0], 41); own(k, l, () => prism(k, m, "x", -w / 2, w / 2, [[0, 0], [run, rise], [run, rise - T], [0, -T]]), 0.07);
    if (o.cleats ?? Math.abs(rise) > 0.3) for (let z = 0.25; z < run - 0.1; z += 0.38) own(k, l, () => prism(k, paint(m.surf, shade(m.tint, 0.8)), "x", -w / 2 + 0.05, w / 2 - 0.05, [[z, (rise * z) / run - 0.01], [z + 0.05, (rise * (z + 0.05)) / run - 0.01], [z + 0.05, (rise * (z + 0.05)) / run + 0.02], [z, (rise * z) / run + 0.02]], false), 0.14, 16);
    for (const e of [-1, 1]) { prism(k, side, "x", e * (w / 2) - 0.025, e * (w / 2) + 0.025, [[0, 0.015], [run, rise + 0.015], [run, rise - T - 0.08], [0, -T - 0.08]], false); if (o.rails) rail(k, [e * (w / 2 - 0.03), 0, 0], [e * (w / 2 - 0.03), rise, run], o.rails, o.tint); }
  });
}

export interface StairOpts { /** The last step covers the end of the open stringer. */ hideStringerEnd?: boolean; /** "solid" is stone or concrete down to the ground, "open" hangs in the air with a sloped underside, "iron" is a fire stair you can see through */ kind?: "solid" | "open" | "iron"; m?: Paint; /** which sides get a handrail, 1 on the right going up */ rails?: (1 | -1)[]; rail?: RailKind; run?: number; /** it climbs over another flight, not over floor, so there is no wedge at the foot to keep people out of */ above?: boolean; tint?: number }
/** How much floor a comfortable stair needs for a rise. */
export const runOf = (rise: number) => rise * 1.42;
/** Stair with its foot in the middle at `x,y,z`, climbing `rise` toward `dir`. Walked as a slope, so it never catches a foot. Returns where its head is. */
export function stairs(k: Kit, x: number, y: number, z: number, dir: Dir, w: number, rise: number, o: StairOpts = {}): V3 {
  const run = o.run ?? runOf(rise), kind = o.kind ?? "solid", iron = kind === "iron", m = o.m ?? (iron ? TREAD : paint("concrete", 0xe0d8cc)), n = Math.max(2, Math.round(rise / 0.19)), sr = run / n, sh = rise / n, [dx, dz] = step(dir), lip = paint(m.surf, shade(m.tint, 0.86));
  place(k, { x, y, z, yaw: Math.atan2(dx, dz) }, () => {
    const line = (z0: number, z1: number, up: number, down: number): V2[] => [[z0, (rise * z0) / run + up], [z1, (rise * z1) / run + up], [z1, (rise * z1) / run - down], [z0, (rise * z0) / run - down]];
    const l = luck([0, 0, 0], 42); if (l.one(9)) seen(k, (g) => { const i = Math.floor(l(1, n - 1)); leftOn(g, l, [l.pick([-1, 1]) * (w / 2 - 0.16), sh * (i + 1) + 0.004, sr * (i + 0.55)], 1, false); });
    for (let i = 0; i < n; i++) {
      const top = sh * (i + 1), low = kind === "solid" ? 0 : iron ? top - sh : Math.max(0, top - sh - 0.16);
      if (iron) own(k, l, () => k.box(m.surf, 0, top - 0.05, sr * (i + 0.5), w - 0.08, 0.05, sr + 0.03, { solid: false, bevel: 0, tint: i % 2 ? m.tint : lip.tint }), 0.08);
      else { /* the next step stands against the back of this one */ own(k, l, () => pare(k, () => k.box(m.surf, 0, low, sr * (i + 0.5), w, top - low, sr, { solid: false, bevel: 0, tint: m.tint }), (_x, ny, nz) => kind === "solid" && (ny < -0.96 || (nz > 0.96 && i < n - 1))), 0.07); own(k, l, () => k.box(lip.surf, 0, top - 0.045, sr * i + 0.01, w + 0.02, 0.05, 0.06, { solid: false, bevel: 0.01, tint: lip.tint }), 0.14, 40); }
    }
    if (kind === "solid") prismHidden(k, m, w, [[0, 0], [run, rise], [run, 0]]);
    else {
      prismHidden(k, m, w, line(0, run, 0, 0.14));
      if (kind === "open") {
        const stringer = () => prism(k, m, "x", -w / 2 + 0.01, w / 2 - 0.01, [[0.25, 0], [run, rise - 0.3], [run, rise - 0.06], [0.05, 0]], false);
        if (o.hideStringerEnd && sh >= 0.14) pare(k, stringer, (_x, _y, nz) => nz > 0.99); else stringer();
      }
      else for (const e of [-1, 1]) prism(k, paint("enamel", o.tint ?? IRON), "x", e * (w / 2 - 0.02) - 0.02, e * (w / 2 - 0.02) + 0.02, line(0, run, 0.03, 0.2), false);
      // nobody can be squeezed into the wedge at the foot
      const reach = Math.min(run, (1.5 / rise) * run); if (!o.above) barrier(k, () => prism(k, m, "x", -w / 2, w / 2, [[0.3, 0], [reach, 0], [reach, (rise * reach) / run - 0.15]]));
    }
    for (const e of o.rails ?? []) rail(k, [-e * (w / 2 - 0.04), 0, 0], [-e * (w / 2 - 0.04), rise, run], o.rail ?? (iron ? "iron" : "bars"), o.tint);
  });
  const head: V3 = [x + dx * run, y + rise, z + dz * run]; k.flights.push({ foot: there([x, y, z]), head: there(head), w }); return head;
}
const weed = (k: Kit, p: V3, n: number) => { const l = luck(p, 44); if (l.one(n)) seen(k, (g) => weeds(g, l, p)); };
const prismHidden = (k: Kit, m: Paint, w: number, outline: V2[]) => unseen(k, () => prism(k, m, "x", -w / 2, w / 2, outline));

export interface DeckOpts { kind?: "steel" | "wood" | "stone"; /** visual edge of the deck where it meets another floor */ draw?: NonNullable<Parameters<Kit["box"]>[7]>["draw"]; /** sides with a handrail */ rails?: ("x0" | "x1" | "z0" | "z1")[]; rail?: RailKind; /** posts down to this height */ legs?: number; tint?: number }
/** Level platform with its top at `y`: a stair landing, a balcony, a bit of jetty. */
export function landing(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, o: DeckOpts = {}) {
  const kind = o.kind ?? "steel", edge = paint(kind === "steel" ? "enamel" : "wood", o.tint ?? (kind === "steel" ? IRON : TIMBER));
  const l = luck([(x0 + x1) / 2, y, (z0 + z1) / 2], 43); if (x1 - x0 > 0.7 && z1 - z0 > 0.7) seen(k, (g) => leftOn(g, l, [l.one(2) ? x0 + 0.2 : x1 - 0.2, y + 0.004, l.one(2) ? z0 + 0.2 : z1 - 0.2], 13));
  if (kind === "steel") { own(k, l, () => { k.slab("tread", x0, x1, y - 0.08, y, z0, z1, { bevel: 0, draw: o.draw }); k.slab("enamel", x0 + 0.05, x1 - 0.05, y - 0.2, y - 0.08, z0 + 0.05, z1 - 0.05, { bevel: 0, tint: edge.tint, draw: o.draw }); }, 0.09); }
  else if (kind === "stone") { k.slab("concrete", x0, x1, y - 0.22, y, z0, z1, { bevel: 0.03, tint: o.tint ?? STONE, draw: o.draw }); weed(k, [l.one(2) ? x0 : x1, y, (z0 + z1) / 2], 4); }
  else planks(k, x0, x1, y, z0, z1, x1 - x0 > z1 - z0 ? "x" : "z", undefined, undefined, o.draw);
  const c = 0.04, run = { x0: [[x0 + c, y, z0 + c], [x0 + c, y, z1 - c]], x1: [[x1 - c, y, z0 + c], [x1 - c, y, z1 - c]], z0: [[x0 + c, y, z0 + c], [x1 - c, y, z0 + c]], z1: [[x0 + c, y, z1 - c], [x1 - c, y, z1 - c]] } as const;
  for (const r of o.rails ?? []) rail(k, [...run[r][0]!] as V3, [...run[r][1]!] as V3, o.rail ?? (kind === "steel" ? "iron" : "wood"), o.tint);
  if (o.legs !== undefined) for (const x of spread(x0 + 0.1, x1 - 0.1, 3.4)) for (const z of spread(z0 + 0.1, z1 - 0.1, 3.4)) k.box(edge.surf, x, o.legs, z, kind === "steel" ? 0.1 : 0.16, y - 0.12 - o.legs, kind === "steel" ? 0.1 : 0.16, { bevel: 0.01, tint: edge.tint });
}
/** Even places from `a` to `b`, no farther apart than `most`. */
export const spread = (a: number, b: number, most: number) => { const n = Math.max(1, Math.ceil((b - a) / most)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** Boards you can see the gaps between, on joists, with one plain floor under them for feet. `run` is the way the platform goes; boards lie across it. */
export function planks(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, run: "x" | "z", tint = 0xd8c4a8, thick = 0.07, draw?: DeckOpts["draw"]) {
  const along = run === "x", [a, b] = along ? [x0, x1] : [z0, z1], n = Math.max(1, Math.round((b - a) / 0.3)), p = (b - a) / n, l = luck([(x0 + x1) / 2, y, (z0 + z1) / 2], 45);
  for (let i = 0; i < n; i++) { const t = shade(tint, k.rand(0.82, 1.08)), c0 = a + p * i + 0.008, c1 = a + p * (i + 1) - 0.008, e = k.rand(0, 0.04); own(k, l, () => k.slab("woodLight", along ? c0 : x0 - e, along ? c1 : x1 + e, y - thick, y, along ? z0 - e : c0, along ? z1 + e : c1, { solid: false, bevel: 0, tint: t, draw }), 0.05, 24); }
  unseen(k, () => k.slab("wood", x0, x1, y - 0.16, y, z0, z1, { bevel: 0 }));
  for (const e of [0.1, 0.5, 0.9]) if (along) k.slab("wood", x0, x1, y - thick - 0.16, y - thick, z0 + (z1 - z0) * e - 0.06, z0 + (z1 - z0) * e + 0.06, { solid: false, bevel: 0, tint: TIMBER }); else k.slab("wood", x0 + (x1 - x0) * e - 0.06, x0 + (x1 - x0) * e + 0.06, y - thick - 0.16, y - thick, z0, z1, { solid: false, bevel: 0, tint: TIMBER });
}

/** Raised walkway through a list of points. Sections between points at different heights slope. */
export function catwalk(k: Kit, pts: V3[], w = 1.4, o: DeckOpts & { /** leave the rails off these sections */ open?: number[] } = {}) {
  const kind = o.kind ?? "steel", m = kind === "steel" ? TREAD : kind === "wood" ? PLANK : paint("concrete", STONE), edge = paint(kind === "steel" ? "enamel" : "wood", o.tint ?? (kind === "steel" ? IRON : TIMBER));
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; ramp(k, a, b, w, { m, thick: 0.08, cleats: Math.abs(b[1] - a[1]) > 0.3, rails: o.open?.includes(i) ? false : o.rail ?? (kind === "steel" ? "iron" : "wood"), tint: o.tint }); }
  pts.forEach((p, i) => { if (i && i < pts.length - 1) k.box(m.surf, p[0], p[1] - 0.1, p[2], w, 0.098, w, { yaw: Math.atan2(p[0] - pts[i - 1]![0], p[2] - pts[i - 1]![2]), bevel: 0, tint: m.tint }); if (o.legs !== undefined && p[1] - o.legs > 0.4) for (const e of [-1, 1]) k.box(edge.surf, p[0] + e * w * 0.42, o.legs, p[2], 0.1, p[1] - 0.12 - o.legs, 0.1, { bevel: 0, tint: edge.tint }); });
}

export interface BridgeOpts {
  /** "covered" has a roof you can run along the top of, "stone" is an arch with parapets that stop bullets, "rope" sags */
  kind: "plank" | "stone" | "covered" | "rope" | "steel"; w?: number; /** how far down there is something for its legs to stand on */ bed?: number; m?: Paint; roof?: Paint; tint?: number; /** covered: height of the eaves over the deck */ eaves?: number;
}
/** A way over from `a` to `b`, the middle of the deck at each end. */
export function bridge(k: Kit, a: V3, b: V3, o: BridgeOpts) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1], w = o.w ?? 2.6, h = w / 2, bed = (o.bed ?? a[1] - 3) - a[1], T = o.tint ?? TIMBER, wood = paint("wood", T), post = (x: number, z: number, y0: number, y1: number, t = 0.18) => k.box("wood", x, y0, z, t, y1 - y0, t, { bevel: 0.015, tint: T });
  place(k, { x: a[0], y: a[1], z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }, () => {
    const l = luck([0, 0, 0], 46);
    if (o.kind === "stone") {
      const m = o.m ?? paint("blocks", 0xe8dfd4), N = 14, span = L - 1.2, hump = Math.min(0.6, L * 0.03), top = (z: number) => rise * (z / L) + hump * (1 - (2 * z / L - 1) ** 2), low = (z: number) => { const u = Math.min(1, Math.abs(z - L / 2) / (span / 2)); return bed + Math.sqrt(Math.max(0, 1 - u * u)) * (top(L / 2) - bed - 0.55); };
      const cuts = [0, ...Array.from({ length: N + 1 }, (_, i) => L / 2 - (span / 2) * Math.cos((Math.PI * i) / N)), L]; for (let i = 0; i + 1 < cuts.length; i++) { const [p, q] = [cuts[i]!, cuts[i + 1]!]; if (q - p < 0.01) continue; prism(k, m, "x", -h, h, [[p, top(p)], [q, top(q)], [q, low(q)], [p, low(p)]]); for (const e of [-1, 1]) { prism(k, m, "x", e * h - 0.15 - e * 0.15, e * h + 0.15 - e * 0.15, [[p, top(p)], [q, top(q)], [q, top(q) + 0.85], [p, top(p) + 0.85]]); prism(k, paint("limewash", STONE), "x", e * h - 0.21 - e * 0.15, e * h + 0.21 - e * 0.15, [[p, top(p) + 0.85], [q, top(q) + 0.85], [q, top(q) + 0.95], [p, top(p) + 0.95]]); weed(k, [e * h, top(q) + 0.95, q - 0.1], 14); } }
      // dressed stones round the arch
      for (let i = 0; i <= 16; i++) { const t = (Math.PI * i) / 16, z = L / 2 - Math.cos(t) * (span / 2), y = low(z); for (const e of [-1, 1]) own(k, l, () => k.box("limewash", e * (h + 0.02), y - 0.02, z, 0.1, 0.5, 0.42, { pitch: Math.PI / 2 - t, solid: false, bevel: 0.02, tint: i % 2 ? STONE : 0xd6c8b4 }), 0.12, 14); }
      return;
    }
    if (o.kind === "rope") {
      const n = Math.max(6, Math.round(L / 0.9)), sag = L * 0.055, y = (t: number) => rise * t - 4 * sag * t * (1 - t), P = (i: number, x: number, up = 0): V3 => [x, y(i / n) + up, (L * i) / n];
      for (let i = 0; i < n; i++) { ramp(k, P(i, 0), P(i + 1, 0), w - 0.3, { thick: 0.06, cleats: false, m: paint("woodLight", shade(0xc8b090, k.rand(0.8, 1.1))) }); for (const e of [-1, 1]) { rail(k, P(i, e * (h - 0.08)), P(i + 1, e * (h - 0.08)), "rope", undefined, 1.0); } }
      for (const z of [0, L]) for (const e of [-1, 1]) k.box("wood", e * (h - 0.02), (z ? rise : 0) - 0.4, z, 0.22, 1.7, 0.22, { bevel: 0.03, tint: T });
      return;
    }
    const deck = () => { if (o.kind === "steel") prism(k, TREAD, "x", -h, h, [[0, 0], [L, rise], [L, rise - 0.1], [0, -0.1]]); else if (Math.abs(rise) < 0.02) planks(k, -h, h, 0, 0, L, "z", o.m?.tint); else ramp(k, [0, 0, 0], [0, rise, L], w, { thick: 0.12 }); }; deck();
    const at = spread(0.12, L - 0.12, o.kind === "covered" ? 2.7 : 3.4);
    if (o.kind === "steel") { for (const e of [-1, 1]) { prism(k, paint("enamel", o.tint ?? 0x5a6a70), "x", e * h - 0.06, e * h + 0.06, [[0, 0.06], [L, rise + 0.06], [L, rise - 0.5], [0, -0.5]]); rail(k, [e * (h - 0.05), 0, 0], [e * (h - 0.05), rise, L], "iron", o.tint); } }
    else for (const e of [-1, 1]) beam(k, wood, [e * (h - 0.1), -0.08, 0], [e * (h - 0.1), rise - 0.08, L], 0.22, 0.34);
    // trestles down to the bed, braced
    if (o.bed !== undefined) for (const z of at.filter((_, i) => i % 2 === 1 || o.kind !== "covered")) { const y = (rise * z) / L - 0.3; if (o.kind === "steel") { for (const e of [-1, 1]) k.cyl("enamel", e * (h - 0.25), bed, z, 0.13, 0.13, y - bed, 12, { tint: o.tint ?? 0x5a6a70 }); continue; } for (const e of [-1, 1]) post(e * (h - 0.15), z, bed, y, 0.24); beam(k, wood, [-h + 0.15, bed + 0.35, z + 0.14], [h - 0.15, y - 0.1, z + 0.14], 0.08, 0.16); beam(k, wood, [h - 0.15, bed + 0.35, z - 0.14], [-h + 0.15, y - 0.1, z - 0.14], 0.08, 0.16); beam(k, wood, [-h, y, z], [h, y, z], 0.2, 0.24); }
    if (o.kind !== "covered") { if (o.kind === "plank") { for (const e of [-1, 1]) rail(k, [e * (h - 0.06), 0, 0], [e * (h - 0.06), rise, L], "wood"); if (l.one(2)) seen(k, (g) => notice(g, l, [h + 0.02, 0.8, -0.03], Math.PI, l.pick(["ONE AT A TIME", "TWO GOATS MAX", "MIND THE GAP", "NO TROLLS", "SOUND ENOUGH"]), 0.66)); } return; }

    seen(k, (g) => { const E = (o.eaves ?? 2.6) + 0.3; for (const [z, y0, yaw] of [[-0.44, 0, Math.PI], [L + 0.4, rise, 0]] as const) notice(g, l, [0, y0 + E, z], yaw, l.pick(["WALK YOUR HORSE", "NO GALLOPING", "MIND YOUR HEAD", "NO WHISTLING"]), 1.3); if (l.one(2)) nest(g, l, [h - 0.32, (o.eaves ?? 2.6) - 0.02, L * 0.4]); });
    const eave = o.eaves ?? 2.6, over = 0.55, up = (h + over) * 0.42, R = o.roof ?? paint("roof"), y = (z: number) => (rise * z) / L;
    for (const e of [-1, 1]) {
      for (const z of at) { post(e * (h - 0.09), z, y(z) - 0.2, y(z) + eave, 0.17); beam(k, wood, [e * (h - 0.09), y(z) + eave - 0.75, z], [e * (h - 0.75), y(z) + eave - 0.06, z], 0.1, 0.12); }
      // boarded up to the waist: something to duck behind, and one height to watch for heads at
      for (let i = 0; i + 1 < at.length; i++) { const p = at[i]! + 0.09, q = at[i + 1]! - 0.09, n = Math.round((q - p) / 0.26); for (let j = 0; j < n; j++) k.slab("wood", e * (h - 0.13), e * (h - 0.05), y(p) + 0.02, y(p) + 0.92 + (j % 2) * 0.015, mix(p, q, j / n) + 0.006, mix(p, q, (j + 1) / n) - 0.006, { solid: false, bevel: 0, tint: shade(T, k.rand(1.0, 1.35)) }); unseen(k, () => k.slab("wood", e * (h - 0.09) - 0.05, e * (h - 0.09) + 0.05, y(p) - 0.05, y(p) + 0.95, p - 0.1, q + 0.1, { bevel: 0 })); k.slab("wood", e * (h - 0.2), e * (h + 0.02), y(p) + 0.93, y(p) + 1.0, p, q, { solid: false, bevel: 0.01, tint: T }); beam(k, wood, [e * (h - 0.09), y(p) + 1.02, p], [e * (h - 0.09), y(p) + 1.5, p + 0.5], 0.07, 0.07); beam(k, wood, [e * (h - 0.09), y(q) + 1.02, q], [e * (h - 0.09), y(q) + 1.5, q - 0.5], 0.07, 0.07); }
      beam(k, wood, [e * (h - 0.09), eave + 0.16, -0.2], [e * (h - 0.09), rise + eave + 0.16, L + 0.2], 0.2, 0.2);
      // roof slope: runnable, tiled in courses
      const slope = (x: number) => eave + 0.16 + up * (1 - x / (h + over)); prism(k, R, "z", -0.3, L + 0.3, [[0, eave + 0.16 + up], [e * (h + over), eave + 0.16], [e * (h + over), eave + 0.29], [0, eave + 0.29 + up]]);
      for (let i = 1; i < 6; i++) { const x = ((h + over) * i) / 6; beam(k, paint(R.surf, shade(R.tint, 0.72)), [e * x, slope(x) + 0.14, -0.3], [e * x, slope(x) + rise + 0.14, L + 0.3], 0.05, 0.03); }
      for (const z of spread(0.2, L - 0.2, 0.9)) beam(k, wood, [e * 0.05, slope(0) + y(z) - 0.02, z], [e * (h + over - 0.06), slope(h + over - 0.06) + y(z) - 0.01, z], 0.08, 0.1);
      for (const z of [-0.36, L + 0.32]) beam(k, paint("wood", shade(T, 1.3)), [0, slope(0) + (z > 0 ? rise : 0) + 0.12, z], [e * (h + over + 0.05), slope(h + over + 0.05) + (z > 0 ? rise : 0) + 0.12, z], 0.06, 0.24);
    }
    beam(k, paint(R.surf, shade(R.tint, 0.85)), [0, eave + 0.16 + up + 0.2, -0.35], [0, rise + eave + 0.16 + up + 0.2, L + 0.35], 0.3, 0.12);
    for (const z of spread(L * 0.22, L * 0.78, 6)) { k.cyl("enamel", 0, y(z) + eave - 0.22, z, 0.17, 0.05, 0.14, 10, { solid: false, tint: IRON }); unseen(k, () => k.cyl("lampWarm", 0, y(z) + eave - 0.27, z, 0.05, 0.07, 0.08, 8, { solid: false })); jar(k, [0, y(z) + eave - 0.18, z], 0.07, 0.13); k.lamp([0, y(z) + eave - 0.6, z], 0xffb86a, 9, 7); }
  });
}
export interface TunnelOpts { /** Picture offsets at a joint with the ground and a gate */ draw?: { floor: number; jamb: number }; kind?: "brick" | "concrete" | "timber"; /** water or mud down the middle */ stream?: boolean; lamps?: boolean; /** gaps in the walls: which side, how far along, how wide */ doors?: { side: 1 | -1; at: number; w: number }[]; /** gaps in the roof: from, to along the way */ shafts?: V2[]; /** cap an end with a wall */ shut?: ("a" | "b")[] }
/** Straight passage underground from `a` to `b`, `w` wide and `h` high inside. Leave a hole in whatever ground it passes under. */
export function tunnel(k: Kit, a: V3, b: V3, w: number, h: number, o: TunnelOpts = {}) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), kind = o.kind ?? "brick", m = kind === "brick" ? paint("oldBrick", 0xe8dcd4) : kind === "timber" ? paint("mud", 0xc8b8a8) : paint("concrete", 0xd8d4cc), T = 0.35, side = w / 2;
  place(k, { x: a[0], y: a[1], z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }, () => {
    const floor = o.draw?.floor ?? 0, jamb = o.draw?.jamb ?? 0, lift = floor ? { max: [0, floor, 0] as V3 } : undefined;
    k.slab(kind === "timber" ? "gravel" : "concrete", -side, side, -0.4, 0, 0, L, { bevel: 0, tint: 0xb8b0a4, draw: lift });
    for (const e of [1, -1] as const) { k.wall(m.surf, "z", e * (side + T / 2), 0, L, -0.4, h, T, (o.doors ?? []).filter((d) => d.side === e).map((d) => ({ at: d.at, w: d.w, h: 2.2, sill: 0.4 })), { tint: m.tint, draw: jamb ? (e > 0 ? { min: [jamb, 0, 0] } : { max: [-jamb, 0, 0] }) : undefined }); }
    const spans: V2[] = []; let from = 0; for (const [p, q] of [...(o.shafts ?? [])].sort((p, q) => p[0] - q[0])) { spans.push([from, p]); from = q; } spans.push([from, L]);
    for (const [p, q] of spans) { if (q - p < 0.05) continue; if (kind === "brick") { k.arch(m.surf, "x", (p + q) / 2, 0, w, h - w * 0.36, h + 0.05, q - p, 0, m.tint); k.slab(m.surf, -side - T, side + T, h + 0.05, h + 0.25, p, q, { bevel: 0, tint: m.tint }); } else k.slab(m.surf, -side - T, side + T, h, h + 0.25, p, q, { bevel: 0, tint: m.tint }); }
    for (const z of spread(0.3, L - 0.3, kind === "timber" ? 1.8 : 3.6)) {
      if ((o.shafts ?? []).some(([p, q]) => z > p - 0.2 && z < q + 0.2) || (o.doors ?? []).some((d) => Math.abs(d.at - z) < d.w / 2 + 0.2)) continue;
      if (kind === "timber") { for (const e of [-1, 1]) k.box("wood", e * (side - 0.09), 0, z, 0.18, h - 0.2, 0.2, { solid: false, tint: TIMBER }); k.box("wood", 0, h - 0.22, z, w, 0.22, 0.22, { solid: false, tint: TIMBER }); }
      else for (const e of [-1, 1]) k.box("blocks", e * (side - 0.03), 0, z, 0.1, h - w * (kind === "brick" ? 0.36 : 0), 0.42, { solid: false, bevel: 0.015, tint: 0xc8c0b4 });
    }
    { const l = luck([0, 0, 0], 47), bays = spread(0.3, L - 0.3, kind === "timber" ? 1.8 : 3.6).slice(1).map((q, i, all) => (q + (i ? all[i - 1]! : 0.3)) / 2).filter((q) => ![...(o.doors ?? []).map((d) => [d.at - d.w / 2, d.at + d.w / 2] as V2), ...(o.shafts ?? [])].some(([p, r]) => q > p - 1.3 && q < r + 1.3)); if (bays.length) seen(k, (g) => tunnelMarks(g, l, side, l.pick(bays), kind === "timber")); }
    // pipes and a cable along one wall
    if (kind !== "timber") for (const [y, r, t] of [[1.75, 0.055, 0x7a6a58], [1.58, 0.03, 0x5a6a62]] as const) for (const [p, q] of doorless(L, (o.doors ?? []).filter((d) => d.side === 1))) pole(k, paint("enamel", t), [side - 0.1, y - (kind === "brick" ? 0.2 : 0), p], [side - 0.1, y - (kind === "brick" ? 0.2 : 0), q], r);
    if (o.stream) { k.slab("water", -0.45, 0.45, 0.004, 0.02, 0, L, { solid: false, bevel: 0, draw: lift }); for (const e of [-1, 1]) k.slab("concrete", e * 0.45, e * 0.55, 0, 0.035, 0, L, { solid: false, bevel: 0, tint: 0x9a948a, draw: lift }); }
    if (o.lamps !== false) for (const z of spread(2.2, L - 2.2, 7)) { if ((o.shafts ?? []).some(([p, q]) => z > p - 1 && z < q + 1)) continue; const y = h - 0.28; k.cyl("enamel", 0, y + 0.02, z, 0.1, 0.1, 0.25, 8, { solid: false, tint: IRON }); k.cyl("lampAmber", 0, y - 0.08, z, 0.07, 0.09, 0.1, 8, { solid: false }); k.lamp([0, y - 0.35, z], 0xffb060, 9, 8); }
    for (const s of o.shut ?? []) k.slab(m.surf, -side - T, side + T, -0.4, h + 0.25, s === "a" ? -T : L, s === "a" ? 0 : L + T, { bevel: 0, tint: m.tint });
  });
}
const doorless = (L: number, doors: { at: number; w: number }[]): V2[] => { const out: V2[] = []; let from = 0; for (const d of [...doors].sort((p, q) => p.at - q.at)) { out.push([from, d.at - d.w / 2]); from = d.at + d.w / 2; } out.push([from, L]); return out.filter(([p, q]) => q - p > 0.2); };
/** Dressed stone round the mouth of a tunnel, in a wall. */
export function mouth(f: Face, u: number, y: number, w: number, high: number, tint = STONE) {
  const l = luck(spot(f, u, y, 0), 48); for (const e of [-1, 1]) for (let i = 0; i < Math.floor(high / 0.42); i++) own(f.k, l, () => on(f, "limewash", u + e * (w / 2 + (i % 2 ? 0.2 : 0.14)), y + i * 0.42, 0.04, i % 2 ? 0.4 : 0.28, 0.4, 0.14, { tint, bevel: 0.02 }), 0.13);
  for (let i = 0; i <= 8; i++) { const t = (i / 8 - 0.5) * (w + 0.5); on(f, "limewash", u + t, y + high + (1 - (2 * t / (w + 0.5)) ** 2) * 0.12 - 0.02, 0.05, (w + 0.5) / 8 - 0.02, i === 4 ? 0.52 : 0.4, 0.16, { tint: i % 2 ? tint : shade(tint, 0.92), bevel: 0.02 }); }
}

/** A strip of wall wide enough to run along, on brackets. */
export function ledge(f: Face, u0: number, u1: number, y: number, deep = 0.7, m: Paint = paint("concrete", STONE)) {
  const l = luck(spot(f, (u0 + u1) / 2, y, 0), 49); seen(f.k, (g) => { for (let i = 0; i < 4; i++) if (l.one(5)) bird(g, spot(f, l(u0 + 0.2, u1 - 0.2), y + 0.004, l(0.1, deep - 0.12)), l(0, 6), 1.5, 0x6a7078, 0x8a8f98); });
  on(f, m.surf, (u0 + u1) / 2, y - 0.16, deep / 2, u1 - u0, 0.16, deep, { solid: true, bevel: 0.02, tint: m.tint }); for (const u of spread(u0 + 0.2, u1 - 0.2, 1.6)) { on(f, m.surf, u, y - 0.4, deep * 0.3, 0.14, 0.26, deep * 0.6, { tint: shade(m.tint, 0.9), bevel: 0.03 }); }
}
/** Worn yellow edge: this is a jump people make. Put one at every takeoff, along the edge from one point to the other. */
export function takeoff(k: Kit, a: V2, b: V2, y: number) {
  const n = 5, X = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); for (let i = 0; i < n; i++) { if (k.rand() > 0.88) continue; const s = i / n, t = (i + 0.8) / n, p = [mix(a[0], b[0], s), mix(a[1], b[1], s)] as const, q = [mix(a[0], b[0], t), mix(a[1], b[1], t)] as const; own(k, luck([p[0], y, p[1]], 50), () => k.slab("limewash", X ? p[0] : a[0] - 0.07, X ? q[0] : a[0] + 0.07, y - 0.01, y + 0.012, X ? a[1] - 0.07 : p[1], X ? a[1] + 0.07 : q[1], { solid: false, bevel: 0, tint: 0xe8b43c }), 0.16, 9); }
}
/** Lamp on a bracket. Its light is baked far enough out that the wall stays bright. */
export function wallLamp(f: Face, u: number, y: number, power = 24, tint = 0xffb060) {
  const l = luck(spot(f, u, y, 0), 51); if (l.one(6)) seen(f.k, (g) => (l.one(3) ? nest(g, l, spot(f, u, y + 0.34, 0.12), 0.8) : bird(g, spot(f, u, y + 0.34, 0.35), l(0, 6), 1.1, 0x4a4038, 0xa89880)));
  on(f, "enamel", u, y, 0.02, 0.14, 0.34, 0.05, { tint: IRON }); on(f, "enamel", u, y + 0.3, 0.3, 0.045, 0.045, 0.6, { tint: IRON }); const p = spot(f, u, y + 0.1, 0.58); f.k.cyl("enamel", p[0], p[1] + 0.06, p[2], 0.22, 0.05, 0.15, 12, { solid: false, tint: IRON }); unseen(f.k, () => f.k.cyl("lampWarm", p[0], p[1] - 0.04, p[2], 0.06, 0.08, 0.1, 8, { solid: false })); jar(f.k, [p[0], p[1] + 0.075, p[2]]); mark(f, "streakA", u, y - 0.42, { wide: 0.2, tint: 0x5a3622, strength: 0.6 }); f.k.lamp(spot(f, u, y - 0.3, GLOW), tint, power * 1.3, 11);
}
