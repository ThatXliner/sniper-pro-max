import type { Kit, Post } from "../kit";
import type { V2, V3 } from "./forms";
import { within } from "./hand";

/** Where a piece of the map stands and which way it's turned. `flip` swaps its left and right first. */
export interface Frame { x?: number; y?: number; z?: number; yaw?: number; flip?: boolean }

const mover = ({ x = 0, y = 0, z = 0, yaw = 0, flip = false }: Frame) => {
  const tidy = (n: number) => Math.round(n * 1e9) / 1e9, c = tidy(Math.cos(yaw)), s = tidy(Math.sin(yaw)), f = flip ? -1 : 1, turn = (p: readonly number[]): V3 => [c * p[0]! * f + s * p[2]!, p[1]!, -s * p[0]! * f + c * p[2]!];
  return {
    turn, move: (p: readonly number[]): V3 => { const q = turn(p); return [q[0] + x, q[1] + y, q[2] + z]; },
    // the same two for a whole list from `i` on, where it is, without an array for each corner
    turnAll: (a: number[], i: number) => { for (; i < a.length; i += 3) { const u = a[i]!, w = a[i + 2]!; a[i] = c * u * f + s * w; a[i + 2] = -s * u * f + c * w; } },
    moveAll: (a: number[], i: number) => { for (; i < a.length; i += 3) { const u = a[i]!, w = a[i + 2]!; a[i] = c * u * f + s * w + x; a[i + 1] = a[i + 1]! + y; a[i + 2] = -s * u * f + c * w + z; } },
  };
};
/** Runs `draw` in coordinates of its own, then moves everything it made. Any code that draws on a Kit works in here, and frames nest. */
export function place(k: Kit, frame: Frame, draw: () => void) {
  const was = new Map([...k.batches].map(([s, b]) => [s, [b.pos.length, b.idx.length]])), tris = k.soup.pos.length, props = k.props.length, lamps = k.lamps.length, loose = k.loose; if (frame.flip) k.mirrored = !k.mirrored; const { turn, move, turnAll, moveAll } = mover(frame); try { within(move, draw); } finally { if (frame.flip) k.mirrored = !k.mirrored; }
  for (const [s, b] of k.batches) { const [from, idx] = was.get(s) ?? [0, 0]; moveAll(b.pos, from!); turnAll(b.nor, from!); if (frame.flip) for (let i = idx!; i < b.idx.length; i += 3) [b.idx[i + 1], b.idx[i + 2]] = [b.idx[i + 2]!, b.idx[i + 1]!]; }
  const pos = k.soup.pos; moveAll(pos, tris);
  if (frame.flip) for (let i = tris; i < pos.length; i += 9) for (let j = 3; j < 6; j++) [pos[i + j], pos[i + j + 3]] = [pos[i + j + 3]!, pos[i + j]!];
  for (const p of k.props.slice(props)) { p.pos = move(p.pos); p.yaw = (frame.flip ? -p.yaw : p.yaw) + (frame.yaw ?? 0); } for (const l of k.lamps.slice(lamps)) l.pos = move(l.pos); k.carry(loose, move, turn, { flip: frame.flip });
}

/** Somewhere to fight from, as the parts report it: a window, a doorway or the gap between two merlons. `at` is on the floor in the opening and `out` points through it. */
export interface Spot { at: V3; out: V2; kind: "window" | "door" | "gap" }

/**
 * Lays a map out once for both teams and keeps its posts, spawns and lanes.
 * Team 0 starts at +z. `twin` says how the other half is made: "turn" is half way round (a jump on your left is on theirs too), "mirror" is across the middle, "none" is a map where you place both sides yourself.
 */
export class Plan {
  posts: Post[] = []; /** 1 while drawing team 0's half, -1 for the other */ side: 1 | -1 = 1; private stack: Frame[] = []; private k!: Kit;
  constructor(readonly twin: "turn" | "mirror" | "none" = "turn", /** which side a spot belongs to, when it isn't the half it's in */ readonly teamOf: (p: V3) => 0 | 1 = (p) => (p[2] > 0 ? 0 : 1)) {}
  private get other(): Frame { return { yaw: Math.PI, flip: this.twin === "mirror" }; }
  /** Draws `half` for both teams, then `middle` once. */
  build(k: Kit, half: (k: Kit) => void, middle?: (k: Kit) => void) {
    this.k = k; this.posts.length = 0; this.side = 1; this.stack = []; half(k);
    if (this.twin !== "none") { this.side = -1; this.at(this.other, () => half(k)); this.side = 1; } middle?.(k);
  }
  /** One thing for team 0's half, another for the other's: paint, props, jokes. */
  by<T>(own: T, theirs: T) { return this.side > 0 ? own : theirs; }
  /** Draws something in its own coordinates, somewhere else. Posts made in here move with it. */
  at(frame: Frame, draw: () => void) { this.stack.push(frame); try { place(this.k, frame, draw); } finally { this.stack.pop(); } }
  private world(p: V3): V3 { return this.stack.reduceRight((q, f) => mover(f).move(q), p); }

  /** Somewhere a bot fights: it hides at `cover` and leans out to `peek`. */
  post(cover: V3, peek: V3, extra: Partial<Post> = {}) { const p = this.world(peek); this.posts.push({ cover: this.world(cover), peek: p, team: this.teamOf(p), ...extra }); }
  /** Several at one height: [cover x, cover z, peek x, peek z]. */
  row(y: number, extra: Partial<Post>, ...list: [number, number, number, number][]) { for (const [a, b, c, d] of list) this.post([a, y, b], [c, y, d], extra); }
  /** Posts at the openings a part gave back. `aside` is how far along the wall they hide. Leave some out with `every`, or the enemy has too many places to watch. */
  guard(spots: Spot[], o: { every?: number; aside?: number; back?: number } & Partial<Post> = {}) {
    const { every = 1, aside, back, ...extra } = o;
    spots.forEach((s, i) => {
      if (i % every) return; const g = i % 2 ? 1 : -1, [ox, oz] = s.out, gap = s.kind === "gap", a = (aside ?? (gap ? 0.85 : 1.45)) * g, b = back ?? (gap ? 0.75 : 1.5), p = gap ? 0.55 : s.kind === "door" ? 0.2 : 0.8;
      this.post([s.at[0] - ox * b - oz * a, s.at[1], s.at[2] - oz * b + ox * a], [s.at[0] - ox * p, s.at[1], s.at[2] - oz * p], extra);
    });
  }
  /** Posts spread along a parapet, a rail or a low wall, `n` of them looking `out`. */
  line(from: V2, to: V2, y: number, out: V2, n: number, extra: Partial<Post> = {}) {
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t; this.post([x - out[0] * 2, y, z - out[1] * 2], [x - out[0] * 0.5, y, z - out[1] * 0.5], extra); }
  }
  /** Both teams' spawns from team 0's. Six or more, out of sight of the enemy. */
  spawns(own: V3[], theirs = own.map((p) => this.twinOf(p))): [V3[], V3[]] { return [own, theirs]; }
  /** Lanes run from team 0's end to the other. Each gets its twin, unless it's the same one the other way round. */
  lanes(...own: V3[][]): V3[][] {
    if (this.twin === "none") return own;
    return own.flatMap((l) => { const t = l.map((p) => this.twinOf(p)).reverse(); return t.every((p, i) => Math.hypot(p[0] - l[i]![0], p[1] - l[i]![1], p[2] - l[i]![2]) < 1) ? [l] : [l, t]; });
  }
  /** The same spot on the other team's side. */
  twinOf(p: V3): V3 { return this.twin === "none" ? p : mover(this.other).move(p); }
}
