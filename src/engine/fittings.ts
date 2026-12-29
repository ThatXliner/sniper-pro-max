import * as THREE from "three";
import type { Board, Fixtures, Hit } from "../game/fixtures";
import { flight, FITS, opens } from "../game/fixtures";
import type { LooseThings } from "../game/loose";
import type { Part, Work } from "../world/kit";
import { ECHOES, onLine } from "../world/parts/machine";
import type { SurfaceId } from "../world/surfaces";
import { calm } from "./lens";
import type { Movers } from "./movers";

/** Where a light's corners are on the graphics card. */
interface Spot { geo: THREE.BufferGeometry; list: ArrayLike<number>; /** every corner of it as it was built */ rest: ArrayLike<number> }
const smooth = (t: number) => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp;
/** How far a belt has got, from 0 to 1: up to speed in a second, then steady, then down again. */
const steady = (t: number, secs: number) => { const r = Math.min(1, secs / 3) / secs, v = 1 / (1 - r); return t < r ? (v * t * t) / (2 * r) : t > 1 - r ? 1 - (v * (1 - t) ** 2) / (2 * r) : v * (t - r / 2); };
const M = new THREE.Matrix4(), N = new THREE.Matrix4(), A = new THREE.Vector3(), P = new THREE.Vector3();
/** Out of sight. */
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Metres a second a second, and radians of the first swing of something that has just dropped. */
const G = 9.81, FLUNG = 0.42;
/** Seconds the stick of a clapperboard takes to come down. */
const SNAP = 0.05;
/** How much of a leaf's turn it takes to fall. Then it lies there a moment, or nobody could read it. */
const FALLS = 0.75;
/** Seconds a lamp takes to swing down off its hook. */
const SAGS = 0.34;
/** Seconds what falls flat takes to go down, and to pop up and stop wobbling. */
const FLAT = 0.16;
export const POPS = 0.8;
/** Metres an escalator's steps shake by while it strains, and by as it sticks. */
const STRAINS = 0.006, STICKS = 0.016;
/** How far a dead escalator's steps have got `s` seconds after it was hit, as a share of one step of `by` metres. It never goes back but for its shaking, and what it does last is lie still. */
function ground(s: number, secs: number, by: number) {
  let far = 0, shakes = s < FITS[0][0] ? STRAINS * s : 0; for (const [at, long, to, sticks] of FITS) { if (s < at) break; const k = Math.min(1, (s - at) / long), turns = Math.PI * 2 * sticks; far += (to - far) * (k - (0.9 * Math.sin(turns * k)) / turns); shakes = STICKS * Math.exp((at - s) * 5); }
  return far + (Math.sin(s * 78) * shakes * clamp((secs - s) * 2, 0, 1)) / by;
}
/** Where one part of a machine is, `age` seconds after it was set going, or null for where it was built. `lean` is 1 or -1, for what leans whichever way it's pushed. */
export function stance({ move, pivot: [x, y, z], axis, by, times, wait, secs, way, of = 1 }: Part, age: number | null, lean = 1): THREE.Matrix4 | null {
  const t = age === null ? 0 : clamp((age - wait) / secs, 0, 1);
  if (move === "flap") { // first, and without a sum it can spare: a board has hundreds
    const s = t * times, on = Math.min(times, Math.floor(s)), after = (((by - on) % of) + of) % of, fall = Math.min(1, (s - on) / FALLS) ** 2; if (after === 1 ? fall : !after && !fall) return null;
    // once a leaf has landed, the one it landed on is covered
    if (after && (after !== of - 1 || fall === 1)) return GONE; M.makeRotationAxis(A.set(axis[0], axis[1], axis[2]), after ? Math.PI : fall * Math.PI); P.set(x, y, z).applyMatrix4(M); return M.setPosition(x - P.x, y - P.y, z - P.z);
  }
  A.set(...axis);
  if (move === "shed") return null; if (move === "run") { const big = age === null ? 0 : Math.min(1, t * secs * 8, (1 - t) * secs * 8); return big === 1 ? null : M.makeTranslation(x, y, z).multiply(N.makeScale(big, big, big)).multiply(N.makeTranslation(-x, -y, -z)); }
  if (move === "sprout") { const big = t % 1 ? Math.max(0, ground(t * secs, secs, by)) : 0, [a, b, c] = axis.map((v) => (Math.abs(v) > 1e-3 ? big : +(big > 0))) as [number, number, number]; return M.makeTranslation(x, y, z).multiply(N.makeScale(a, b, c)).multiply(N.makeTranslation(-x, -y, -z)); }
  const about = (turn: number, up = 0) => M.makeTranslation(x, y + up, z).multiply(N.makeRotationAxis(A, turn)).multiply(N.makeTranslation(-x, -y, -z));
  if (move === "drop") {
    if (!t) return M.makeTranslation(x, y, z).multiply(N.makeScale(0, 0, 0)).multiply(N.makeTranslation(-x, -y, -z)); if (t === 1) return null;
    // down to the end of its hose, a couple of bounces on it, and it swings about under them
    const s = t * secs, fall = Math.sqrt((2 * by) / G), up = s < fall ? by - (G * s * s) / 2 : by * 0.34 * Math.abs(Math.sin((s - fall) * 10)) * Math.exp((fall - s) * 4); return about(FLUNG * Math.sin(s * Math.sqrt(G / by)) * Math.exp(-0.75 * s) * (1 - t), up);
  }
  if (move === "sag") { if (!t) return null; const s = t * secs, on = s - SAGS; return about(by * (on < 0 ? (s / SAGS) ** 2 : 1 - 0.3 * Math.abs(Math.sin(on * 9)) * Math.exp(-3.5 * on) * (1 - t))); }
  if (!t || (t === 1 && move !== "shift" && move !== "ride" && (move !== "turn" || Number.isInteger(by)))) return null;
  if (move === "grind") return M.makeTranslation(A.multiplyScalar(by * ground(t * secs, secs, by)));
  if (move === "turn") return about(smooth(t) * by * Math.PI * 2); if (move === "snap") { const s = t * secs; return about((s < SNAP ? (s / SNAP) ** 2 : 1 - smooth(clamp((t - 0.45) / 0.55, 0, 1))) * by * Math.PI * 2); }
  if (move === "shake") return about(by * Math.sin(t * times * Math.PI * 2) * Math.sin(t * Math.PI) ** 2);
  if (move === "fall") {
    // it slaps down and jumps a little, and springs back up past where it was
    const s = t * secs, up = s - secs + POPS, far = s < FLAT ? (s / FLAT) ** 2 : up < 0 ? 1 - 0.14 * Math.abs(Math.sin((s - FLAT) * 14)) * Math.exp((FLAT - s) * 9) : Math.exp(-7 * up) * Math.cos(up * 15) * (1 - up / POPS); return about(lean * far * by * Math.PI * 2);
  }
  if (move === "spin") return about((1 - (1 - t) ** 3) * by * Math.PI * 2); if (move === "sway") return about(lean * by * Math.sin(t * times * Math.PI * 2) * Math.exp(-2.6 * t) * (1 - t));
  if (move === "ride") { const { line, from, belt } = way!, a = onLine(line, from), b = onLine(line, from + Math.min(by, belt * steady(t, secs))); return M.makeTranslation(...b.at).multiply(N.makeRotationY(b.yaw - a.yaw)).multiply(N.makeTranslation(-a.at[0], -a.at[1], -a.at[2])); }
  const far = move === "press" ? by * Math.sin(Math.PI * t) : move === "shift" ? by * steady(t, secs) : ((steady(t, secs) * times) % 1) * by; return M.makeTranslation(A.multiplyScalar(far));
}

/** Which way round its hinge a hit pushes something. */
const leans = ({ pivot, axis }: Part, { point, out }: Hit) => (A.set(...axis).cross(P.set(point.x - pivot[0], point.y - pivot[1], point.z - pivot[2])).dot(out) > 0 ? -1 : 1);
/** How fast the ring from a hit runs over loose plates, in metres a second, how far off it throws them a third as high, how far off not at all, how long one is in the air, and how much of that it bounces, and how far it tips, in radians. */
const WAVE = { speed: 15, fades: 9, far: 24, air: 0.3, bounce: 0.4, tips: 0.028 };
/** Where a loose plate is, `age` seconds after a hit at `at`: up as the ring gets to it, leading edge first, down, and one bounce. It never goes lower than it lies. */
function hopped({ pivot: [x, y, z], axis, by }: Part, age: number, at: THREE.Vector3): THREE.Matrix4 | null {
  const dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, y - at.y, dz); if (d > WAVE.far) return null; const high = Math.exp(-d / WAVE.fades) * (1 - d / WAVE.far); let up = 0, tip = 0;
  for (let i = -1; i < ECHOES.length; i++) { const e = ECHOES[i], t = (age - (e?.after ?? 0) - d / WAVE.speed) / WAVE.air, loud = (e?.loud ?? 1) * high; if (t <= 0 || t >= 1 + WAVE.bounce) continue; const u = t < 1 ? t : (t - 1) / WAVE.bounce, k = t < 1 ? loud : loud * WAVE.bounce ** 2; up += 4 * u * (1 - u) * k; tip += Math.sin(u * Math.PI * 2) * k * WAVE.tips; }
  if (!up) return null; const L = Math.hypot(dx, dz) || 1; A.set(-dz / L, 0, dx / L); up *= by; return M.makeTranslation(x + axis[0] * up, y + axis[1] * up, z + axis[2] * up).multiply(N.makeRotationAxis(A, tip)).multiply(N.makeTranslation(-x, -y, -z));
}
/** Where one part of a machine is after hit `h` on it, or null for where it was built. */
export const posed = (w: Work, p: Part, h: Hit | null) => p.move === "leap" ? h && M.makeTranslation(0, flight(p, h).y, 0) : p.move === "hop" ? h && hopped(p, h.age, h.point) : stance(p, h && (h.age < w.secs ? h.age - opens(w, p, h.point) + p.wait : Infinity), h && (p.move === "sway" || p.move === "fall") ? leans(p, h) : 1);
/** Draws a map's lights as they've been shot and its machines as they run. While nothing is hit it does nothing, and only what changed is sent. */
export class Fittings {
  private spots: Spot[][]; private shown: { hit: Hit | null; gone: number }[]; private who: Fixtures | null = null; private turn = -1; /** loose things that machines carry, by the part that is one */ private riders: Map<Part, number> | null = null; private off = -1; private seed: number[]; /** what each machine was last drawn for */ private ran: { hit: Hit | null; age: number; off: number }[] = [];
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
    this.shown.forEach((s, i) => { const hit = who.hits[i]!, gone = hit && calm() ? +(hit.age >= 0) : who.gone(i); if (s.hit === hit && s.gone === gone) return; const moved = s.hit !== hit; s.hit = hit; s.gone = gone; this.light(i, hit, gone, moved); });
    this.run((j) => who.hits[this.shown.length + j] ?? null, (p) => { const i = this.riders!.get(p); return i !== undefined && !loose!.whole(i); }); this.movers.send();
  }
  private run(hit: (j: number) => Hit | null, gone: (p: Part) => boolean = () => false) {
    const { off } = this; let n = this.base; this.board.works.forEach((w, j) => {
      const h = hit(j), age = h?.age ?? -1, was = this.ran[j], from = n; n += w.parts.length; if (was && was.hit === h && was.age === age && was.off === off) return; this.ran[j] = { hit: h, age, off };
      w.parts.forEach((p, i) => { const m = gone(p) ? M.makeScale(0, 0, 0) : posed(w, p, h); if (p.hung === undefined) this.movers.pose(from + i, m); else this.movers.lift(p.hung, m); });
    });
  }
  private light(i: number, hit: Hit | null, gone: number, moved: boolean) {
    /* it went by itself or it's paper, so there are no cracks in it: they're far off to the side */ const whole = hit && (!hit.out.lengthSq() || !!this.board.paper?.has(this.board.lights[i]!.on));
    const u = new THREE.Vector3(), v = new THREE.Vector3(), p = new THREE.Vector3(); if (hit) { u.set(0, 1, 0).cross(hit.out); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize(); v.crossVectors(hit.out, u); }
    for (const { geo, list, rest } of this.spots[i]!) {
      const at = geo.getAttribute("shot") as THREE.BufferAttribute, to = at.array as Float32Array; let lo = Infinity, hi = -1;
      for (let k = 0; k < list.length; k++) { const c = list[k]!; lo = Math.min(lo, c); hi = Math.max(hi, c); to[c * 4] = gone; if (!moved) continue; if (whole) to[c * 4 + 1] = to[c * 4 + 2] = 9; else if (hit) { p.set(rest[c * 3]!, rest[c * 3 + 1]!, rest[c * 3 + 2]!).sub(hit.point); to[c * 4 + 1] = p.dot(u); to[c * 4 + 2] = p.dot(v); } to[c * 4 + 3] = hit ? this.seed[i]! : 0; }
      if (hi >= 0) { at.addUpdateRange(lo * 4, (hi - lo + 1) * 4); at.needsUpdate = true; }
    }
  }
}
