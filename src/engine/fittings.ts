import * as THREE from "three";
import type { Board, Fixtures, Hit } from "../game/fixtures";
import type { LooseThings } from "../game/loose";
import type { Part, Work } from "../world/kit";
import { onLine } from "../world/parts/machine";
import type { SurfaceId } from "../world/surfaces";
import { calm } from "./lens";
import type { Movers } from "./movers";

/** Where a light's corners are on the graphics card. */
interface Spot { geo: THREE.BufferGeometry; list: ArrayLike<number>; /** every corner of it as it was built */ rest: ArrayLike<number> }
const smooth = (t: number) => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp;
/** How far a belt has got, from 0 to 1: up to speed in a second, then steady, then down again. */
const steady = (t: number, secs: number) => { const r = Math.min(1, secs / 3) / secs, v = 1 / (1 - r); return t < r ? (v * t * t) / (2 * r) : t > 1 - r ? 1 - (v * (1 - t) ** 2) / (2 * r) : v * (t - r / 2); };
const M = new THREE.Matrix4(), N = new THREE.Matrix4(), A = new THREE.Vector3();
/** Seconds the stick of a clapperboard takes to come down. */
const SNAP = 0.05;
/** Where one part of a machine is, `age` seconds after it was set going, or null for where it was built. */
export function stance({ move, pivot: [x, y, z], axis, by, times, wait, secs, way }: Part, age: number | null): THREE.Matrix4 | null {
  const t = age === null ? 0 : clamp((age - wait) / secs, 0, 1); A.set(...axis);
  if (move === "run") { const big = age === null ? 0 : Math.min(1, t * secs * 8, (1 - t) * secs * 8); return big === 1 ? null : M.makeTranslation(x, y, z).multiply(N.makeScale(big, big, big)).multiply(N.makeTranslation(-x, -y, -z)); }
  if (!t || (t === 1 && move !== "shift" && move !== "ride" && (move !== "turn" || Number.isInteger(by)))) return null;
  const s = t * secs, shut = move === "snap" ? (s < SNAP ? (s / SNAP) ** 2 : 1 - smooth(clamp((t - 0.45) / 0.55, 0, 1))) : smooth(t); if (move === "turn" || move === "snap") return M.makeTranslation(x, y, z).multiply(N.makeRotationAxis(A, shut * by * Math.PI * 2)).multiply(N.makeTranslation(-x, -y, -z));
  if (move === "ride") { const { line, from, belt } = way!, a = onLine(line, from), b = onLine(line, from + Math.min(by, belt * steady(t, secs))); return M.makeTranslation(...b.at).multiply(N.makeRotationY(b.yaw - a.yaw)).multiply(N.makeTranslation(-a.at[0], -a.at[1], -a.at[2])); }
  const far = move === "press" ? by * Math.sin(Math.PI * t) : move === "shift" ? by * steady(t, secs) : ((steady(t, secs) * times) % 1) * by; return M.makeTranslation(A.multiplyScalar(far));
}

/** Draws a map's lights as they've been shot and its machines as they run. While nothing is hit it does nothing, and only what changed is sent. */
export class Fittings {
  private spots: Spot[][]; private shown: { hit: Hit | null; gone: number }[]; private who: Fixtures | null = null; private turn = -1; /** loose things that machines carry, by the part that is one */ private riders: Map<Part, number> | null = null; private off = -1; private seed: number[];
  /**
   * @param skins the shapes a surface is drawn with, and which corner of each a corner of the map's own became
   * @param base where the machines' parts start among the movers
   */
  constructor(readonly board: Board, private movers: Movers, private base: number, skins: (on: number, id: SurfaceId, list: readonly number[]) => Spot[]) {
    this.spots = board.lights.map((l) => l.corners.flatMap(({ surf, list }) => skins(l.on, surf, list))); this.shown = board.lights.map(() => ({ hit: null, gone: 0 })); this.seed = board.lights.map((_, i) => 2 + ((i * 37) % 61));
    // it's there from the start, or the first hit would wait for the graphics card to learn a new kind of corner
    for (const { geo } of this.spots.flat()) if (!geo.getAttribute("shot")) geo.setAttribute("shot", new THREE.BufferAttribute(new Float32Array(geo.getAttribute("position").count * 4), 4).setUsage(THREE.DynamicDrawUsage));
    this.run(() => null); movers.send();
  }
  /** Puts everything the way it is now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: Fixtures, loose?: LooseThings) {
    this.riders ??= new Map(loose?.list.flatMap((t, i) => (t.on ? [[t.on, i] as const] : []))); const off = loose && this.riders.size ? loose.turn : -1;
    if (this.who === who && this.turn === who.turn && this.off === off) return; this.who = who; this.turn = who.turn; this.off = off;
    this.shown.forEach((s, i) => { const hit = who.hits[i]!, gone = hit && calm() ? 1 : who.gone(i); if (s.hit === hit && s.gone === gone) return; const moved = s.hit !== hit; s.hit = hit; s.gone = gone; this.light(i, hit, gone, moved); });
    this.run((_, j) => who.hits[this.shown.length + j]?.age ?? null, (p) => { const i = this.riders!.get(p); return i !== undefined && !loose!.whole(i); }); this.movers.send();
  }
  private run(age: (w: Work, j: number) => number | null, gone: (p: Part) => boolean = () => false) { let n = this.base; this.board.works.forEach((w, j) => { const t = age(w, j); for (const p of w.parts) this.movers.pose(n++, gone(p) ? M.makeScale(0, 0, 0) : stance(p, t)); }); }
  private light(i: number, hit: Hit | null, gone: number, moved: boolean) {
    const u = new THREE.Vector3(), v = new THREE.Vector3(), p = new THREE.Vector3(); if (hit) { u.set(0, 1, 0).cross(hit.out); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize(); v.crossVectors(hit.out, u); }
    for (const { geo, list, rest } of this.spots[i]!) {
      const at = geo.getAttribute("shot") as THREE.BufferAttribute, to = at.array as Float32Array; let lo = Infinity, hi = -1;
      for (let k = 0; k < list.length; k++) { const c = list[k]!; lo = Math.min(lo, c); hi = Math.max(hi, c); to[c * 4] = gone; if (!moved) continue; if (hit) { p.set(rest[c * 3]!, rest[c * 3 + 1]!, rest[c * 3 + 2]!).sub(hit.point); to[c * 4 + 1] = p.dot(u); to[c * 4 + 2] = p.dot(v); } to[c * 4 + 3] = hit ? this.seed[i]! : 0; }
      if (hi >= 0) { at.addUpdateRange(lo * 4, (hi - lo + 1) * 4); at.needsUpdate = true; }
    }
  }
}
