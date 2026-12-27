import { Kit, vertex } from "../../kit";
import { unseen } from "../../shapes";
import type { V2, V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";
import { luck, near, seen, squeeze } from "../../parts/hand";
import { batch, lerp, loft, mix, rgb, stick } from "../../parts/mesh";
import { leftOn } from "../../parts/street";

/** One sandbag as `sandbags` in parts/yard.ts makes it, without its flat underside, which lies on the row below. Its red says which of a ticking bag's two stripes a corner is on. */
let made: { pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[] } | null = null;
function bag() {
  if (made) return made; const t = new Kit(), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.7;
  loft(t, "cloth", [[-0.33, 0.35], [-0.27, 0.85], [0, 1], [0.27, 0.85], [0.33, 0.35]].map(([z, r]) => Array.from({ length: 8 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 2; return [q(Math.cos(a)) * 0.25 * r!, 0.105 + q(Math.sin(a)) * 0.115 * (0.4 + 0.6 * r!), z!]; })), { solid: false, soup: false, crease: -0.2, tint: (_, j) => [j % 2, 0, 0] });
  const b = t.batches.get("cloth")!, up = (i: number) => b.nor[b.idx[i]! * 3 + 1]!; let w = 0;
  for (let i = 0; i < b.idx.length; i += 3) if (up(i) + up(i + 1) + up(i + 2) > -2.3) { b.idx[w++] = b.idx[i]!; b.idx[w++] = b.idx[i + 1]!; b.idx[w++] = b.idx[i + 2]!; }
  b.idx.length = w; squeeze(b, 0, 0); return (made = b);
}
/** Sandbags from one corner to the next, `rows` high. The same dice, shape and look as `sandbags`, but one bag is made and then copied, in a fifth of the time. */
export function bags(k: Kit, land: Pick<Land, "y">, [p0, p1]: [V2, V2], rows = 5) {
  const m = bag(), long = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), parts = Math.max(1, Math.round(long / 2.48)), way = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), at = (t: number): V3 => { const x = mix(p0[0], p1[0], t), z = mix(p0[1], p1[1], t); return [x, land.y(x, z), z]; };
  for (let j = 0; j < parts; j++) {
    const a = at(j / parts), b = at((j + 1) / parts), n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.62);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const u = lerp(a, b, (i + (r % 2 ? 0.75 : 0.25)) / n), p: V3 = [u[0] + k.rand(-0.03, 0.03), u[1] + r * 0.185 - 0.02, u[2] + k.rand(-0.03, 0.03)], yaw = way + k.rand(-0.09, 0.09), sand = k.pick([0xc8b48c, 0xbca880, 0xd4c298]);
      const l = luck(p), tick = l.one(24) ? l.pick([[0xe0dccc, 0x8a9ab0], [0xe0ccc0, 0xb88a80], [0x9aa07c, 0x8a9070]]).map(rgb) : null, own = rgb(near(l, sand, 0.09)), c = Math.cos(yaw), s = Math.sin(yaw), o = batch(k, "cloth"), base = o.pos.length / 3, { pos, nor, uv, col, idx } = m;
      for (let v = 0, w = 0; v < pos.length; v += 3, w += 2) vertex(o, c * pos[v]! + s * pos[v + 2]! + p[0], pos[v + 1]! + p[1], -s * pos[v]! + c * pos[v + 2]! + p[2], c * nor[v]! + s * nor[v + 2]!, nor[v + 1]!, -s * nor[v]! + c * nor[v + 2]!, uv[w]!, uv[w + 1]!, tick ? tick[col[v]!]! : own);
      for (const v of idx) o.idx.push(base + v);
    }
    { const l = luck(a, 5), p = lerp(a, b, l(0.2, 0.8)); seen(k, (g) => leftOn(g, l, [p[0], p[1] + rows * 0.185 + 0.008, p[2]], 5)); }
    unseen(k, () => stick(k, "cloth", [a[0], a[1] + rows * 0.0925, a[2]], [b[0], b[1] + rows * 0.0925, b[2]], 0.44, rows * 0.185 + 0.02, 0xffffff, true));
  }
}
