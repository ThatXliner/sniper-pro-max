import type { Batch, Cry, Hung, Kit, Slung, Strung, Taut, Wire } from "../kit";
import { surfaceOf, type SurfaceId } from "../surfaces";
import type { V3 } from "./forms";
import { squeeze } from "./hand";

export interface Hang {
  /** what it sounds like when it's hit, over the knock itself. Nothing unless told otherwise */ toll?: Hung["toll"]; pitch?: number;
  /** 1 for a bell as big as a person. Less swings further */ weight?: number; /** as far as it leans, in radians */ most?: number;
  /** radians a second it rocks at. What hangs goes by how long it is, and what stands is springy, unless told otherwise */ beat?: number;
  /** which way the bar it hangs from runs, for a sign that only swings to and fro */ yoke?: Hung["yoke"];
  /** it's light enough to stir when somebody runs by */ light?: boolean; /** how fast it dies down: a bell is 0.32, and a thin rod that sings is 0.05 */ dies?: number; /** how loosely it turns about its pivot, from 1 up */ twist?: number;
  /** whole turns a hit winds it up by, and then it runs down over ten seconds or so. Under 0 for the other way round */ spins?: number; /** a name shared by whatever runs on the same clockwork: hit one and they all go */ train?: string;
  /** what it sounds like when it's hit, over the knock itself, for one that isn't a bell */ cry?: Hung["cry"];
  /** bullets stop on it, or on something plain inside it */ solid?: boolean; /** cloth or rubber, so a round into it thuds and doesn't spark */ soft?: boolean;
  /** something solid it hangs from, which stays where it is but passes a knock on: where the middle of its foot is, and its outline from there up as [radius, height] */ mount?: Hung["mount"];
  /** it's a piece of a load on a crane, see `slung` */ slung?: Hung["slung"]; /** it's a boat, see `afloat` */ afloat?: boolean; /** it's a wheel on an axle through the pivot: a windmill's sails. A hit shoves it round, harder the farther out, and it's heavy */ wheel?: Hung["wheel"];
  /** the cable it hangs from, as `cable` gives it */ strung?: Strung; /** where people can stand on it */ seat?: Hung["seat"];
  /** how far in front of it whatever stops the bullet may be, in metres, and it still feels the hit */ under?: number;
  /** it's a door that stands open: `pivot` is its hinge and it only goes round that, to and fro. This is how it creaks */ hinge?: Cry;
  /** it's a flag on a rope that runs along `yoke`. It streams out and snaps, and its hem trails after the rest. Draw it inside `billows`, which says how free each bit of it is */ cloth?: boolean;
  /** how far what's solid stands out in front of it, in metres, and it still feels the hit */ under?: number; /** draws what a hit has to meet when what's drawn is too thin for anybody to hit */ feel?: () => void;
  /** it's flat and big, and rocks from end to end however it's hit. `yoke` is the way its face looks */ rocks?: boolean;
}
/**
 * Something that hangs from `pivot` and swings when it's hit, or stands on it and sways, as an aerial does. `draw` draws it as it hangs still, where it hangs.
 * What of it is solid or baked stays as it is: only the picture swings. It's cheap, so a map can have hundreds.
 * Gives back its place in `k.hung`, for a machine that starts when it's knocked (see `bells` in machine.ts) and for `loose` things that swing along with it.
 */
export function hung(k: Kit, pivot: V3, draw: () => void, o: Hang = {}): number {
  if (k.still) { draw(); return -1; } const body = new Map<SurfaceId, Batch>(); k.apart(body, draw); let lo = Infinity, hi = -Infinity, out = 0.03, ux = 0, uz = 0;
  for (const { pos } of body.values()) for (let i = 0; i < pos.length; i += 3) { lo = Math.min(lo, pos[i + 1]!); hi = Math.max(hi, pos[i + 1]!); ux += pos[i]! - pivot[0]; uz += pos[i + 2]! - pivot[2]; out = Math.max(out, Math.hypot(pos[i]! - pivot[0], pos[i + 2]! - pivot[2])); }
  let hull: Hung["hull"]; if (o.feel) { const fat = new Map<SurfaceId, Batch>(); k.apart(fat, o.feel, true); hull = { pos: [], idx: [] }; for (const { pos, idx } of fat.values()) { const n = hull.pos.length / 3; for (const v of pos) hull.pos.push(v); for (const v of idx) hull.idx.push(v + n); } }
  if (hi < lo) return -1; const stands = o.afloat || (lo + hi) / 2 > pivot[1], foot = stands ? pivot[1] : lo, tall = Math.max(0.05, hi - foot);
  return k.hung.push({ toll: o.toll ?? null, pitch: o.pitch ?? 1, at: [pivot[0], foot, pivot[2]], outline: [[out, 0], [out, tall]], solid: o.solid ?? false, pivot: [...pivot], yoke: o.hinge ? [ux / Math.hypot(ux, uz), uz / Math.hypot(ux, uz)] : (o.yoke ?? null), weight: o.weight ?? 0.5, most: o.most ?? 0.7, beat: o.beat ?? (stands ? 6 / Math.sqrt(tall) : null), clapper: null, drawn: { body, clapper: new Map() }, sway: { light: o.light ?? false, dies: o.dies ?? 0.32, twist: o.twist ?? 1, nailed: false, hinge: o.hinge, rocks: o.rocks, spins: o.spins, train: o.train, afloat: o.afloat, cloth: o.cloth }, hull, under: o.under, strung: o.strung ?? null, seat: o.seat ?? null, cry: o.cry ?? null, soft: o.soft, under: o.under, wheel: o.wheel, slung: o.slung, mount: o.mount ?? null }) - 1;
}
/**
 * A boat on the water, lying along `yaw`. `p` is its middle, at the water line. It rolls when it's shot, when somebody jumps on or off `deck`, and as the rings from a bell go under it.
 * Feet and bullets go by what was built, which stays put, so keep `most`, how far it rolls in radians, to two centimetres or so at the side of a deck people stand on.
 */
export function afloat(k: Kit, p: V3, yaw: number, most: number, draw: () => void, /** where people stand: how high over the water, and half its width and length. Left out, nobody can */ deck?: V3) {
  hung(k, p, draw, { afloat: true, most, yoke: [Math.sin(yaw), Math.cos(yaw)], beat: 2.4, dies: 0.12, twist: 0.05, weight: 1, soft: true, cry: ["hit_wood", 0.7], solid: !!deck, seat: deck && { at: [p[0], p[1] + deck[0], p[2]], half: [deck[1], deck[2]] } });
}
/** How far a load leans at most, in radians, and turns, and how far a rope whips for each metre of it. */
const LEANS = 0.15, TURNS = 0.035, WHIPS = 0.012, /** and how long a stretch of rope is drawn in one piece, in metres */ STRETCH = 1.2;
/**
 * A heavy load on a crane, hanging from `top` and lying along z. A shot at any of it sets it swinging, slowly, all of it together, and it groans at the end of each swing until it has settled.
 * People can stand on `load`, so its picture goes no further than `gives` metres from where it was built. The swing is all in what nobody can touch: the `beam` over it, and the ropes that go `up` from the beam to the crane and `down` to the load. Without a beam the ropes hold the load itself, and only they move much.
 * Gives back the place of every piece in `k.hung`, for the `bells` of a machine.
 */
export function slung(k: Kit, top: V3, { load, beam, up, down = [], rope, gives = 0.018, long = 6 }: { load: () => void; beam?: { y: number; draw: () => void }; /** from the crane to the beam */ up: [V3, V3][]; /** from the beam to the load */ down?: [V3, V3][]; rope: (a: V3, b: V3, /** it's one of those that go `down` */ sling: boolean) => void; gives?: number; /** metres from the middle of it to its end */ long?: number }): number[] {
  const on = k.hung.length, deep = top[1] - (beam?.y ?? up[0]![1][1]), small = gives / (LEANS * deep + TURNS * long), all: number[] = [];
  const piece = (draw: () => void, solid: boolean, held: Slung["held"], part?: Slung["part"]) => all.push(hung(k, top, draw, { most: LEANS, weight: 2, beat: 1.75, dies: 0.2, yoke: [0, 1], solid, slung: { on, deep, held, part, groans: ["load_groan", 1] } }));
  piece(load, true, [[top, small]]); if (beam) piece(beam.draw, false, [[[top[0], beam.y, top[2]], 1]]);
  const run = (a: V3, b: V3, from: number, to: number, whips: number) => { const L = Math.hypot(...b.map((v, i) => v - a[i]!)), n = whips ? Math.max(2, Math.round(L / STRETCH)) : 1, at = (t: number) => a.map((v, i) => v + (b[i]! - v) * t) as V3; for (let i = 0; i < n; i++) piece(() => rope(at(i / n), at((i + 1) / n), !whips), false, [[a, from], [b, to]], [i / n, (i + 1) / n, whips * L]); };
  for (const [a, b] of up) run(a, b, 0, beam ? 1 : small, WHIPS); for (const [a, b] of down) run(a, b, 1, small, 0); return all;
}
/**
 * A cable through `pts` that dips when something on it is knocked, and passes that on along its whole length. It's fast at every point `held` names, such as where it goes over a wheel, and gives most half way between.
 * `draw` draws one stretch of it, from `a` to `b`. Give it a point every couple of metres, or the dip has corners. What comes back says where on it a spot is, for the `strung` of whatever hangs there.
 * `taut` is for one that's pulled tight, like a bridge's: it quivers and rings instead of dipping.
 * `tied` is where on another cable it starts, as that one gives it. From then on the two are one, and a knock on either runs on along both.
 * `fast` is how many metres a second a knock goes along it. Left out, that's a steel rope, which is over before you've seen it. At 6 or so you can watch it go from one thing to the next.
 */
export function cable(k: Kit, pts: readonly V3[], held: (p: V3, i: number) => boolean, draw: (a: V3, b: V3, i: number) => void, { fast, taut, ...o }: { { tied, feel, cry, ...gives }: Omit<Wire, "holds"> & { tied?: Strung; cry?: Cry; /** draws one stretch thicker than it is; taut?: Taut } & (a: V3, b: V3) => void } = {}): (p: V3) => Strung {
  const run = [tied?.from ?? 0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1]! + Math.hypot(...pts[i]!.map((v, j) => v - pts[i - 1]![j]!))); const wire: Wire = tied?.wire ?? { holds: [], ...gives }; wire.holds.push(...run.filter((_, i) => held(pts[i]!, i)));
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; hung(k, a, () => draw(a, b, i), { most: 0, cry, feel: feel && (() => feel(a, b)), strung: { wire, from: run[i]!, to: run[i + 1]!, way: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] } }); }
  return (p) => { let near = Infinity, at = 0; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, d = pts[i + 1]!.map((v, j) => v - a[j]!), L = run[i + 1]! - run[i]!, t = Math.max(0, Math.min(1, d.reduce((s, v, j) => s + v * (p[j]! - a[j]!), 0) / (L * L))), far = Math.hypot(...a.map((v, j) => v + d[j]! * t - p[j]!)); if (far < near) { near = far; at = run[i]! + L * t; } } return { wire, from: at, to: at, way: [0, 0, 0] }; };
}
/** The same for a row of things on something stiff, such as the beams of a roof, that runs from `a` to `b`: a knock on one goes along to the rest, and what they hang from never gives. */
export function row(a: V3, b: V3, fast?: number): (p: V3) => Strung {
  const d = b.map((v, i) => v - a[i]!), L = Math.hypot(...d), wire: Wire = { holds: [0, L], fast };
  return (p) => { const at = Math.max(0, Math.min(L, d.reduce((s, v, i) => s + v * (p[i]! - a[i]!), 0) / L)); wire.holds.push(at); wire.holds.sort((x, y) => x - y); return { wire, from: at, to: at, way: [0, 0, 0] }; };
}

/** Something flat that stands on its foot: everything drawn between two corners of the map. */
export interface Flat { lo: V3; hi: V3; /** which way it's flat along, for one that only gives to and fro. Left out, it gives all round */ along?: Hung["yoke"]; /** metres its top goes at most */ most?: number; /** how high it is, for one with something thin sticking up out of it */ tall?: number; cry?: Hung["cry"] }
/**
 * Lets the flat fronts of a film set wobble when they're hit. Call it once the map is drawn: it takes what lies wholly inside each box out of the map and nails it down along its foot, `lo`'s height.
 * Feet and bullets go by what was built, which stays put, so keep `most` to a few centimetres. Leaves stay behind: they have a wind of their own.
 */
export function flats(k: Kit, list: readonly Flat[]) {
  if (k.still) return; const bodies = list.map(() => new Map<SurfaceId, Batch>());
  for (const [s, b] of k.batches) {
    if (surfaceOf(s).leaf) continue; const { pos, idx } = b, moved = new Map<number, number>(); let w = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const n = list.findIndex(({ lo, hi }) => { for (let j = 0; j < 3; j++) { const v = idx[i + j]! * 3; if (pos[v]! < lo[0] || pos[v]! > hi[0] || pos[v + 2]! < lo[2] || pos[v + 2]! > hi[2] || pos[v + 1]! < lo[1] || pos[v + 1]! > hi[1]) return false; } return true; });
      if (n < 0) { if (w !== i) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3; continue; }
      let to = bodies[n]!.get(s); if (!to) bodies[n]!.set(s, (to = { pos: [], nor: [], uv: [], col: [], idx: [], ...(b.fade ? { fade: [] } : {}) }));
      for (let j = 0; j < 3; j++) { const v = idx[i + j]!; let at = moved.get(v); if (at === undefined) { moved.set(v, (at = to.pos.length / 3)); for (const key of ["pos", "nor", "col"] as const) for (let c = 0; c < 3; c++) to[key].push(b[key][v * 3 + c]!); to.uv.push(b.uv[v * 2]!, b.uv[v * 2 + 1]!); if (b.fade) to.fade!.push(b.fade[v] ?? 2); } to.idx.push(at); }
    }
    idx.length = w; if (moved.size && !b.fade) squeeze(b, 0, 0);
  }
  list.forEach(({ lo, hi, along, most = 0.05, tall = hi[1] - lo[1], cry }, n) => {
    const body = bodies[n]!; if (!body.size) return; const mid: V3 = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], lean = most / tall;
    // a big rifle halfway up takes it nearly as far as it goes, and it's still again in two seconds
    k.hung.push({ toll: null, pitch: 1, at: mid, outline: [[0.1, 0], [0.1, tall]], solid: true, pivot: [...mid], yoke: along ?? null, weight: 0.12 / lean, most: lean, beat: 16 / Math.sqrt(tall), clapper: null, drawn: { body, clapper: new Map() }, sway: { light: false, dies: 0.16, twist: 1, nailed: true }, strung: null, seat: null, cry: cry ?? ["hit_wood", 0.7], mount: null });
  });
}
