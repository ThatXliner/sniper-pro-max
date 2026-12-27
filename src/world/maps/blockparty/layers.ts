import { Kit, type Batch } from "../../kit";
import { turned } from "../../parts/hand";
import type { V3 } from "../../parts/mesh";
import { propOf } from "../../props";

/*
 * Two ways to draw without touching what players bump into or what the light was worked out from.
 * `later` adds things to look at and nothing else. `ghost` keeps something's solid part and its share of the light, and takes it out of the picture, so `later` can draw it better.
 */
type Span = [from: number, to: number];
const hidden = new WeakMap<Batch, Span[]>();
export function later(k: Kit, draw: () => void) {
  const { soup } = k, tris = soup.solid.length, lamps = k.lamps.length, props = k.props.length, dice = k as unknown as { seed: number }, seed = dice.seed; draw();
  soup.pos.length = tris * 9; soup.albedo.length = tris * 3; soup.surface.length = tris; soup.solid.length = tris; k.lamps.length = lamps; dice.seed = seed; for (const p of k.props.slice(props)) if (propOf(p.id).box) throw new Error(`${p.id} is solid, so it can't be drawn later`);
}
export function ghost<T>(k: Kit, draw: () => T): T {
  const was = new Map([...k.batches].map(([s, b]) => [s, b.idx.length])), made = draw(); for (const [s, b] of k.batches) { const from = was.get(s) ?? 0; if (b.idx.length > from) { const l = hidden.get(b); if (l) l.push([from, b.idx.length]); else hidden.set(b, [[from, b.idx.length]]); } } return made;
}
export const HIDDEN = 1, BURIED = 2;
/** For each triangle in a batch, whether it's hidden. */
export const marks = (b: Batch) => { const m = new Uint8Array(b.idx.length / 3); for (const [a, e] of hidden.get(b) ?? []) m.fill(HIDDEN, a / 3, e / 3); return m; };
type Box = Parameters<Kit["box"]>;
/** A bar no thicker than a thumb, with three sides that shade as if it was round. It's still square to walk into, and in the light. */
function rod(k: Kit, box: Kit["box"], a: Box): boolean {
  const [s, x, y, z, w, h, d, o = {}] = a, e = [w, h, d], long = e.indexOf(Math.max(w, h, d)), [u, v] = [(long + 1) % 3, (long + 2) % 3], [p, q] = [e[u]!, e[v]!]; if (Math.max(p, q) > 0.045 || Math.min(p, q) < 0.011 || Math.max(p, q) > Math.min(p, q) * 1.4 || e[long]! < 0.2) return false;
  const drawn = k.batches; k.batches = new Map(); try { box.apply(k, a); } finally { k.batches = drawn; }
  const { put, way } = turned([x, y + h / 2, z], o.yaw, o.pitch, o.roll), half = e[long]! / 2, at = (i: number, end: number): V3 => { const c: V3 = [0, 0, 0]; c[long] = end * half; c[u] = Math.cos((i * Math.PI) / 1.5) * p * 0.64; c[v] = Math.sin((i * Math.PI) / 1.5) * q * 0.64; return c; }, out = (i: number) => { const c = at(i, 0), L = Math.hypot(...c); return way([c[0] / L, c[1] / L, c[2] / L]); }, tip = (end: number) => { const c: V3 = [0, 0, 0]; c[long] = end; return way(c); };
  for (let i = 0; i < 3; i++) { const uv = (end: number, j: number): [number, number] => [j * p, y + (end > 0 ? e[long]! : 0)]; k.poly(s, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)].map(put), [out(i), out(i + 1), out(i + 1), out(i)], [uv(-1, i), uv(-1, i + 1), uv(1, i + 1), uv(1, i)], o.tint, false, false); }
  for (const end of [1, -1]) k.poly(s, (end > 0 ? [0, 1, 2] : [2, 1, 0]).map((i) => put(at(i, end))), tip(end), [[0, 0], [p, 0], [0, q]], o.tint, false, false);
  return true;
}
/** While it draws, bars and boards thinner than `under` get square edges, and rods three sides. Nobody can see a bevel on a baluster, and it's four times the triangles. Shared parts draw on kits of their own too, so it's done to all of them, and undone after. */
export function plainer(under: number, draw: () => void) {
  const box = Kit.prototype.box; Kit.prototype.box = function (...a) { if (rod(this, box, a)) return; const [s, x, y, z, w, h, d, o = {}] = a; box.call(this, s, x, y, z, w, h, d, Math.min(w, h, d) > under ? o : { ...o, bevel: 0 }); };
  try { draw(); } finally { Kit.prototype.box = box; }
}
