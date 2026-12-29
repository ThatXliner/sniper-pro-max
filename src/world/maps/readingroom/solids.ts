import { Kit, linear, Turned } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { seen } from "../../parts/hand";
import type { V2, V3 } from "../../parts/forms";

type BoxOpts = NonNullable<Parameters<Kit["box"]>[7]>;
/** The sides of a box, two triangles each. A corner's number has 1 in it for +x, 2 for +y and 4 for +z. The kit goes round them the same way. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;

/** A kit that draws nothing, for what feet, bullets and the bake know but the eye doesn't. Most of this room is drawn by hand over plain shapes, and drawing those too, only to throw them away, took a third of the time it takes to build. */
class Solids extends Kit {
  constructor(private of: Kit) { super(); this.soup = of.soup; this.props = of.props; this.lamps = of.lamps; this.bells = of.bells; this.panes = of.panes; this.hung = of.hung; this.looseThings = of.looseThings; this.flights = of.flights; this.mirrored = of.mirrored; }
  override rand(a = 0, b = 1) { return this.of.rand(a, b); }
  override poly(s: SurfaceId, pts: V3[], _n: V3 | V3[], _uv: V2[], tint = 0xffffff, solid = true, soup = true) { if (soup) for (let i = 1; i < pts.length - 1; i++) this.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, linear(tint), solid); }
  override box(s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true, cy = y + h / 2, P: V3[] = [];
    for (let i = 0; i < 8; i++) { const lx = i & 1 ? w / 2 : -w / 2, ly = i & 2 ? h / 2 : -h / 2, lz = i & 4 ? d / 2 : -d / 2; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
    for (const q of SIDES) { this.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, hard); this.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, hard); }
  }
  override cyl(s: SurfaceId, x: number, y: number, z: number, r0: number, r1: number, h: number, seg = 14, o: BoxOpts & { caps?: boolean } = {}) {
    const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true;
    const ring = (r: number, up: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, lx = Math.cos(a) * r, lz = Math.sin(a) * r; return [x + R.x(lx, up, lz), y + R.y(lx, up, lz), z + R.z(lx, up, lz)]; }), lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; this.tri(s, lo[i]!, hi[i]!, hi[j]!, c, hard); this.tri(s, lo[i]!, hi[j]!, lo[j]!, c, hard); if (i > 0 && i < seg - 1) { this.tri(s, hi[0]!, hi[j]!, hi[i]!, c, hard); this.tri(s, lo[0]!, lo[i]!, lo[j]!, c, hard); } }
  }
}
/** `unseen`, without drawing it first. Build with the kit it hands you. */
export function felt(k: Kit, make: (s: Kit) => void) { make(k instanceof Solids ? k : new Solids(k)); }
/** `instead`, likewise: `was` for feet, bullets and the bake, `now` for the eye. */
export function swap(k: Kit, was: (s: Kit) => void, now: (g: Kit) => void) { felt(k, was); seen(k, now); }
/** Whether anybody will see what this kit makes. */
export const shows = (k: Kit) => !(k instanceof Solids);
