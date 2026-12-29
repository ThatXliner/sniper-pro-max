import type { Batch, Hung, Kit, Strung, Wire } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { V3 } from "./forms";

export interface Hang {
  /** what it sounds like when it's hit, over the knock itself. Nothing unless told otherwise */ toll?: Hung["toll"]; pitch?: number;
  /** 1 for a bell as big as a person. Less swings further */ weight?: number; /** as far as it leans, in radians */ most?: number;
  /** radians a second it rocks at. What hangs goes by how long it is, and what stands is springy, unless told otherwise */ beat?: number;
  /** which way the bar it hangs from runs, for a sign that only swings to and fro */ yoke?: Hung["yoke"];
  /** it's light enough to stir when somebody runs by */ light?: boolean; /** how fast it dies down: a bell is 0.32, and a thin rod that sings is 0.05 */ dies?: number; /** how loosely it turns about its pivot, from 1 up */ twist?: number;
  /** bullets stop on it, or on something plain inside it */ solid?: boolean;
  /** the cable it hangs from, as `cable` gives it */ strung?: Strung; /** where people can stand on it */ seat?: Hung["seat"];
}
/**
 * Something that hangs from `pivot` and swings when it's hit, or stands on it and sways, as an aerial does. `draw` draws it as it hangs still, where it hangs.
 * What of it is solid or baked stays as it is: only the picture swings. It's cheap, so a map can have hundreds.
 */
export function hung(k: Kit, pivot: V3, draw: () => void, o: Hang = {}) {
  if (k.still) return draw(); const body = new Map<SurfaceId, Batch>(); k.apart(body, draw); let lo = Infinity, hi = -Infinity, out = 0.03;
  for (const { pos } of body.values()) for (let i = 0; i < pos.length; i += 3) { lo = Math.min(lo, pos[i + 1]!); hi = Math.max(hi, pos[i + 1]!); out = Math.max(out, Math.hypot(pos[i]! - pivot[0], pos[i + 2]! - pivot[2])); }
  if (hi < lo) return; const stands = (lo + hi) / 2 > pivot[1], foot = stands ? pivot[1] : lo, tall = Math.max(0.05, hi - foot);
  k.hung.push({ toll: o.toll ?? null, pitch: o.pitch ?? 1, at: [pivot[0], foot, pivot[2]], outline: [[out, 0], [out, tall]], solid: o.solid ?? false, pivot: [...pivot], yoke: o.yoke ?? null, weight: o.weight ?? 0.5, most: o.most ?? 0.7, beat: o.beat ?? (stands ? 6 / Math.sqrt(tall) : null), clapper: null, drawn: { body, clapper: new Map() }, sway: { light: o.light ?? false, dies: o.dies ?? 0.32, twist: o.twist ?? 1 }, strung: o.strung ?? null, seat: o.seat ?? null });
}
/**
 * A cable through `pts` that dips when something on it is knocked, and passes that on along its whole length. It's fast at every point `held` names, such as where it goes over a wheel, and gives most half way between.
 * `draw` draws one stretch of it, from `a` to `b`. Give it a point every couple of metres, or the dip has corners. What comes back says where on it a spot is, for the `strung` of whatever hangs there.
 */
export function cable(k: Kit, pts: readonly V3[], held: (p: V3, i: number) => boolean, draw: (a: V3, b: V3, i: number) => void): (p: V3) => Strung {
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1]! + Math.hypot(...pts[i]!.map((v, j) => v - pts[i - 1]![j]!))); const wire: Wire = { holds: run.filter((_, i) => held(pts[i]!, i)) };
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; hung(k, a, () => draw(a, b, i), { most: 0, strung: { wire, from: run[i]!, to: run[i + 1]!, way: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] } }); }
  return (p) => { let near = Infinity, at = 0; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, d = pts[i + 1]!.map((v, j) => v - a[j]!), L = run[i + 1]! - run[i]!, t = Math.max(0, Math.min(1, d.reduce((s, v, j) => s + v * (p[j]! - a[j]!), 0) / (L * L))), far = Math.hypot(...a.map((v, j) => v + d[j]! * t - p[j]!)); if (far < near) { near = far; at = run[i]! + L * t; } } return { wire, from: at, to: at, way: [0, 0, 0] }; };
}
