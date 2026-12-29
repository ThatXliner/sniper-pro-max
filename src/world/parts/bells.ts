import type { Batch, Bell, Kit, Toll } from "../kit";
import { hexLinear, surfaceOf, type SurfaceId } from "../surfaces";
import type { Paint, V2, V3 } from "./forms";

/** How a bell is made and hung. Heights are the map's own. */
export interface Casting {
  /** the middle of its mouth */ at: V3; /** mouth first: how far out it is, and how far above the mouth */ outline: V2[]; m: Paint; /** sides round it */ seg?: number; solid?: boolean;
  /** raised rings: height above the mouth, out at the foot and at the top, how tall */ bands?: [y: number, r0: number, r1: number, tall: number][]; band?: Paint;
  /** draws it, when it isn't turned from its outline. Then nothing's inside it */ own?: () => void;
  /** height of what it swings from */ pivot: number; yoke?: Bell["yoke"]; toll: Toll; pitch?: number; weight?: number; most?: number; beat?: number;
  /** false for a bell that's struck from outside, as temple bells are */ clapper?: boolean;
  /** when it rings, rings spread over the still water round it, this many metres out */ ripples?: number;
}

const batch = (into: Map<SurfaceId, Batch>, s: SurfaceId) => { let b = into.get(s); if (!b) into.set(s, (b = { pos: [], nor: [], uv: [], col: [], idx: [] })); return b; };
/** The skin of something turned on a lathe round x,z, seen from outside, or from inside. Only drawn. */
function turned(into: Map<SurfaceId, Batch>, m: Paint, [x, y, z]: V3, line: V2[], seg: number, inside = false) {
  const b = batch(into, m.surf), tile = surfaceOf(m.surf).tile, c = hexLinear(m.tint), s = inside ? -1 : 1;
  for (let j = 0; j + 1 < line.length; j++) {
    const [r0, y0] = line[j]!, [r1, y1] = line[j + 1]!, L = Math.hypot(r1 - r0, y1 - y0); if (L < 1e-6) continue; const out = (s * (y1 - y0)) / L, up = (s * (r0 - r1)) / L, base = b.pos.length / 3;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); for (const [r, h] of [[r0, y0], [r1, y1]] as const) { b.pos.push(x + ca * r, y + h, z + sa * r); b.nor.push(ca * out, up, sa * out); b.col.push(...c); b.uv.push((a * Math.max(r0, r1)) / tile, h / tile); } }
    for (let i = 0; i < seg; i++) { const q = base + i * 2; if (inside) b.idx.push(q, q + 3, q + 1, q, q + 2, q + 3); else b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
}

/**
 * A bell that rings and swings when something hits it. It's cast from its outline, hollow, with a clapper in it. The frame or tower round it is yours to draw.
 * `hang` draws more of what swings with it: the yoke, the rod it's on, the end of a rope.
 */
export function bell(k: Kit, o: Casting): { hang(draw: () => void): void; /** its place in the kit's `bells`, for a machine that starts when it rings */ n: number } {
  const [x, y, z] = o.at, { outline, m } = o, seg = o.seg ?? 16, solid = o.solid ?? true, top = outline.at(-1)!, body: Bell["drawn"]["body"] = new Map(), tongue: Bell["drawn"]["clapper"] = new Map(), dark: Paint = { surf: m.surf, tint: shade(m.tint, 0.5) }, iron: Paint = { surf: "rust", tint: 0x6a625a };
  k.apart(body, () => {
    if (o.own) return o.own(); for (let i = 0; i + 1 < outline.length; i++) k.cyl(m.surf, x, y + outline[i]![1], z, outline[i]![0], outline[i + 1]![0], outline[i + 1]![1] - outline[i]![1], seg, { tint: m.tint, solid, caps: false });
    for (const [h, r0, r1, tall] of o.bands ?? []) k.cyl((o.band ?? m).surf, x, y + h, z, r0, r1, tall, seg, { tint: (o.band ?? m).tint, solid: false });
  });
  // the metal is thicker at the lip, and the inside stops short of the crown
  const mouth = outline[0]![0], within: V2[] = [[mouth * 0.9, 0], ...outline.slice(1, -1).map(([r, h]): V2 => [r * 0.86, h * 0.97]), [0, top[1] * 0.93]];
  if (!o.own) { turned(body, m, o.at, [[mouth * 0.9, 0], [mouth, 0]], seg); turned(body, dark, o.at, within, seg, true); if (top[0] > 0.01) turned(body, m, o.at, [top, [0, top[1]]], seg); }
  let clapper: Bell["clapper"] = null;
  if (o.clapper ?? true) {
    const long = top[1] * 0.86, ball = mouth * 0.17, end = y + top[1] * 0.93 - long; clapper = { pivot: [x, end + long, z], long };
    turned(tongue, iron, [x, end, z], [[0, -ball * 1.9], [ball * 0.5, -ball * 1.8], [ball * 0.55, -ball], [ball, -ball * 0.4], [ball, ball * 0.4], [ball * 0.35, ball * 1.3], [ball * 0.22, long]], 10);
  }
  const pivot: V3 = [x, o.pivot, z];
  k.bells.push({ toll: o.toll, pitch: o.pitch ?? 1, at: [x, y, z], outline: outline.map(([r, h]) => [r, h]), solid, pivot, yoke: o.yoke ?? null, weight: o.weight ?? 1, most: o.most ?? 0.5, beat: o.beat ?? null, ripples: o.ripples, clapper, drawn: { body, clapper: tongue } });
  return { hang: (draw) => k.apart(body, draw), n: k.bells.length - 1 };
}
/** The model of a rubber duck at a scale of 1, a hair inside it, from the bottom up: height, half its width, and how far it goes back and forward. */
const DUCK = [[0.1, 2.9, -4.3, 4.1], [1.7, 3.6, -5, 5.2], [3.5, 3.1, -4.8, 4.9], [4.7, 1.6, -3.4, 3.7], [5.4, 1.5, -1.2, 2.6], [7.7, 2.45, -1.5, 3], [9.1, 1.9, -0.9, 3], [10.15, 0.8, 0.1, 1.9]] as const, HUGE = 36;
/** The solid shape of a duck, a slice at a time, each as the faces round it. For one people can stand on, or that stops bullets. */
export function duckShape([x, y, z]: V3, yaw: number, scale: number): V3[][][] {
  const n = 12, g = scale / HUGE, c = Math.cos(yaw), s = Math.sin(yaw), ring = ([h, w, a, b]: (typeof DUCK)[number]): V3[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, u = Math.cos(t) * w * g, v = ((a + b) / 2 + (Math.sin(t) * (b - a)) / 2) * g; return [x + u * c + v * s, y + h * g, z - u * s + v * c]; });
  return DUCK.slice(1).map((r, j) => { const p = ring(DUCK[j]!), q = ring(r); return [p, q, ...p.map((_, i) => [p[i]!, p[(i + 1) % n]!, q[(i + 1) % n]!, q[i]!])]; });
}
/** A rubber duck that squeaks, squashes and rocks when it's hit, and the bigger it is the lower and the farther you hear it. 36 is the size of a house. Only the picture moves: `solid` says that bullets stop on something inside it, which is for its caller to build, and `under` is how far in front of the duck that stands out, in metres, so that it's still the duck that was shot. */
export function duck(k: Kit, at: V3, yaw = 0, scale = 1, { solid = false, under }: { solid?: boolean; under?: number } = {}) {
  k.prop("rubber_duck_toy", at[0], at[1], at[2], yaw, scale); const g = scale / HUGE, hull = { pos: [] as number[], idx: [] as number[] };
  for (const f of duckShape(at, yaw, scale).flat()) { const o = hull.pos.length / 3; for (const p of f) hull.pos.push(...p); for (let i = 1; i + 1 < f.length; i++) hull.idx.push(o, o + i, o + i + 1); }
  k.bells.push({ toll: "duck", pitch: Math.max(1, g ** -0.2), at: [...at], outline: [[4.4 * g, 0], [2 * g, 10.15 * g]], solid, pivot: [...at], yoke: null, weight: Math.min(3, Math.max(0.6, scale / 12)), most: Math.min(0.3, Math.max(0.05, 0.9 / scale)), beat: Math.min(16, 5.5 * g ** -0.4), squash: scale < 12 ? 0.9 : 1.3, hull, under, clapper: null, drawn: { body: new Map(), clapper: new Map() }, prop: k.props.at(-1)! });
}
/** How big the hanging lanterns are at a scale of 1: how far they reach above and below where they're put, and out. */
const LANTERNS = { Lantern_01: { up: 0.29, down: 0, out: 0.07 }, lantern_chandelier_01: { up: 0.01, down: 0.86, out: 0.28 } };
/** A lantern hanging by its top. It clinks and swings when it's shot. */
export function lantern(k: Kit, id: keyof typeof LANTERNS, x: number, y: number, z: number, yaw = 0, scale = 1) {
  const { up, down, out } = LANTERNS[id], r = out * scale, tall = (up + down) * scale; k.prop(id, x, y, z, yaw, scale);
  k.bells.push({ toll: "lantern", pitch: 1, at: [x, y - down * scale, z], outline: [[r, 0], [r, tall]], solid: false, pivot: [x, y + up * scale, z], yoke: null, weight: 0.45, most: 0.8, beat: null, clapper: null, drawn: { body: new Map(), clapper: new Map() }, prop: k.props.at(-1)! });
}
const shade = (hex: number, f: number) => [16, 8, 0].reduce((c, s) => c | (Math.min(255, Math.round(((hex >> s) & 255) * f)) << s), 0);
