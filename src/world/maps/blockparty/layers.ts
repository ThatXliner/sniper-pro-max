import { Kit, type Batch } from "../../kit";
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
/** While it draws, bars and boards thinner than `under` get square edges. Nobody can see a bevel on a baluster, and it's four times the triangles. Shared parts draw on kits of their own too, so it's done to all of them, and undone after. */
export function plainer(under: number, draw: () => void) {
  const box = Kit.prototype.box; Kit.prototype.box = function (s, x, y, z, w, h, d, o = {}) { box.call(this, s, x, y, z, w, h, d, Math.min(w, h, d) > under ? o : { ...o, bevel: 0 }); };
  try { draw(); } finally { Kit.prototype.box = box; }
}
