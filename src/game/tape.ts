import * as THREE from "three";
import type { Voice } from "../engine/audio";
import type { Actor } from "./actor";
import type { Bot } from "./bots";
import { toolOf, type Fitted, type Held, type NadeId, type Rifle, type Tool } from "./config";
import type { Act } from "./manner";
import { WALL } from "./wall";
import { JOINTS, type Rig } from "./rig";

/** What one frame of you is made of, in the order it's written down: where you looked from, how you stood, what your hands were doing and what the lens showed. */
const ME = ["t", "cx", "cy", "cz", "pitch", "yaw", "roll", "fov", "x", "y", "z", "vx", "vy", "vz", "turn", "tilt", "tall", "gait", "amp", "dip", "move", "ads", "cant", "act", "at", "n", "lookX", "lookY", "flags", "done", "rod", "scope", "scopeX", "scopeY", "hurt", "heal", "flash", "blink", "speed", "dead", "clear", "gap", "cross", "hx", "hy", "hz", "sx", "sy", "sz", "sk"] as const;
/** The same for somebody else, twenty times a second. */
const BODY = ["t", "rig", "life", "state", "x", "y", "z", "vx", "vy", "vz", "yaw", "pitch", "phase", "crouch", "aim", "recoil", "air", "flinch", "act", "at", "dive", "climb", "tilt", "prone", "edgeX", "edgeY", "edgeZ", "edge"] as const;
/** And for somebody falling: every joint, then their gun. */
const FALL = 2 + JOINTS.length * 3 + 3 + 4;
export type Me = Record<(typeof ME)[number], number>;
export type Body = Record<(typeof BODY)[number], number>;
/** Ways you can be moving, as numbers. */
export const MOVES = ["ground", "air", "slide", "wall", "mantle", "hook"] as const;
export const ACTS = ["idle", "bolt", "reload", "draw", "swing", "lunge"] as const;
/** What anybody else's hands can be doing: more, since from outside they're seen to cook, throw and drink too. */
export const DOING = [...ACTS, "cook", "throw", "sip"] as const satisfies readonly Act[];
export const FLAG = { alive: 1, hidden: 2, sprint: 4, loaded: 8, lit: 16, warm: 32, red: 64, dot: 128 };

/** Everything that happens in between, and what each needs told: v a place or a direction, n a number, b yes or no, w a word, a somebody, e a puff of something. */
const FIRST = {
  "fx.emit": "e", "fx.laser": "vn", "fx.impact": "vvwn", "fx.peck": "vvw", "fx.roll": "vv", "fx.bead": "vvnn", "fx.bit": "nvvvn", "fx.headshot": "vvn", "fx.body": "vv", "fx.muzzle": "vvn", "fx.pan": "v", "fx.explode": "vn", "fx.stun": "v", "fx.puff": "vnnnn", "fx.trail": "vvnnnbn",
  "mess.splat": "vvna", "mess.mash": "vva", "mess.cough": "wvv", "mess.burst": "vvn", "mess.glitter": "ann", "powder.puff": "vv", "gadgets.cloud": "vn", "vm.kick": "nn", "vm.jolt": "n",
  "rod.at": "nvv", "rod.stick": "nvv", "fly.at": "nwnvv",
  sound: "wnnnnbwbv", dip: "nn", can: "nwvnn", hold: "w", arm: "nw", pin: "w", wear: "w", shot: "vvnnb", hit: "bb", kill: "wwbnvvn",
} as const;
/** Things added since. They go after the rest and stay out of FORMAT, so the clips people kept before there were any still play. */
const OPS = { ...FIRST, "gadgets.wall": "vnwnn", crack: "wn", suit: "nw", "bells.strike": "nvv", "punch.land": "avvwnnb", "vm.bump": "n", "panes.strike": "nvv", "panes.fell": "nvvn", "panes.clear": "", "panes.fling": "vn", ours: "w", "stirs.round": "vv", "stirs.blast": "vnn", "bells.brush": "nv", "fixtures.strike": "nvv", "fixtures.clear": "", "loose.strike": "nvv", "loose.shed": "nvvn", "loose.clear": "", "bells.board": "nvb", "cracks.strike": "vn", "cracks.clear": "", /** a sound that moves, and its way as text */ run: "wnnnnbwbvw", "fixtures.slam": "nvvn", "fx.splash": "vnn" } as const;
export type Op = keyof typeof OPS;
const NAMES = Object.keys(OPS) as Op[], CODE = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Op, number>;
const SPARK = ["life", "size", "grow", "alpha", "drag", "grav", "glow", "stretch"] as const, BLANK = [0, 0.2, 0, 1, 1, 0, 0, 0];
const LOG_WIDTH = NAMES.map((op) => [...OPS[op]].reduce((n, arg) => n + (arg === "v" ? 3 : arg === "e" ? 7 + SPARK.length : 1), 2));
/** Metres, turns and everything else, squeezed into two bytes each. */
const AT = 200, TURN = 32767 / Math.PI, ANY = 1000, SQUEEZE: Partial<Record<(typeof BODY)[number], number>> = { t: 1, rig: 1, life: 1, state: 1, act: 1, x: AT, y: AT, z: AT, yaw: TURN, edgeX: AT, edgeY: AT, edgeZ: AT };

const print = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
/** Changes by itself whenever anything above does, so a clip written the old way is never read the new way. */
export const FORMAT = print(JSON.stringify([ME, BODY, FALL, FIRST, AT, JOINTS]));
/** What's in your hands: a gun as it was built, or a knife. */
export type Grip = { gun: Rifle; paint: number; parts: Fitted } | { knife: string };
/** How things stood when a piece begins. */
/** A wall as a clip knows it: what it's called, where it went up and which way it faces, when, a bit for each part that was broken by then, and whether it was your side's. */
export interface Raised { key: string; p: THREE.Vector3; yaw: number; at: number; gone: number; /** raised by somebody on your side, so you saw through it */ ours?: boolean }
interface Start { hold: string; pin: string; /** seconds it had been in the left hand by then */ pinAge: number; wear: string; arms: [rig: number, held: string][]; clouds: [x: number, y: number, z: number, age: number, up: boolean][]; walls?: [key: string, x: number, y: number, z: number, yaw: number, age: number, gone: number, ours?: number][]; /** who isn't in a bot's plain kit */ suits?: [rig: number, kit: string][]; /** bells that were already swinging, see `Bells.save` */ bells?: number[][]; /** glass that had gone by then, and what fell out, see `Panes.save` */ panes?: number[][]; /** lights that were out and machines that ran, see `Fixtures.save` */ fixtures?: number[][]; /** what had come off by then, see `LooseThings.save` */ loose?: number[][]; /** how the ice had cracked, see `Cracks.save` */ cracks?: number[][] }
/** About a second of a match. */
export interface Piece { from: number; me: Float32Array<ArrayBuffer>; bodies: Int16Array<ArrayBuffer>; falls: Int16Array<ArrayBuffer>; log: Float32Array<ArrayBuffer>; words: string[]; start: Start }
/** A stretch of a match, whole enough to play by itself. */
export interface Roll { map: string; shape: number; format: number; who: string; from: number; to: number; pieces: Piece[] }

const PIECE = 1, /** seconds before a clip that are run through unseen, so smoke and springs are where they should be */ LEAD = 2, /** seconds between looks at you, however fast the screen is or slow the time */ GLANCE = 1 / 130, /** seconds between looks at a body, and at one that's falling */ LOOK = 1 / 20, DROP = 1 / 30;
/** Seconds that are always there to go back to. */
export const REACH = 30;
/** A list of numbers that makes its own room. */
class Rows<T extends Float32Array<ArrayBuffer> | Int16Array<ArrayBuffer>> { n = 0; constructor(private a: T, private make: (n: number) => T) {} add(v: number) { if (this.n === this.a.length) { const b = this.make(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } take() { const out = this.a.slice(0, this.n) as T; this.n = 0; return out; } }
const floats = (n: number) => new Float32Array(n), shorts = (n: number) => new Int16Array(n);

type Fn = (...a: unknown[]) => unknown;
/** What it watches. Each is only wrapped, so the match runs the same with or without it. */
export interface Watched { fx?: object; mess?: object; powder?: object; gadgets?: object; vm?: object; punch?: object; bells?: object & { save(): number[][] }; panes?: object & { save(): number[][] }; stirs?: object; fixtures?: object & { save(): number[][] }; loose?: object & { save(): number[][] }; cracks?: object & { save(): number[][] } }

/** Writes a match down as it's played: where everybody is and what happens, never the picture. The last REACH seconds are always here, and a clip is just those pieces, held on to. */
export class Tape {
  now = 0; on = false; /** nothing after this is forgotten, for as long as it's set */ hold: number | null = null; private pieces: Piece[] = []; private from = 0;
  private me = new Rows(floats(4000), floats); private bodies = new Rows(shorts(8000), shorts); private falls = new Rows(shorts(4000), shorts); private log = new Rows(floats(4000), floats); private words: string[] = []; private index = new Map<string, number>();
  private held = ""; private pinned = ""; private pinnedAt = 0; private worn = ""; private glanced = -9; private arms = new Map<number, string>(); private suits = new Map<number, string>(); private clouds: { p: THREE.Vector3; at: number; up: boolean }[] = []; private walls: Raised[] = []; private start: Start = { hold: "", pin: "", pinAge: 0, wear: "", arms: [], clouds: [] }; private seen = new Map<Rig, { at: number; life: number; alive: boolean; whole: boolean }>(); private bells: Watched["bells"]; private panes: Watched["panes"]; private fixtures: Watched["fixtures"]; private loose: Watched["loose"]; private cracks: Watched["cracks"]; private deep = 0; private ids = 0; private wrapped = new WeakSet<object>();
  /** @param rigs everybody's bodies, in a fixed order */ constructor(private rigs: () => readonly Rig[]) {}
  /** A new match, or somewhere the old one can't be followed to. */
  begin() { this.pieces = []; this.clouds = []; this.walls = []; this.seen.clear(); this.flush(); this.on = true; }
  stop() { this.on = false; }
  /** Picks up exactly where it stopped. */
  resume() { this.seal(); this.on = true; }
  /** Time goes by. Whatever happens next is stamped with the moment it's drawn at. */
  tick(dt: number) { if (!this.on) return; this.now += dt; if (this.now - this.from >= PIECE) { this.seal(); const old = Math.min(this.now - REACH, this.hold ?? Infinity) - LEAD - PIECE; while (this.pieces[0] && this.pieces[0].from < old) this.pieces.shift(); } }
  /** The earliest moment that's still here. */
  get since() { return this.pieces[0]?.from ?? this.from; }
  /** Bytes held, which is what a match costs in memory. */
  get bytes() { return this.pieces.reduce((n, p) => n + size(p), 0) + (this.me.n + this.log.n) * 4 + (this.bodies.n + this.falls.n) * 2; }

  private flush() { this.me.n = this.bodies.n = this.falls.n = this.log.n = 0; this.words = []; this.index.clear(); this.from = this.now; this.clouds = this.clouds.filter((c) => this.now - c.at < 17); this.walls = this.walls.filter((w) => this.now - w.at < WALL.life); for (const s of this.seen.values()) s.whole = false; this.start = { hold: this.held, pin: this.pinned, pinAge: this.now - this.pinnedAt, wear: this.worn, arms: [...this.arms], clouds: this.clouds.map((c) => [c.p.x, c.p.y, c.p.z, this.now - c.at, c.up]), walls: this.walls.map((w) => [w.key, w.p.x, w.p.y, w.p.z, w.yaw, this.now - w.at, w.gone, +!!w.ours]), suits: [...this.suits], ...(this.bells?.save().length ? { bells: this.bells.save() } : {}), ...((rows) => (rows?.length ? { panes: rows } : {}))(this.panes?.save()), ...((rows) => (rows?.length ? { fixtures: rows } : {}))(this.fixtures?.save()), ...((rows) => (rows?.length ? { loose: rows } : {}))(this.loose?.save()), ...((rows) => (rows?.length ? { cracks: rows } : {}))(this.cracks?.save()) }; }
  private seal() { if (this.me.n) this.pieces.push({ from: this.from, me: this.me.take(), bodies: this.bodies.take(), falls: this.falls.take(), log: this.log.take(), words: this.words, start: this.start }); this.flush(); }
  /** Everything from one moment to another, with a run-up. */
  cut(from: number, to: number): { from: number; to: number; pieces: Piece[] } | null { this.seal(); const pieces = this.pieces.filter((p) => p.from < to && p.from + PIECE * 1.2 > from - LEAD); return pieces.length ? { from: Math.max(from, pieces[0]!.from), to, pieces } : null; }

  // ---- people --------------------------------------------------------------
  /** You, once a frame. */
  frame(me: Omit<Me, "t">) { if (!this.on || (this.me.n && this.now - this.glanced < GLANCE)) return; this.glanced = this.now; this.me.add(this.now - this.from); for (let i = 1; i < ME.length; i++) this.me.add((me as Me)[ME[i]!]); }
  /** Everybody else. Most are looked at now and then, but nobody dies or comes back without it being noted that very frame. */
  others(bots: readonly Bot[]) {
    if (!this.on) return; const rigs = this.rigs(), t = Math.round((this.now - this.from) * 1000);
    for (const b of bots) {
      if (!b.rig.root.visible) continue; let s = this.seen.get(b.rig); const turned = !s || s.life !== b.life || s.alive !== b.alive; if (!s) this.seen.set(b.rig, (s = { at: 0, life: 0, alive: false, whole: false }));
      if (!turned && s.whole && this.now - s.at < (b.alive ? LOOK : DROP) - 0.004) continue; const rig = rigs.indexOf(b.rig), a = this.bodies; s.at = this.now; s.life = b.life; s.alive = b.alive;
      const row = [t, rig, b.life % 30000, +b.alive, b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z, Math.atan2(Math.sin(b.yaw), Math.cos(b.yaw)), b.pitch, b.phase, b.crouch, b.aim, b.recoil, b.air, b.flinch, DOING.indexOf(b.manner.act), b.manner.at, b.manner.dive ?? 0, b.manner.climb ?? 0, b.manner.tilt ?? 0, b.feet ? +b.feet.body.prone : b.prone ?? 0, b.manner.edge?.x ?? 0, b.manner.edge?.y ?? 0, b.manner.edge?.z ?? 0, +!!b.manner.edge]; for (let i = 0; i < row.length; i++) a.add(Math.max(-32767, Math.min(32767, Math.round(row[i]! * (SQUEEZE[BODY[i]!] ?? ANY)))));
      if (!b.alive && (turned || !s.whole || b.rig.falling)) { const f = this.falls, g = b.rig.gun, at = (p: THREE.Vector3) => { f.add(Math.round(p.x * AT)); f.add(Math.round(p.y * AT)); f.add(Math.round(p.z * AT)); }; f.add(t); f.add(rig); for (const n of JOINTS) at(b.rig.j[n]); at(g.position); for (const q of [g.quaternion.x, g.quaternion.y, g.quaternion.z, g.quaternion.w]) f.add(Math.round(q * 32767)); }
      s.whole = true;
    }
  }
  /** What somebody carries now. */
  arm(r: Rig, h: Held) { const rig = this.rigs().indexOf(r), w = JSON.stringify(h); if (this.arms.get(rig) === w) return; this.arms.set(rig, w); this.note("arm", rig, w); }
  /** Whose clothes somebody has on now: a character's, or a bot's plain kit. */
  suit(r: Rig, kit: Tool | "plain") { const rig = this.rigs().indexOf(r); if ((this.suits.get(rig) ?? "plain") === kit) return; if (kit === "plain") this.suits.delete(rig); else this.suits.set(rig, kit); this.note("suit", rig, kit); }
  /** What you carry now. */
  carry(g: Grip) { const w = JSON.stringify(g); if (w === this.held) return; this.held = w; this.note("hold", w); }
  /** Whose clothes you have on. */
  wear(t: Tool) { if (t === this.worn) return; this.worn = t; this.note("wear", t); }
  pin(k: NadeId | "drink" | null) { const w = k ?? ""; if (w === this.pinned) return; this.pinned = w; this.pinnedAt = this.now; this.note("pin", w); }

  // ---- things --------------------------------------------------------------
  private word(w: string) { let i = this.index.get(w); if (i === undefined) this.index.set(w, (i = this.words.push(w) - 1)); return i; }
  /** Notes one thing that happened. */
  note(op: Op, ...args: unknown[]) {
    if (!this.on) return; const l = this.log; l.add(CODE[op]); l.add(this.now - this.from); if (op === "crack") { const w = this.walls.find((o) => o.key === args[0]); if (w) w.gone |= 1 << (args[1] as number); }
    for (let i = 0, sig = OPS[op] as string; i < sig.length; i++) {
      const a = args[i]; switch (sig[i]) {
        case "v": { const p = a as THREE.Vector3; l.add(p.x); l.add(p.y); l.add(p.z); break; } case "n": l.add((a as number) ?? 0); break; case "b": l.add(+!!a); break; case "w": l.add(this.word(a as string)); break;
        case "a": { const who = a as Actor | null; l.add(!who ? -2 : who.human ? -1 : this.rigs().indexOf((who as Bot).rig)); break; }
        case "e": { const o = a as Record<string, number> & { pos: THREE.Vector3; vel?: THREE.Vector3 }, v = o.vel; l.add(o.pos.x); l.add(o.pos.y); l.add(o.pos.z); l.add(v?.x ?? 0); l.add(v?.y ?? 0); l.add(v?.z ?? 0); l.add(o.color!); for (let k = 0; k < SPARK.length; k++) l.add(o[SPARK[k]!] ?? BLANK[k]!); }
      }
    }
  }
  heard(v: Voice) { this.note(v.legs ? "run" : "sound", v.pick, v.gain, v.rate, v.delay, v.muffle, v.ui, v.over ?? "", !!v.at, v.at ?? O, ...(v.legs ? [JSON.stringify(v.legs.map((l) => l.map((n) => Math.round(n * 100) / 100)))] : [])); }
  /** Listens in on what draws the match. Whatever one of these does by way of another is only noted once, since playing back the first does the second too. */
  watch(all: Watched) {
    this.bells = all.bells; this.panes = all.panes; this.fixtures = all.fixtures; this.loose = all.loose; this.cracks = all.cracks;
    for (const [name, it] of Object.entries(all) as [string, Record<string, Fn>][]) {
      if (this.wrapped.has(it)) continue; this.wrapped.add(it);
      const wrap = (key: string, told: ((a: unknown[]) => void) | null, out?: (r: unknown, a: unknown[]) => unknown) => { const real = it[key]!; it[key] = (...a: unknown[]) => { if (!this.on) return real.apply(it, a); if (told && !this.deep) { told(a); if (key === "cloud") this.risen(a[0] as THREE.Vector3, (a[1] as number) ?? 0); if (key === "wall") this.walls.push({ key: a[2] as string, p: (a[0] as THREE.Vector3).clone(), yaw: a[1] as number, at: this.now - ((a[3] as number) ?? 0), gone: (a[4] as number) ?? 0 }); } this.deep++; try { const r = real.apply(it, a); return out ? out(r, a) : r; } finally { this.deep--; } }; };
      for (const op of NAMES) { const [who, key] = op.split(".") as [string, string]; if (who === name) wrap(key, (a) => this.note(op, ...a), op === "gadgets.wall" ? (r, a) => { if ((r as { team?: number } | null)?.team === 0) this.ours(a[2] as string); return r; } : undefined); }
      if (name === "fx" || name === "mess" || name === "panes" || name === "fixtures" || name === "loose") wrap("update", null);
      const quiet = (f: Fn): Fn => (...a) => { this.deep++; try { return f(...a); } finally { this.deep--; } };
      if (name === "fx") wrap("rod", null, (r) => { const id = ++this.ids, { at, stick } = r as { at: Fn; stick: Fn }, a = quiet(at), s = quiet(stick); return { at: (p: unknown, d: unknown) => { this.note("rod.at", id, p, d); a(p, d); }, stick: (p: unknown, d: unknown, on: unknown) => { this.note("rod.stick", id, p, d); s(p, d, on); } }; });
      if (name === "mess") wrap("fly", null, (r, [what, ink]) => { const id = ++this.ids, at = quiet(r as Fn); return (p: unknown, d: unknown) => { this.note("fly.at", id, what, ink, p, d); at(p, d); }; });
    }
  }
  private ours(key: string) { const w = this.walls.findLast((o) => o.key === key); if (w) w.ours = true; this.note("ours", key); }
  private risen(p: THREE.Vector3, age: number) { this.clouds.push({ p: p.clone(), at: this.now - age, up: age > 0 }); }
}
const O = new THREE.Vector3();
export const size = (p: Piece) => p.me.byteLength + p.bodies.byteLength + p.falls.byteLength + p.log.byteLength + p.words.reduce((n, w) => n + w.length * 2, 0);

// ---- reading it back --------------------------------------------------------
/** The cues used in a roll, for video credits. The actor and effect rows can stay packed. */
export function* soundNames(roll: Roll) {
  for (const { log, words } of roll.pieces) for (let i = 0; i < log.length; ) {
    const code = log[i]!, width = LOG_WIDTH[code];
    if (!width || i + width > log.length) throw new Error("Invalid event in clip");
    if (code === CODE.sound || code === CODE.run) yield words[log[i + 2]!]!;
    i += width;
  }
}

export interface Event { t: number; op: Op; args: unknown[] }
/** A roll laid out by time, on the match's own clock. */
export interface Story { roll: Roll; me: Me[]; bodies: Map<number, Body[]>; falls: Map<number, { t: number; j: THREE.Vector3[]; gun: THREE.Vector3; turn: THREE.Quaternion }[]>; events: Event[]; holds: { t: number; w: string }[]; pins: { t: number; w: string }[]; wears: { t: number; w: string }[]; arms: Map<number, { t: number; w: string }[]>; /** by body, whose clothes it had on. A body that isn't here was plain throughout */ suits: Map<number, { t: number; w: Tool | "plain" }[]>; clouds: { p: THREE.Vector3; at: number; /** it was already up, so this is its middle */ up: boolean }[]; walls: (Raised & { /** parts shot down since, and when */ cracks: { t: number; i: number }[] })[] }
export function read(roll: Roll): Story {
  const s: Story = { roll, me: [], bodies: new Map(), falls: new Map(), events: [], holds: [], pins: [], wears: [], arms: new Map(), suits: new Map(), clouds: [], walls: [] }, put = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); }, first = roll.pieces[0];
  for (const [x, y, z, age, up] of first?.start.clouds ?? []) s.clouds.push({ p: new THREE.Vector3(x, y, z), at: first!.from - age, up });
  for (const [key, x, y, z, yaw, age, gone, ours] of first?.start.walls ?? []) s.walls.push({ key, p: new THREE.Vector3(x, y, z), yaw, at: first!.from - age, gone, ours: !!ours, cracks: [] });
  // something can change while the match is paused, and then only the next piece knows
  const now = (l: { t: number; w: string }[], t: number, w: string) => { if (l.at(-1)?.w !== w) l.push({ t, w }); };
  for (const p of roll.pieces) {
    now(s.holds, p.from, p.start.hold); now(s.pins, p.from - p.start.pinAge, p.start.pin); if (p.start.wear) now(s.wears, p.from, toolOf(p.start.wear) ?? "none"); for (const [rig, w] of p.start.arms) { if (!s.arms.has(rig)) s.arms.set(rig, []); now(s.arms.get(rig)!, p.from, w); }
    for (const rig of new Set([...s.suits.keys(), ...(p.start.suits ?? []).map(([rig]) => rig)])) { if (!s.suits.has(rig)) s.suits.set(rig, [{ t: -Infinity, w: "plain" }]); now(s.suits.get(rig)!, p.from, toolOf(p.start.suits?.find(([r]) => r === rig)?.[1]) ?? "plain"); }
    for (let i = 0; i < p.me.length; i += ME.length) { const m = {} as Me; for (let k = 0; k < ME.length; k++) m[ME[k]!] = p.me[i + k]!; m.t += p.from; s.me.push(m); }
    for (let i = 0; i < p.bodies.length; i += BODY.length) { const b = {} as Body; for (let k = 0; k < BODY.length; k++) b[BODY[k]!] = p.bodies[i + k]! / (SQUEEZE[BODY[k]!] ?? ANY); b.t = p.from + b.t / 1000; put(s.bodies, b.rig, b); }
    for (let i = 0; i < p.falls.length; i += FALL) { const a = p.falls, v = (k: number) => new THREE.Vector3(a[k]! / AT, a[k + 1]! / AT, a[k + 2]! / AT), e = i + 2 + JOINTS.length * 3; put(s.falls, a[i + 1]!, { t: p.from + a[i]! / 1000, j: JOINTS.map((_, k) => v(i + 2 + k * 3)), gun: v(e), turn: new THREE.Quaternion(a[e + 3], a[e + 4], a[e + 5], a[e + 6]).normalize() }); }
    for (let i = 0, l = p.log; i < l.length; ) {
      const op = NAMES[l[i]!]!, t = p.from + l[i + 1]!, args: unknown[] = []; i += 2;
      for (const c of OPS[op]) switch (c) { case "v": args.push(new THREE.Vector3(l[i], l[i + 1], l[i + 2])); i += 3; break; case "w": args.push(p.words[l[i++]!]); break; case "b": args.push(!!l[i++]); break; case "e": args.push({ pos: new THREE.Vector3(l[i], l[i + 1], l[i + 2]), vel: new THREE.Vector3(l[i + 3], l[i + 4], l[i + 5]), color: l[i + 6], ...Object.fromEntries(SPARK.map((k, n) => [k, l[i + 7 + n]])) }); i += 7 + SPARK.length; break; default: args.push(l[i++]); }
      if (op === "hold") s.holds.push({ t, w: args[0] as string }); else if (op === "pin") s.pins.push({ t, w: args[0] as string }); else if (op === "wear") s.wears.push({ t, w: toolOf(args[0]) ?? "none" }); else if (op === "arm") put(s.arms, args[0] as number, { t, w: args[1] as string }); else if (op === "suit") { if (!s.suits.has(args[0] as number)) s.suits.set(args[0] as number, [{ t: -Infinity, w: "plain" }]); s.suits.get(args[0] as number)!.push({ t, w: toolOf(args[1]) ?? "plain" }); } else {
        if (op === "gadgets.cloud") s.clouds.push({ p: (args[0] as THREE.Vector3).clone(), at: t - (args[1] as number), up: (args[1] as number) > 0 });
        if (op === "gadgets.wall") { const [at, yaw, key, age, gone] = args as [THREE.Vector3, number, string, number, number]; s.walls.push({ key, p: at, yaw, at: t - age, gone, cracks: [] }); } if (op === "crack") s.walls.findLast((w) => w.key === args[0])?.cracks.push({ t, i: args[1] as number }); if (op === "ours") { const w = s.walls.findLast((o) => o.key === args[0]); if (w) w.ours = true; continue; }
        s.events.push({ t, op, args });
      }
    }
  }
  return s;
}
/** The last thing at or before a moment. */
export function last<T extends { t: number }>(all: readonly T[], t: number) { let a = 0, b = all.length; while (a < b) { const m = (a + b) >> 1; if (all[m]!.t <= t) a = m + 1; else b = m; } return a - 1; }
const TURNS = new Set<string>(["pitch", "yaw", "roll", "turn", "tilt"]), WHOLE = new Set<string>(["move", "act", "n", "flags", "rod", "sk"]);
/** You, between two frames. Coming back from the dead or stepping across the map isn't blended, or you'd fly there. */
export function between(me: readonly Me[], t: number): Me {
  const i = Math.max(0, last(me, t)), a = me[i]!, b = me[i + 1]; if (!b || t <= a.t || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 2.5 || (a.flags ^ b.flags) & FLAG.alive) return a; const k = Math.min(1, (t - a.t) / (b.t - a.t)), same = a.act === b.act && b.at >= a.at, out = {} as Me;
  for (const n of ME) out[n] = WHOLE.has(n) || (n === "at" && !same) || ((n === "hx" || n === "hy" || n === "hz") && !(a.hx && b.hx)) ? a[n] : TURNS.has(n) ? a[n] + wrap(b[n] - a[n]) * k : a[n] + (b[n] - a[n]) * k; return out;
}
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- putting it away --------------------------------------------------------
const squash = async (b: Blob, how: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(b.stream().pipeThrough(how as unknown as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());
/** Turns rows of bytes on their side and keeps only what changed from one row to the next. Most of it never does, so it squashes to next to nothing. */
function comb(a: Uint8Array, wide: number) { const out = new Uint8Array(a.length), rows = a.length / wide; for (let c = 0, n = 0; c < wide; c++) for (let r = 0, was = 0; r < rows; r++) { const v = a[r * wide + c]!; out[n++] = v - was; was = v; } return out; }
function uncomb(a: Uint8Array, wide: number) { const out = new Uint8Array(a.length), rows = a.length / wide; for (let c = 0, n = 0; c < wide; c++) for (let r = 0, was = 0; r < rows; r++) out[r * wide + c] = was = (was + a[n++]!) & 255; return out; }
const TRACKS = [["me", ME.length * 4, Float32Array], ["bodies", BODY.length * 2, Int16Array], ["falls", FALL * 2, Int16Array], ["log", 4, Float32Array]] as const;
/** A roll squashed small. Bytes and not a Blob, since Safari won't keep a Blob in a private window. */
export async function pack({ pieces, ...roll }: Roll): Promise<Uint8Array<ArrayBuffer>> {
  const head = new TextEncoder().encode(JSON.stringify({ ...roll, pieces: pieces.map(({ from, words, start, ...p }) => ({ from, words, start, n: TRACKS.map(([k]) => p[k].byteLength) })) })), parts: Uint8Array<ArrayBuffer>[] = [new Uint8Array(new Uint32Array([head.length]).buffer), head];
  for (const [k, wide] of TRACKS) { const all = new Uint8Array(pieces.reduce((n, p) => n + p[k].byteLength, 0)); let n = 0; for (const p of pieces) { all.set(new Uint8Array(p[k].buffer), n); n += p[k].byteLength; } parts.push(comb(all, wide)); }
  return squash(new Blob(parts), new CompressionStream("gzip"));
}
export async function unpack(b: Uint8Array<ArrayBuffer>): Promise<Roll> {
  const raw = await squash(new Blob([b]), new DecompressionStream("gzip")), long = new DataView(raw.buffer).getUint32(0, true), { pieces, ...roll } = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + long))) as Omit<Roll, "pieces"> & { pieces: (Pick<Piece, "from" | "words" | "start"> & { n: number[] })[] }, out = pieces.map(({ n: _, ...p }) => ({ ...p })) as Piece[]; let at = 4 + long;
  TRACKS.forEach(([k, wide, Type], i) => { const sum = pieces.reduce((n, p) => n + p.n[i]!, 0), all = uncomb(raw.subarray(at, at + sum), wide); at += sum; let n = 0; pieces.forEach((p, q) => { (out[q] as unknown as Record<string, unknown>)[k] = new Type(all.slice(n, n + p.n[i]!).buffer); n += p.n[i]!; }); });
  return { ...roll, pieces: out };
}
