import * as THREE from "three";
import type { Bell, Cry, Hollow, Hung, Strung, Taut, Slung, Toll, Wheel, Wire } from "../world/kit";
import type { Rifle } from "./config";
import { Faces } from "./faces";

/** How a bell hangs just now, in radians: which way and how far its mouth leans, how far it has turned, and where its clapper hangs, which is its own affair. */
export interface Swing { moving: boolean; x: number; z: number; turn: number; cx: number; cz: number; /** from 0 to 1, how firmly somebody standing on it holds it still */ grip: number; /** the last hit that shook a load on a crane: which way, as hard as it was, and how many seconds ago */ jx: number; jz: number; jolted: number }
/** A knock on its way along a wire, both ways from where it was struck. */
interface Jolt { wire: Wire; at: number; /** what was struck, which has had its knock */ who: number; hard: number; /** which way it was pushed */ x: number; y: number; z: number; /** metres in which it dies down to a third */ far: number; /** under 0 while it has yet to get here from another wire */ age: number }
/** Where a sound that moves is, so many seconds after it starts. */
export type Leg = [secs: number, x: number, y: number, z: number];
/** A sound that runs along a wire. Only one at a time is heard on each, so a new one takes over from the last. */
export interface Run { legs: Leg[]; over: string }
interface State extends Swing { vx: number; vz: number; vturn: number; vcx: number; vcz: number; /** 1 while all that moved it was somebody going by, so it soon hangs still again */ soft: number; /** seconds since the clapper last struck */ struck: number; /** how loud it rings, and since when */ loud: number; rung: number; /** 1 while somebody stands on it */ rider: number }
/** Rings on their way over the water from a bell that rang. */
interface Ripple { who: number; loud: number; age: number }
/** Where something met a bell. */
export interface Met { i: number; bell: Bell | Hung; point: THREE.Vector3; normal: THREE.Vector3; distance: number }

const S = new THREE.Vector3(), STEP = 1 / 120, G = 9.81, /** a lean this small can't be seen, so it's called still */ STILL = 0.0015, /** how far the clapper is from the metal */ GAP = 0.055;
/** Seconds each recording takes to fade to a third. */
const FADES: Record<Toll, number> = { church: 1.6, chapel: 1, temple: 4, cracked: 0.15, lantern: 0.12, duck: 0.25, tram: 0.25, crystal: 0.9, chair: 0.3 };
const still = (): State => ({ moving: false, x: 0, z: 0, turn: 0, cx: 0, cz: 0, vx: 0, vz: 0, vturn: 0, vcx: 0, vcz: 0, soft: 0, struck: 0, loud: 0, rung: -99, grip: 0, rider: 0, jx: 0, jz: 0, jolted: 99 });
const FIELDS = ["x", "z", "turn", "cx", "cz", "vx", "vz", "vturn", "vcx", "vcz", "soft", "grip", "rider", "jx", "jz", "jolted"] as const;
/** Somebody who might run past a lamp. */
export interface Goer { alive: boolean; pos: THREE.Vector3; vel: THREE.Vector3 }
/** Metres from somebody's chest to the bottom of what they stir, how fast they have to go, and how far it leans at most, in radians. Little enough to show nobody where anybody hides: walking and crouching stir nothing. */
const REACH = 2, RUN = 4, STIR = 0.05, /** and how much further a door gives, which is easily moved */ AJAR = 3, CELL = 2;
/** How hard a hard landing knocks what hangs under that floor, and how far under it that can be, in metres. */
const THUD = 0.12, FLOOR = 0.6;
/** Metres a second a knock goes along a steel wire, metres in which a round's dies down to a third and a pair of feet's does, how far the wire dips at most, how fast it bounces and how many seconds until that has died down to a third. */
const FAST = 24, FAR = 30, FEET = 4, DIP = 0.34, BOUNCE = 7.5, RINGS = 0.75, /** metres from where it's held to where it gives all it can */ GIVES = 7, /** how much of a knock the next one on the wire gets */ PASSES = 0.75, /** how many a wire carries at once */ KNOCKS = 6;
/** Seconds the sound of a tight wire runs along it, seconds between looks at where it has got to, and how much of a knock another wire tied to it gets. */
const SINGS = 2.1, LEG = 0.15, TIED = 0.7, /** how much further it goes off to the side than straight on */ ASIDE = 1.5;
/** Metres between two flags that are heard to snap. */
const FLAPS = 5, /** how fast the air of somebody running by turns a wheel, against how far it would lean a lamp */ NUDGE = 90;
/** Seconds the hem of a flag is behind the rest of it. */
export const TRAILS = 0.075;
/** How rings go over water: metres a second, how many sets of them there can be at once, and how far they roll a boat. */
export const RIPPLE = { fast: 9, most: 6, roll: 0.05 } as const;
/** Metres behind the first ring until the water is flat again. */
export const TAIL = 9;
/** How much of its swing something keeps with somebody on it, and how hard they knock it as they land on it or leave it. */
const HELD = 0.1, /** metres past the edge that feet still find it */ EDGE = 0.25, STEP_ON = 0.05, STEP_OFF = 0.09, /** how much harder than a chair on a cable they knock a boat, which gives so little */ HEAVE = 3;
/** A wheel: radians a second the hardest rifle gives it at the rim, for each unit of its kick, and how fast it goes at most. How much of a hit straight at the sails turns them, since they stand at a slant. How hard its uneven weight pulls it to rest, how fast it runs down, and how much faster once it's slow. */
const SHOVE = 10, WHIRL = 3.4, SLANT = 0.8, UNEVEN = 0.55, RUBS = 0.3, STICKS = 0.9, /** seconds between two creaks of it */ CREAK = 0.55;
/** A load on a crane: seconds between two groans, seconds in which the ropes stop whipping, how fast they whip for each metre they're short, and how fast at most, in turns a second. How far the beam hops as it takes the shock, in metres. How far it rolls for each radian the load leans. */
const GROANS = 2.9, WHIP = 0.75, TWANG = 24, SHARPEST = 6, HOP = 0.08, ROLLS = 1.5;
const cell = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);

/** How hard a round knocks a bell: about the lean, in radians, one of these gives a bell as big as a person when it lands on the lip. */
export const kick = (gun: Pick<Rifle, "power" | "damage">, share = 1) => (gun.power * 0.04 + gun.damage.torso * 0.0006) * share;
/** How loud a knock rings, from 0 to 1. */
export const loudness = (kick: number) => Math.min(1, Math.sqrt(kick / 0.4));

/** Which steel box a round hit, by its place in the list, or -1. */
export const struck = (all: readonly Hollow[], p: THREE.Vector3) => all.findIndex(({ at, half }) => Math.abs(p.x - at[0]) < half[0] + 0.06 && Math.abs(p.y - at[1]) < half[1] + 0.06 && Math.abs(p.z - at[2]) < half[2] + 0.06);

/** The bells of a map and whatever else hangs in it: what meets them, how they swing and when they ring. Every screen works it out for itself from the rounds it already sees fly. A bell's solid shape stays put while the picture of it swings. */
export class Bells {
  readonly state: State[]; /** where the ones that aren't bells begin */ private first: number; /** whether the `i`th is packed away, so that nothing can meet it yet */ stowed: (i: number) => boolean = () => false; private wide: number[]; private live = 0; private now = 0; private left = 0; /** the plain outlines a line can meet: every bell without a shape of its own, and whatever solid thing something else hangs from */ private round: { i: number; at: readonly number[]; outline: Bell["outline"]; wide: number }[]; private faces: Faces; /** the furthest behind what's solid anything here feels a hit */ private deep: number; /** some of them are met just where they are, and not by their outline */ private shaped: boolean; private paths = new Map<number, number[]>(); private seats = new Map<number, number[]>(); private under = new Set<number>(); /** what somebody stood on a frame ago */ private ridden = new Set<number>(); private wires: Wire[]; /** what hangs from each wire */ private hangers: number[][]; /** the tight ones tied to each */ private tied: { wire: Wire; from: number }[][]; /** the corners of each, from its start */ private lines: { far: number; p: THREE.Vector3 }[][]; /** when each last sang, and how loud */ private sang: { at: number; loud: number }[]; private jolts: Jolt[] = []; private ripples: Ripple[] = []; private boats: number[]; private wheels: number[]; /** the flags heard as a knock gets to them, one every few metres */ private flaps: Set<number>;
  /** @param toll one rings, this loud from 0 to 1. `noise` is what the rest make as they're hit */
  constructor(readonly list: readonly (Bell | Hung)[], private toll: (b: Bell, i: number, loud: number) => void = () => {}, private noise: (cry: Cry, at: THREE.Vector3, run?: Run) => void = () => {}) {
    this.first = list.findIndex((b) => "sway" in b); this.deep = Math.max(0, ...list.map((b) => b.under ?? 0)); this.state = list.map(still); this.wide = list.map((b) => Math.max(...b.outline.map(([r]) => r)));
    this.round = list.flatMap((b, i) => { const o = "sway" in b ? b.mount : b.hull ? null : b; return o ? [{ i, at: o.at, outline: o.outline, wide: Math.max(...o.outline.map(([r]) => r)) }] : []; });
    const own = (b: Bell | Hung) => ("sway" in b && !b.hull ? [...b.drawn.body.values()] : b.hull ? [b.hull] : []); this.shaped = list.some((b) => own(b).length); this.faces = new Faces(list, () => list.flatMap((b, i) => own(b).map(({ pos, idx }) => ({ pos, idx, who: () => i })))); this.faces.grow();
    this.boats = list.flatMap((b, i) => ("sway" in b && b.sway.afloat ? [i] : []));
    this.wheels = list.flatMap((b, i) => (wheelOf(b) ? [i] : [])); this.wires = [...new Set(list.flatMap((b) => ("sway" in b && b.strung ? [b.strung.wire] : [])))]; this.hangers = this.wires.map((w) => list.flatMap((b, i) => ("sway" in b && b.strung?.wire === w && b.most ? [i] : [])));
    this.tied = this.wires.map((w) => this.wires.flatMap((wire) => (wire.taut?.on?.wire === w ? [{ wire, from: wire.taut.on.from }] : []))); this.sang = this.wires.map(() => ({ at: -9, loud: 0 }));
    this.lines = this.wires.map((w) => { const all = list.flatMap((b) => ("sway" in b && b.strung?.wire === w && b.strung.to > b.strung.from ? [b] : [])).sort((a, b) => a.strung!.from - b.strung!.from), end = all.at(-1); return [...all.map((b) => ({ far: b.strung!.from, p: new THREE.Vector3(...b.pivot) })), ...(end ? [{ far: end.strung!.to, p: new THREE.Vector3(...end.pivot).add(S.set(...end.strung!.way)) }] : [])]; });
    this.flaps = new Set(this.hangers.flatMap((all) => { const heard = new Set<number>(); return all.filter((i) => { const { sway, strung } = list[i] as Hung, n = Math.floor(strung!.from / FLAPS); return !!sway.cloth && !heard.has(n) && !!heard.add(n); }); }));
    list.forEach((b, i) => { if (!("sway" in b) || !b.seat) return; const { at: [x, , z], half: [w, d] } = b.seat; for (let u = Math.floor((x - w - EDGE) / CELL); u <= Math.floor((x + w + EDGE) / CELL); u++) for (let v = Math.floor((z - d - EDGE) / CELL); v <= Math.floor((z + d + EDGE) / CELL); v++) { const c = cell(u * CELL, v * CELL), all = this.seats.get(c); if (all) all.push(i); else this.seats.set(c, [i]); } });
    list.forEach((b, i) => { if (!("sway" in b) || !b.sway.light) return; const [x, , z] = b.at, seen = new Set<number>(), [ux, uz] = b.yoke ?? [0, 0], long = b.yoke ? this.wide[i]! : 0; for (let d = -long; d <= long; d += CELL) for (const u of [-REACH, 0, REACH]) for (const w of [-REACH, 0, REACH]) seen.add(cell(x + ux * d + u, z + uz * d + w)); for (const c of seen) { const all = this.paths.get(c); if (all) all.push(i); else this.paths.set(c, [i]); } });
  }
  get moving() { return this.live > 0 || this.jolts.length > 0 || this.ripples.length > 0; }
  clear() { this.live = 0; this.jolts = []; this.ripples = []; this.ridden.clear(); for (const s of this.state) Object.assign(s, still()); }

  /** The first bell between `p` and `reach` metres on, other than the ones in `past`. */
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: ReadonlySet<number>): Met | null {
    let best = null as Met | null;
    for (const { i, at, outline, wide } of this.round) {
      if (past?.has(i)) continue; const bell = this.list[i]!, x = at[0]!, y = at[1]!, z = at[2]!, far = best?.distance ?? reach, tall = outline.at(-1)![1], ox = p.x - x, oy = p.y - y, oz = p.z - z;
      const t0 = THREE.MathUtils.clamp(-(ox * d.x + (oy - tall / 2) * d.y + oz * d.z), 0, far); if ((ox + d.x * t0) ** 2 + (oy + d.y * t0 - tall / 2) ** 2 + (oz + d.z * t0) ** 2 > wide * wide + tall * tall / 4) continue;
      const take = (t: number, nx: number, ny: number, nz: number) => { if (t < 0 || t > (best?.distance ?? reach) || nx * d.x + ny * d.y + nz * d.z >= 0) return; best = { i, bell, point: p.clone().addScaledVector(d, t), normal: new THREE.Vector3(nx, ny, nz).normalize(), distance: t }; };
      const flat = (h: number, r: number, up: number) => { const t = (h - oy) / d.y; if (Number.isFinite(t) && (ox + d.x * t) ** 2 + (oz + d.z * t) ** 2 <= r * r) take(t, 0, up, 0); }; flat(0, outline[0]![0], -1); flat(tall, outline.at(-1)![0], 1);
      for (let j = 0; j + 1 < outline.length; j++) {
        const [r0, y0] = outline[j]!, [r1, y1] = outline[j + 1]!; if (y1 - y0 < 1e-6) { flat(y0, Math.max(r0, r1), r1 < r0 ? 1 : -1); continue; } const s = (r1 - r0) / (y1 - y0), r = r0 + s * (oy - y0), a = d.x * d.x + d.z * d.z - s * s * d.y * d.y, b = ox * d.x + oz * d.z - r * s * d.y, c = ox * ox + oz * oz - r * r, q = b * b - a * c; if (q < 0) continue;
        for (const t of Math.abs(a) < 1e-9 ? [-c / (2 * b)] : [(-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a]) { const h = oy + d.y * t; if (h < y0 || h > y1) continue; const nx = ox + d.x * t, nz = oz + d.z * t; take(t, nx, -s * Math.hypot(nx, nz), nz); }
      }
    }
    let h = this.shaped ? this.faces.cast(p, d, best?.distance ?? reach + this.deep, { has: (i) => !!past?.has(i) || this.stowed(i) || this.turned(i) }) : null;
    // a wheel that's going round is met where it has got to
    for (const i of this.wheels) { if (!this.turned(i) || past?.has(i)) continue; const { pivot, wheel } = this.list[i] as Hung, hub = new THREE.Vector3(...pivot), axis = new THREE.Vector3(...wheel!.axis), at = this.state[i]!.turn, t = this.faces.cast(p.clone().sub(hub).applyAxisAngle(axis, -at).add(hub), d.clone().applyAxisAngle(axis, -at), h?.distance ?? best?.distance ?? reach, { has: (j) => j !== i }); if (t) h = { ...t, point: t.point.sub(hub).applyAxisAngle(axis, at).add(hub), normal: t.normal.applyAxisAngle(axis, at) }; }
    const own = h && this.list[h.who]!; return h && h.distance <= reach + (own!.under ?? 0) ? { i: h.who, bell: own!, point: h.point, normal: h.normal, distance: h.distance } : best;
  }
  private turned(i: number) { return !!this.state[i]!.turn && !!wheelOf(this.list[i]!); }
  /** Whether a spot is on a bell that can swing, where a mark would be left hanging in the air. */
  on(p: THREE.Vector3) {
    const near = this.shaped ? this.faces.near(p, 0.06) : -1; if (near >= 0) { const b = this.list[near]!; return !nailed(b) && !((floats(b) || slungOf(b)) && b.solid); } return this.list.some((b) => { const { most, hull, at: [x, y, z], outline } = b, h = p.y - y; if (!most || hull || nailed(b) || floats(b) || h < -0.06 || h > outline.at(-1)![1] + 0.06) return false; const j = Math.max(0, outline.findLastIndex(([, up]) => up <= h)), [r0, y0] = outline[j]!, [r1, y1] = outline[j + 1] ?? outline[j]!, r = y1 > y0 ? r0 + (r1 - r0) * THREE.MathUtils.clamp((h - y0) / (y1 - y0), 0, 1) : r0; return Math.hypot(p.x - x, p.z - z) < r + 0.06; });
  }

  /** Something knocks bell `i` at a point. `push` is which way, as long as the knock is hard (see `kick`). A bell already swinging takes it on top. */
  strike(i: number, at: THREE.Vector3, push: THREE.Vector3): void {
    const load = this.list[i] && this.leads(i); if (load !== undefined && load !== i) return this.strike(load, at, push);
    const bell = this.list[i], s = this.state[i]; if (!bell || !s) return; const hard = push.length(); this.ring(i, loudness(hard)); /* a blast gets to a lot of one wire at once, and that's one knock */ const first = !("sway" in bell && bell.strung) || this.pluck(i, bell.strung, at, push, hard); if (first && "sway" in bell && bell.cry && !(s.moving && s.struck < 0.12)) this.noise([bell.cry[0], bell.cry[1] * loudness(hard), bell.cry[2]], at); if (wheelOf(bell)) return this.shove(bell, s, at, push); if (!bell.most) return this.wind(i); if (flag(bell)) { this.stream(bell as Hung, s, push.x, push.z, hard); this.settle(bell, s); s.soft = 0; s.struck = 0; return this.wake(s); }
    // the further from what it hangs on, the more it swings, and off to one side it turns as well
    const [x, y, z] = bell.at, lip = bell.pivot[1] > y ? y : y + bell.outline.at(-1)![1], lever = THREE.MathUtils.clamp((bell.pivot[1] - at.y) / (bell.pivot[1] - lip), 0.2, 1), w = beat(bell), v = (w * lever) / bell.weight, R = bell.outline[0]![0], door = hinged(bell), rocks = "sway" in bell && bell.sway.rocks;
    let vx = push.x * v, vz = push.z * v; if (bell.yoke) { const [ux, uz] = bell.yoke, along = vx * ux + vz * uz; const held = nailed(bell) ? 1 : 0.7; vx -= along * ux * held; vz -= along * uz * held; }
    if (door) vx = vz = 0; else if (rocks) { const ux = bell.yoke![1], uz = -bell.yoke![0], to = Math.sign(push.x * ux + push.z * uz + ((at.x - x) * ux + (at.z - z) * uz) * hard) || 1; vx = to * hard * v * ux; vz = to * hard * v * uz; }
    s.vx += vx; s.vz += vz; if (!nailed(bell) && !rocks) s.vturn += (((at.z - z) * push.x - (at.x - x) * push.z) / R / bell.weight) * w * (bell.yoke && !door ? 0.25 : 1);
    const twist = "sway" in bell ? bell.sway.twist : 1; if (twist > 1) s.vturn += Math.sign(s.vturn || 1) * (twist - 1) * 0.5 * hard * w; s.soft = 0; this.settle(bell, s); const most = door ? bell.most * 1.3 * w : 0.7 * w * twist; s.vturn = THREE.MathUtils.clamp(s.vturn, -most, most); s.struck = 0; this.wake(s); if (slungOf(bell) && hard >= Math.hypot(s.jx, s.jz) * Math.exp(-s.jolted / WHIP)) { s.jx = push.x; s.jz = push.z; s.jolted = 0; }
    const train = "sway" in bell && bell.sway.train; this.wind(i); if (train) this.list.forEach((o, j) => { if (j === i || !("sway" in o) || o.sway.train !== train) return; this.wind(j); this.nudge(j, push); });
  }
  /** What `i` swings with: itself, or the load it's a piece of. */
  leads(i: number) { const load = slungOf(this.list[i]!); return load ? this.first + load.on : i; }
  /** Shoves a wheel round. A hit on one side of it counts by how far out it is, and one from in front pushes the slanted sails the way the wind does. */
  private shove(bell: Bell | Hung, s: State, at: THREE.Vector3, push: THREE.Vector3) {
    const axis = S.set(...wheelOf(bell)!.axis), R = Math.max(...bell.outline.flat()) / 2, arm = at.clone().sub(new THREE.Vector3(...bell.pivot)), out = THREE.MathUtils.clamp(arm.length() / R, 0.3, 1);
    s.vturn = THREE.MathUtils.clamp(s.vturn + (arm.clone().cross(push).dot(axis) / R + push.dot(axis) * SLANT * out) * SHOVE / bell.weight, -WHIRL, WHIRL); s.struck = 0; this.wake(s);
  }
  /** One step of a wheel. It slows as each heavy sail comes up and hurries as it goes over, until one of them won't, and then it rocks to a stop. */
  private roll({ pivot }: Bell | Hung, { alike, creaks }: Wheel, s: State) {
    const was = s.vturn, over = Math.round((s.turn * alike) / TAU); s.vturn = (was - UNEVEN * Math.sin(s.turn * alike) * STEP) * Math.exp(-(RUBS + STICKS / (1 + (was / 0.5) ** 2)) * STEP); s.turn += s.vturn * STEP; s.struck += STEP;
    const now = Math.round((s.turn * alike) / TAU), off = Math.abs(s.turn - (now * TAU) / alike), back = was * s.vturn < 0 && off > 0.06;
    if ((now !== over || back) && s.struck > CREAK) { s.struck = 0; this.noise([creaks[0], creaks[1] * (back ? 0.4 : Math.min(1, 0.35 + Math.abs(s.vturn) / 2)), creaks[2]], new THREE.Vector3(...pivot)); }
    if (off < STILL && Math.abs(s.vturn) < STILL * 2) { const { loud, rung } = s; Object.assign(s, still(), { loud, rung }); this.live--; }
  }
  /** Keeps a swing within bounds. */
  private settle(bell: Bell | Hung, s: State) {
    const w = beat(bell); // it takes more and more to get it the last of the way
    const lean = Math.hypot(s.x, s.z, s.vx / w, s.vz / w), knee = bell.most * 0.7, room = bell.most - knee; if (lean > knee) { const k = (knee + room * Math.tanh((lean - knee) / room)) / lean; s.vx *= k; s.vz *= k; s.x *= k; s.z *= k; }
  }

  // ---- wires ---------------------------------------------------------------
  /** Throws a flag up on the side a knock went, however little of it was across the rope. */
  private stream(b: Hung, s: State, x: number, z: number, hard: number) { const [ux, uz] = b.yoke!, v = ((x * uz - z * ux < 0 ? -1 : 1) * hard * beat(b)) / b.weight; s.vx += uz * v; s.vz -= ux * v; }
  /** A round or a blast meets a wire, or something on it. A tight one quivers across itself, sings, and sends some of it on along the one it's tied to. Says whether this is a new one. */
  private pluck(i: number, { wire }: Strung, at: THREE.Vector3, push: THREE.Vector3, hard: number): boolean {
    const { taut } = wire, hit = this.jolt(i, at, push, hard, taut?.far ?? wire.far ?? FAR); if (!hit) return false; if (!taut) return hit.fresh; const { j } = hit, { on } = taut;
    if (on?.wire.taut) this.send({ ...j, wire: on.wire, at: on.from, hard: hard * TIED, x: j.x * TIED, y: j.y * TIED, z: j.z * TIED, far: on.wire.taut.far, age: (j.at - wire.holds.at(-1)!) / taut.fast }); this.sing(j, taut); return hit.fresh;
  }
  /** What's heard of a knock: it starts where that was, runs to the nearer end, and comes back past it. From a wire that's tied to another it goes on along that one. */
  private sing({ wire, at, hard }: Jolt, taut: Taut) {
    if (!taut.cry) return; const { on } = taut, main = this.wires.indexOf(on?.wire ?? wire), last = this.sang[main]!, loud = loudness(hard), up = on ? (wire.holds.at(-1)! - at) / taut.fast : Infinity; if (this.now - last.at < 0.07 && loud <= last.loud * 1.15) return; Object.assign(last, { at: this.now, loud });
    const legs = Array.from({ length: Math.round(SINGS / LEG) + 1 }, (_, n): Leg => { const t = n * LEG, p = t <= up || !on?.wire.taut ? this.spot(wire, on ? Math.min(wire.holds.at(-1)!, at + t * taut.fast) : bounce(wire, at, t * taut.fast)) : this.spot(on.wire, bounce(on.wire, on.from, (t - up) * on.wire.taut.fast)); return [t, p.x, p.y, p.z]; });
    this.noise([taut.cry[0], taut.cry[1] * loud, taut.cry[2]], this.spot(wire, at), { legs, over: `wire${main}` });
  }
  /** The place `far` metres along a wire that hangs still. */
  private spot(wire: Wire, far: number) { const line = this.lines[this.wires.indexOf(wire)]!, n = THREE.MathUtils.clamp(line.findIndex((c) => c.far >= far), 1, line.length - 1), a = line[n - 1]!, b = line[n]!; return a.p.clone().lerp(b.p, THREE.MathUtils.clamp((far - a.far) / (b.far - a.far), 0, 1)); }
  /** Sets a knock going along the wire that `i` is on. What lands at the same spot in the same moment is one knock, the hardest of them. */
  private jolt(i: number, at: THREE.Vector3, push: THREE.Vector3, hard: number, far: number): { j: Jolt; /** nothing else had just landed there */ fresh: boolean } | null {
    const { strung, pivot } = this.list[i] as Hung, { wire, from, to, way } = strung!, L = to - from, on = from + (L ? THREE.MathUtils.clamp(((at.x - pivot[0]) * way[0] + (at.y - pivot[1]) * way[1] + (at.z - pivot[2]) * way[2]) / L, 0, L) : 0), all = this.jolts.filter((j) => j.wire === wire), same = all.find((j) => j.age < 0.05 && Math.abs(j.at - on) < 8);
    if (same) { if (same.hard >= hard) return null; this.jolts.splice(this.jolts.indexOf(same), 1); } const j: Jolt = { wire, at: on, who: i, hard, x: push.x, y: push.y, z: push.z, far, age: 0 };
    if (wire.taut) { S.set(...way); if (S.lengthSq() < 1e-9) S.copy(this.spot(wire, on + 0.5)).sub(this.spot(wire, on - 0.5)); S.normalize(); const along = push.dot(S), across = push.clone().addScaledVector(S, -along); if (across.length() < 0.2 * hard) across.set(0, 1, 0); across.setLength(hard);
      // nobody hits it dead centre, so it goes off to that side too, which is what whoever shot it gets to see
      const off = at.clone().sub(this.spot(wire, on)), side = S.cross(across); Object.assign(j, across.addScaledVector(side, off.dot(side) < 0 ? -ASIDE : ASIDE).setLength(hard)); } this.send(j); return { j, fresh: !same };
  }
  /** Puts a knock on its wire. When that has too many the oldest goes. */
  private send(j: Jolt) { const all = this.jolts.filter((o) => o.wire === j.wire); if (all.length >= KNOCKS) this.jolts.splice(this.jolts.indexOf(all[0]!), 1); this.jolts.push(j); }
  /** How far a wire is from where it hangs still at each spot in `at`, in metres along it, and whether any of it is away from there at all. */
  give(wire: Wire, at: readonly number[], out: readonly THREE.Vector3[]): boolean {
    const { taut } = wire, all = this.jolts; if (!all.length) return false; if (!taut) { let any = false; for (let i = 0; i < at.length; i++) { const y = this.heave(wire, at[i]!); out[i]!.set(0, y, 0); any ||= !!y; } return any; }
    const { on } = taut, tip = !!on && this.give(on.wire, (FROM[0] = on.from, FROM), TIP), long = wire.holds.at(-1)!; let any = tip; for (let i = 0; i < at.length; i++) out[i]!.set(0, 0, 0);
    for (const j of all) { if (j.wire !== wire || j.age <= 0) continue; any = true; for (let i = 0; i < at.length; i++) { const y = quiver(wire, taut, j, at[i]!) / (j.hard || 1), o = out[i]!; o.x += j.x * y; o.y += j.y * y; o.z += j.z * y; } }
    if (any) for (let i = 0; i < at.length; i++) { const o = out[i]!.clampLength(0, taut.most); if (tip) o.addScaledVector(TIP[0]!, at[i]! / long); } return any;
  }
  /** The same for a slack one, which only goes up and down. */
  heave(wire: Wire, at: number) {
    const { dip = DIP, gives = GIVES } = wire; let y = 0; for (const j of this.jolts) { if (j.wire !== wire) continue; const d = Math.abs(at - j.at), t = j.age - d / pace(wire); if (t > 0) y -= dip * Math.tanh(j.hard / 0.2) * Math.exp(-d / j.far - t / RINGS) * Math.sin(BOUNCE * t); } if (!y) return 0;
    let near = Infinity; for (const h of wire.holds) near = Math.min(near, Math.abs(at - h)); const give = Math.min(1, near / gives); return THREE.MathUtils.clamp(y, -dip, dip) * give * (2 - give);
  }
  /** One step of every knock. Whatever it gets to in that time swings, away from where it came from. */
  private carry() {
    const more: Jolt[] = [];
    for (const j of this.jolts) {
      const fast = pace(j.wire), was = j.age * fast; j.age += STEP; const now = j.age * fast;
      const w = this.wires.indexOf(j.wire), taut = j.wire.taut; if (taut) { const on = this.list[j.who] as Hung; for (const { wire, from } of this.tied[w]!) { const d = Math.abs(from - j.at), a = (j.age - STEP) * taut.fast, hard = j.hard * TIED * Math.exp(-d / j.far); if (d < a || d >= j.age * taut.fast || hard < 0.01 || wire === on.strung!.wire) continue; const L = Math.hypot(j.x, j.z) || 1; more.push({ ...j, wire, at: wire.holds.at(-1)! * 0.7, hard, x: (j.x * hard) / L, y: 0, z: (j.z * hard) / L, far: wire.taut!.far, age: 0 }); } continue; }
      for (const i of this.hangers[w]!) {
        if (i === j.who) continue; const b = this.list[i] as Hung, off = b.strung!.from - j.at, d = Math.abs(off); if (d < was || d >= now) continue; const hard = j.hard * PASSES * Math.exp(-d / j.far); if (hard < 0.004) continue;
        const s = this.state[i]!; if (flag(b)) { this.stream(b, s, j.x, j.z, hard); this.settle(b, s); s.soft = 0; this.wake(s); if (b.cry && this.flaps.has(i)) this.noise([b.cry[0], b.cry[1] * loudness(hard), b.cry[2]], new THREE.Vector3(...b.pivot)); continue; }
        const from = (this.list[j.who] as Hung).pivot, x = b.pivot[0] - from[0], z = b.pivot[2] - from[2], L = Math.hypot(x, z) || 1, ux = x / L, uz = z / L, /* the push goes on the way the knock does, so it's as strong both ways along the wire */ back = 2 * Math.min(0, j.x * ux + j.z * uz), w = beat(b), v = (hard * w) / b.weight, h = j.hard || 1; s.vx += (ux * 0.8 + ((j.x - back * ux) / h) * 0.6) * v; s.vz += (uz * 0.8 + ((j.z - back * uz) / h) * 0.6) * v; if (j.far > FEET) s.soft = 0; else if (!s.moving) s.soft = 1;
        this.settle(b, s); if (j.far > FEET) this.ring(i, loudness(hard) * 0.5); this.wake(s);
      }
    }
    for (const j of more) this.send(j); this.jolts = this.jolts.filter((j) => j.age < (j.wire.taut ? (j.far * 3.5) / j.wire.taut.fast + j.wire.taut.rings * 4 : (Math.min(j.far * 3.5, j.wire.holds.at(-1)!) / pace(j.wire)) + RINGS * 5));
  }
  // ---- water ---------------------------------------------------------------
  /** Rings set out over the water from bell `i`. A knock while the last ones are still setting out only makes those stronger, since two sets on top of each other would cancel out. When there are too many, the ones that have got furthest go: hardly anything is left of them. */
  private spread(i: number, loud: number) { const last = this.ripples.findLast((r) => r.who === i); if (last && last.age * RIPPLE.fast < TAIL) { last.loud = Math.max(last.loud, loud); return; } if (this.ripples.length >= RIPPLE.most) this.ripples.splice(this.ripples.reduce((a, r, j, all) => (r.age > all[a]!.age ? j : a), 0), 1); this.ripples.push({ who: i, loud, age: 0 }); }
  /** One step of every set of rings. A boat rolls away from the first one to reach it. */
  private wash() {
    for (const r of this.ripples) {
      const { at: [x, , z], ripples: far } = this.list[r.who] as Bell, was = r.age * RIPPLE.fast; r.age += STEP; const now = r.age * RIPPLE.fast;
      for (const i of this.boats) { const b = this.list[i]!, dx = b.at[0] - x, dz = b.at[2] - z, d = Math.hypot(dx, dz); if (d < was || d >= now || d > far!) continue; const s = this.state[i]!, [ux, uz] = b.yoke!, w = beat(b), push = (dx * uz - dz * ux < 0 ? -1 : 1) * RIPPLE.roll * r.loud * w; s.vx += uz * push; s.vz -= ux * push; s.soft = 0; this.settle(b, s); if (!s.moving) { s.moving = true; this.live++; } }
    }
    this.ripples = this.ripples.filter((r) => r.age * RIPPLE.fast < (this.list[r.who] as Bell).ripples! + TAIL);
  }
  /** Each set of rings there is now: where it started, how far out its first ring has got, and how strong it is, from 0 to 1. */
  rings() { return this.ripples.map(({ who, loud, age }) => { const { at, ripples: far } = this.list[who] as Bell, out = age * RIPPLE.fast; return { x: at[0], z: at[2], out, strong: loud * Math.min(1, (far! + TAIL - out) / (far! * 0.4)) }; }); }

  /** Sees who stands on what, once a frame. Whatever somebody lands on or jumps off gives a little and is soon still, and only the ones either side of it notice. `me` is whoever is listening: nobody else hears it. */
  tread(me: Goer, others: readonly Goer[]) {
    if (!this.seats.size) return; const { under } = this; under.clear(); this.sit(me, true); for (const o of others) this.sit(o, false);
    for (const i of this.ridden) if (!under.has(i)) this.board(i, this.gone(i, me, others), false);
  }
  private sit({ alive, pos, vel }: Goer, mine: boolean) {
    if (!alive) return; const near = this.seats.get(cell(pos.x, pos.z)); if (near) for (const i of near) {
      const { at: [x, y, z], half: [w, d] } = (this.list[i] as Hung).seat!; if (Math.abs(pos.y - y) > 0.12 || Math.abs(pos.x - x) > w + EDGE || Math.abs(pos.z - z) > d + EDGE) continue;
      this.under.add(i); if (this.state[i]!.rider) return; const fast = Math.hypot(vel.x, vel.z); this.board(i, fast < RUN ? new THREE.Vector3() : new THREE.Vector3(vel.x, 0, vel.z).multiplyScalar(STEP_ON / Math.max(8, fast)), true); if (mine && fast >= RUN) this.ring(i, 0.4); return;
    }
  }
  /** The kick whoever has just left `i` gave it: the other way from the one they went. */
  private gone(i: number, me: Goer, others: readonly Goer[]) {
    const { at: [x, y, z], half: [w, d] } = (this.list[i] as Hung).seat!, by = (g: Goer) => g.alive && Math.abs(g.pos.x - x) < w + 1 && Math.abs(g.pos.z - z) < d + 1 && Math.abs(g.pos.y - y) < 1.5 && Math.hypot(g.vel.x, g.vel.z) >= RUN, g = by(me) ? me : others.find(by); if (!g) return new THREE.Vector3();
    return new THREE.Vector3(-g.vel.x, 0, -g.vel.z).multiplyScalar(STEP_OFF / Math.max(8, Math.hypot(g.vel.x, g.vel.z)));
  }
  /** Somebody gets on `i` or off it. `push` is which way that shoves it, as long as it'll lean. */
  board(i: number, push: THREE.Vector3, on: boolean) {
    const b = this.list[i], s = this.state[i]; if (!b || !s || !("sway" in b)) return; s.rider = +on; if (on) this.ridden.add(i); else this.ridden.delete(i); const w = beat(b), hard = push.length(); const boat = floats(b); if (!s.moving) { this.wake(s); s.soft = boat ? 0.3 : 1; }
    if (hard) { const k = boat ? HEAVE * w : w; s.vx += push.x * k; s.vz += push.z * k; this.settle(b, s); if (b.strung) this.jolt(i, new THREE.Vector3(...b.pivot), push, hard, FEET); }
  }
  private wake(s: State) { if (!s.moving) { s.moving = true; this.live++; } }
  /** Turns the spring of one that runs by clockwork. One that's still running gets a turn more. */
  private wind(i: number) { const b = this.list[i]!, s = this.state[i]!, spins = "sway" in b ? b.sway.spins ?? 0 : 0; if (!spins) return; const way = Math.sign(spins), left = (-s.turn * way) / TAU; s.turn -= way * TAU * (left < 0.5 ? Math.abs(spins) : left < Math.abs(spins) + 1 ? 1 : 0); s.soft = 0; this.wake(s); }
  /** The rest of a train feels a little of what hit one of them. */
  private nudge(i: number, push: THREE.Vector3) { const b = this.list[i]!, s = this.state[i]!, w = beat(b), v = Math.min(0.2, b.most * 0.5) * w; if (!b.most) return; const k = v / Math.max(0.3, push.length()); s.vx += push.x * k; s.vz += push.z * k; this.wake(s); }
  /** Where on something light somebody passes closest, and which way that pushes it. What rocks on a long foot, like a painted flat, is as long as it's wide, and leans away from them, twice as far. A door gives the way they go. Everything else is as good as a point, goes along with them, and has to be well off the floor. */
  private pass(i: number, { pos, vel }: Goer) {
    const b = this.list[i]!, { at: [x, y, z], pivot, yoke } = b, chest = pos.clone().setY(pos.y + 1.2), along = new THREE.Vector3(vel.x, 0, vel.z).normalize();
    if (hinged(b)) { const [mx, , mz] = this.leaf(b); return { chest, near: this.face(i, chest), far: chest.distanceTo(S.set(mx, THREE.MathUtils.clamp(chest.y, y, y + b.outline.at(-1)![1]), mz)), along: along.multiplyScalar(AJAR) }; }
    if (!yoke || pivot[1] > y) return y < pos.y + 0.3 ? null : { chest, near: this.face(i, chest), far: chest.distanceTo(S.set(x, y, z)), along };
    const [ux, uz] = yoke, dx = pos.x - x, dz = pos.z - z, wide = this.wide[i]!, d = THREE.MathUtils.clamp(dx * ux + dz * uz, -wide, wide), side = Math.sign(dz * ux - dx * uz) || 1, tall = this.list[i]!.outline.at(-1)![1], near = new THREE.Vector3(x + ux * d - uz * side * 0.15, y + Math.min(tall * 0.8, 1.2), z + uz * d + ux * side * 0.15);
    return { chest, near, far: near.distanceTo(chest), along: along.set(uz * side, 0, -ux * side).multiplyScalar(2) };
  }
  /** The puck of a strongman's tower comes up under bell `i`. */
  dong(i: number, hard: number) { const b = this.list[i]; if (b) this.strike(i, new THREE.Vector3(b.at[0], b.at[1], b.at[2] + 0.05), new THREE.Vector3(0.6, 0.8, 0).multiplyScalar(hard)); }
  /** Somebody goes by. What's light stirs a little when they run under it or come down beside it, without a sound, and is still again a second later. `sees` says whether there's nothing between two points, and `own` that it's whoever is listening, who hears a door creak: nobody else does. */
  stir(who: Goer, sees: (a: THREE.Vector3, b: THREE.Vector3) => boolean, own = false) {
    const { alive, pos, vel } = who, fast = vel.lengthSq(); if (!alive || fast < RUN * RUN) return; const by = this.paths.get(cell(pos.x, pos.z)); if (!by) return;
    for (const i of by) { if (this.state[i]!.moving || this.stowed(i)) continue; const met = this.pass(i, who); if (!met || met.far > REACH || !sees(met.chest, met.near)) continue; const creak = own && hinged(this.list[i]!); if (creak) this.noise(creak, met.near); this.brush(i, met.along.multiplyScalar(STIR * Math.min(1, Math.sqrt(fast) / 8))); }
  }
  /** The air of somebody going by moves one that hung still. `push` is which way, as long as it'll lean. */
  brush(i: number, push: THREE.Vector3) { const b = this.list[i], s = this.state[i]; if (!b || !s || s.moving || !(b.most || wheels(b))) return; const w = beat(b); if (wheels(b)) s.vturn = Math.sign((b as Hung).sway.spins!) * push.length() * NUDGE; else if (hinged(b)) s.vturn = (b.yoke![1] * push.x - b.yoke![0] * push.z) * w * 1.3; else { s.vx = push.x * w; s.vz = push.z * w; } s.soft = 1; s.moving = true; this.live++; }
  /** Somebody lands hard. What hangs right under that floor feels it. */
  thud(at: THREE.Vector3) {
    this.list.forEach((b, i) => { if (!("sway" in b) || b.strung?.wire.taut || b.slung || this.stowed(i) || (b.strung && !b.seat)) return; const [x, y, z] = b.at, down = at.y - y - b.outline.at(-1)![1], off = new THREE.Vector3(at.x - x, 0, at.z - z), far = off.length(); if (down < 0 || down > FLOOR || far > this.wide[i]!) return; if (far < 0.01) off.x = 1; this.strike(i, new THREE.Vector3(at.x, y, at.z), off.setLength(THUD)); });
  }
  /** A grenade goes off. `reaches` says whether anything stands between it and a point. */
  blast(at: THREE.Vector3, hard: number, radius: number, reaches: (p: THREE.Vector3) => boolean) {
    if (!hard) return; this.list.forEach((b, i) => { if (this.leads(i) !== i) return; const [x, , z] = hinged(b) ? this.leaf(b) : b.at, mid = new THREE.Vector3(x, b.at[1] + b.outline.at(-1)![1] * 0.4, z), d = mid.clone().sub(at), far = d.length() - b.outline[0]![0]; if (far >= radius) return; d.normalize(); const near = this.face(i, at); if (reaches(near)) this.strike(i, mid, d.multiplyScalar(hard * (1 - Math.max(0, far) / radius))); });
  }
  /** The side of a bell that faces a point, just clear of the metal. */
  face(i: number, from: THREE.Vector3) { const b = this.list[i]!, { outline } = b, [x, y, z] = hinged(b) ? this.leaf(b) : b.at, h = outline.at(-1)![1] * 0.4, out = new THREE.Vector3(from.x - x, 0, from.z - z), R = hinged(b) ? 0.12 : this.wide[i]! + 0.1; if (hinged(b)) { const [ux, uz] = b.yoke!, along = out.x * ux + out.z * uz; out.x -= along * ux; out.z -= along * uz; } if (out.lengthSq() < 1e-6) out.x = 1; return out.normalize().multiplyScalar(R).add(new THREE.Vector3(x, y + h, z)); }
  /** The middle of a door, at its foot. */
  private leaf({ at: [x, y, z], outline, yoke }: Bell | Hung): readonly [number, number, number] { const far = outline[0]![0] / 2; return [x + yoke![0] * far, y, z + yoke![1] * far]; }

  /** One sound at a time from each bell. A knock lost under the ring of the last isn't worth another, and one that isn't takes over from it, no quieter than it was. */
  private ring(i: number, loud: number) {
    const s = this.state[i]!, b = this.list[i]!; if (!rings(b)) return; const since = this.now - s.rung, left = s.loud * Math.exp(-since / FADES[b.toll]); if (loud < left * 0.35 || (since < 0.07 && loud <= s.loud * 1.15)) return;
    s.loud = Math.min(1, Math.hypot(loud, left * 0.7)); s.rung = this.now; this.toll(b, i, s.loud); if (b.ripples) this.spread(i, s.loud);
  }

  update(dt: number) {
    this.now += dt; if (!this.moving) { this.left = 0; return; }
    for (this.left += dt; this.left >= STEP; this.left -= STEP) { if (this.jolts.length) this.carry(); if (this.ripples.length) this.wash(); this.state.forEach((s, i) => { if (s.moving) this.step(this.list[i]!, s, i); }); }
  }
  private step(b: Bell | Hung, s: State, i: number) {
    /* a boat rolls so little that it can go on with somebody on it */ const wheel = wheelOf(b); if (wheel) return this.roll(b, wheel, s);
    const rider = floats(b) ? 0 : s.rider, w = beat(b), sway = "sway" in b ? b.sway : BELL, lean = Math.hypot(s.x, s.z), pull = lean > 1e-6 ? (-w * w * Math.sin(lean)) / lean : -w * w, drag = Math.exp(-(sway.dies * w + s.soft * 2.8) * STEP), rub = 0.007 * w * w * STEP * Math.min(1, Math.hypot(lean, s.vx / w, s.vz / w) / 0.03);
    const out = s.x * s.vx + s.z * s.vz; let ax = s.x * pull, az = s.z * pull; if (b.yoke) { const [ux, uz] = b.yoke, stiff = (s.x * ux + s.z * uz) * -3 * w * w; ax += ux * stiff; az += uz * stiff; }
    s.vx = (s.vx + ax * STEP) * drag; s.vz = (s.vz + az * STEP) * drag; const v = Math.hypot(s.vx, s.vz), k = v > rub ? 1 - rub / v : 0; s.vx *= k; s.vz *= k; s.x += s.vx * STEP; s.z += s.vz * STEP;
    const load = slungOf(b); if (load) { s.jolted += STEP; if (out > 0 && s.x * s.vx + s.z * s.vz <= 0 && lean > b.most * 0.12 && this.now - s.rung > GROANS) { s.rung = this.now; this.noise([load.groans[0], load.groans[1] * Math.min(1, 0.3 + lean / b.most), load.groans[2]], new THREE.Vector3(...b.at)); } }
    const wound = "spins" in sway && !!sway.spins, runs = RUNS * (1 + 3 * s.soft), tw = wound ? runs : (w * 1.3) / sway.twist; s.vturn = (s.vturn - tw * tw * s.turn * STEP) * Math.exp(wound ? -2 * runs * STEP : ((hinged(b) ? -1.1 : -0.5) * w * STEP) / sway.twist); s.turn += s.vturn * STEP; s.struck += STEP; if (s.grip !== rider) { s.grip += (rider - s.grip) * (1 - Math.exp(-STEP / 0.08)); if (Math.abs(s.grip - rider) < 0.002) s.grip = rider; }
    if (b.clapper) {
      // it hangs from inside the crown, which is itself on the move
      const wc = Math.sqrt(G / b.clapper.long), hung = Math.max(0, b.pivot[1] - b.clapper.pivot[1]) / b.clapper.long, slow = Math.exp(-0.25 * wc * STEP); s.vcx = (s.vcx - (wc * wc * Math.sin(s.cx) + hung * ax) * STEP) * slow; s.vcz = (s.vcz - (wc * wc * Math.sin(s.cz) + hung * az) * STEP) * slow; s.cx += s.vcx * STEP; s.cz += s.vcz * STEP;
      const rx = s.cx - s.x, rz = s.cz - s.z, off = Math.hypot(rx, rz); if (off > GAP) {
        const nx = rx / off, nz = rz / off, into = (s.vcx - s.vx) * nx + (s.vcz - s.vz) * nz; s.cx = s.x + nx * GAP; s.cz = s.z + nz * GAP;
        if (into > 0) { s.vcx -= nx * into * 1.35; s.vcz -= nz * into * 1.35; s.vx += nx * into * 0.03; s.vz += nz * into * 0.03; const loud = Math.min(0.85, into / w / 0.32); if (loud > 0.1 && s.struck > 0.3) { s.struck = 0; this.ring(i, loud); } }
      }
    }
    if (Math.hypot(s.x, s.z, s.vx / w, s.vz / w) < STILL && Math.hypot(s.turn, s.vturn / tw) < STILL * 2 && Math.hypot(s.cx, s.cz, s.vcx / w, s.vcz / w) < STILL * 4 && s.grip === rider) { const { loud, rung } = s; Object.assign(s, still(), { loud, rung, rider: s.rider, grip: rider }); this.live--; }
  }

  /** The bells that are moving or have somebody on them, as rows of numbers, for a clip that starts while one is. The knocks on their way along a wire come after, counted down from -1, and the rings on the water after those. */
  save(): number[][] { const rows = this.live || this.seats.size ? this.state.flatMap((s, i) => (s.moving || s.rider ? [[i, ...FIELDS.map((f) => s[f])]] : [])) : []; for (const j of this.jolts) rows.push([-1 - this.wires.indexOf(j.wire), j.at, j.who, j.hard, j.x, j.z, j.far, j.age, j.y]); for (const r of this.ripples) rows.push([-1 - this.wires.length, r.who, r.loud, r.age]); return rows; }
  load(rows: readonly number[][]) { this.clear(); for (const [i, ...row] of rows) { if (i === -1 - this.wires.length) { const [who, loud, age] = row as [number, number, number]; if (this.list[who]?.ripples) this.ripples.push({ who, loud, age }); continue; } if (i! < 0) { const wire = this.wires[-1 - i!], [at, who, hard, x, z, far, age, y] = row as [number, number, number, number, number, number, number, number]; if (wire) this.jolts.push({ wire, at, who, hard, x, y, z, far, age }); continue; } const s = this.state[i!]; if (!s) continue; FIELDS.forEach((f, k) => (s[f] = row[k] ?? 0)); s.moving = true; this.live++; if (s.rider) this.ridden.add(i!); } }
}
const TIP = [new THREE.Vector3()], FROM = [0], /** once a spot has quivered this many times as long as it takes to die down to a third, nobody can see it */ SPENT = 5;
/** The stretch between two of a wire's holds that `at` is on. */
const between = ({ holds }: Wire, at: number): [number, number] => { let a = holds[0]!, b = holds.at(-1)!; for (const h of holds) { if (h <= at) a = Math.max(a, h); if (h > at) { b = h; break; } } return a < b ? [a, b] : [holds.at(-2)!, b]; };
/** Where something that starts at `at` and runs `far` metres is, when it sets out for the nearer end and turns back at both. */
function bounce(wire: Wire, at: number, far: number) { const [a, b] = between(wire, at), L = b - a, s = at - a < L / 2 ? 2 * L - (at - a) : at - a, u = (s + far) % (2 * L); return a + (u > L ? 2 * L - u : u); }
/** How far a knock has pushed a tight wire, `at` metres along it. It goes both ways and comes back upside down from where it's held, as if others like it set out from beyond there. */
function quiver(wire: Wire, { fast, most, beat, rings }: Taut, j: Jolt, at: number) {
  const [a, b] = between(wire, j.at); if (at < a || at > b) return 0; const L = b - a, reach = j.age * fast, n = Math.ceil(reach / (2 * L)); let y = 0;
  for (let i = -n; i <= n; i++) for (const e of [1, -1]) { const d = Math.abs(at - (e > 0 ? j.at : 2 * a - j.at) - 2 * i * L), t = j.age - d / fast; if (t > 0 && t < rings * SPENT) y += e * Math.exp(-d / j.far - t / rings) * Math.sin(beat * t); }
  return y * most * 1.4 * Math.tanh(j.hard / 0.2);
}
const slungOf = (b: Bell | Hung) => ("sway" in b ? b.slung : undefined);
/** How a load swings just now. */
export type Lean = Pick<State, "x" | "z" | "turn" | "jx" | "jz" | "jolted">;
/** How far the beam over a load rolls about its length, in radians: the side it swings to comes up, or its slings would have to stretch. */
export const rolls = ({ yoke }: Pick<Hung, "yoke">, s: Lean) => ROLLS * (s.x * yoke![1] - s.z * yoke![0]);
/** How far a place that holds a piece of a load is from where it was built, in metres. */
export function borne(b: Pick<Hung, "pivot" | "yoke">, [[x, y, z], share]: Slung["held"][0], deep: number, s: Lean, to: THREE.Vector3) {
  const [px, py, pz] = b.pivot, c = Math.cos(s.turn * share) - 1, q = Math.sin(s.turn * share), ox = x - px, oz = z - pz; to.set(s.x * deep * share + c * ox + q * oz, -HOP * share * Math.tanh(Math.hypot(s.jx, s.jz) / 0.25) * Math.exp(-s.jolted / WHIP) * Math.sin(s.jolted * 11), s.z * deep * share + c * oz - q * ox); if (share < 1) return to;
  const [ux, uz] = b.yoke!, a = rolls(b, s), wide = ox * uz - oz * ux, high = y - py + deep, out = wide * (Math.cos(a) - 1) - high * Math.sin(a); to.x += out * uz; to.z -= out * ux; to.y += wide * Math.sin(a) + high * (Math.cos(a) - 1); return to;
}
/** How far a rope is from where it was built, `t` of the way along it, on top of how its ends move: it sings at first, and then bows with the swing. */
export function whipped({ deep, part }: Slung, t: number, s: Lean, to: THREE.Vector3) { const hard = Math.hypot(s.jx, s.jz), far = part![2] * Math.sin(Math.PI * t), sings = hard ? (Math.tanh(hard / 0.25) / hard) * Math.exp(-s.jolted / WHIP) * Math.sin(Math.min(SHARPEST, TWANG / deep) * TAU * s.jolted) : 0; return to.set(far * (s.jx * sings + s.x * 5), 0, far * (s.jz * sings + s.z * 5)); }
/** How fast clockwork runs down, in 1/s: it's quickest a second or so after it's wound, and creeps for the last few. */
const RUNS = 0.85, TAU = Math.PI * 2;
const flag = (b: Bell | Hung) => "sway" in b && !!b.sway.cloth;
/** It goes round on an axle and does nothing else, like a prayer wheel. */
const wheels = (b: Bell | Hung) => "sway" in b && !!b.sway.spins && !b.most;
const BELL = { dies: 0.32, twist: 1 };
const floats = (b: Bell | Hung) => "sway" in b && !!b.sway.afloat;
const wheelOf = (b: Bell | Hung) => ("sway" in b ? b.wheel : undefined);
const pace = (w: Wire) => w.fast ?? FAST;
const nailed = (b: Bell | Hung) => "sway" in b && b.sway.nailed;
/** How much of its swing is seen: with somebody on it hardly any, since what they stand on stays put. */
export const loosely = (s: Pick<Swing, "grip">) => 1 - (1 - HELD) * s.grip;
const hinged = (b: Bell | Hung) => ("sway" in b ? b.sway.hinge : undefined);
const rings = (b: Bell | Hung): b is Bell => !!b.toll;
/** How much a rubber one is squashed just now, from below 0 as it springs up to above 0 as it's pressed down: it goes with the rocking, twice for each time over and back, and dies down with it. */
export function squashed(b: Bell | Hung, s: { x: number; z: number; vx: number; vz: number }) { if (!b.squash) return 0; const w = beat(b), lean = Math.hypot(s.x, s.z), fast = Math.hypot(s.vx, s.vz) / w, all = Math.hypot(lean, fast); return all ? (b.squash * (fast * fast - lean * lean)) / all : 0; }
/** Radians a second a bell rocks at: how long it hangs decides, unless it's on a spring. */
const beat = (b: Bell | Hung) => b.beat ?? Math.sqrt(G / Math.max(0.12, b.pivot[1] - b.at[1] - b.outline.at(-1)![1] * 0.4));
