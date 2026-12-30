/** Every way a body can move, written down so the same moves can be drawn, filmed and measured. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { ACTS, FLAG, MOVES, type Me } from "../src/game/tape";
import type { Joint, Rig } from "../src/game/rig";
import { stances, standing, type Stance } from "../src/game/stance";
import { Kit } from "../src/world/kit";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const kit = new Kit(); kit.slab("cobble", -80, 80, -1, 0, -140, 80); kit.slab("cobble", 5, 6, 0, 6, -60, 20); kit.slab("cobble", -24, -16, 0, 1.25, -14, -8); kit.stairs("blocks", -40, 0, 0, "z-", 3, 6, 4);
export const world = new Collision(kit.soup);
type Row = Partial<Me> & { t: number };
const blank = (o: Row): Me => ({ tall: 1.78, flags: FLAG.alive, move: 0, ads: 0, act: 0, at: 0, n: 0, ...Object.fromEntries(["x", "y", "z", "vx", "vy", "vz", "turn", "tilt", "roll", "hx", "hy", "hz"].map((k) => [k, 0])), ...o }) as unknown as Me;

/** Somebody going wherever `way` says: metres a second ahead and to the right, which way they turn, how low they are and how far they've raised the gun. */
export function go(secs: number, way: (t: number) => { f?: number; s?: number; turn?: number; low?: number; aim?: number; tilt?: number; act?: number; at?: number; n?: number; y?: number }, sharp = 12): Me[] {
  const out: Me[] = [], p = v(), u = v(); for (let i = 0; i <= secs * 120; i++) {
    const t = i / 120, w = way(t), a = w.turn ?? 0, want = v(w.s ?? 0, 0, -(w.f ?? 0)).applyAxisAngle(v(0, 1, 0), a), k = i ? 1 - Math.exp(-sharp / 120) : 1; u.lerp(want, k); p.addScaledVector(u, 1 / 120);
    out.push(blank({ t, x: p.x, y: 0, z: p.z, vx: u.x, vz: u.z, turn: a, tilt: w.tilt ?? 0, tall: 1.78 - 0.78 * (w.low ?? 0), ads: w.aim ?? 0, act: w.act ?? 0, at: w.at ?? 0, n: w.n ?? 0 }));
  } return out;
}
/** A real player's own legs, with keys pressed at set moments. */
export function keys(secs: number, at: [number, number, number, number], press: [t: number, down: Action[], up?: Action[]][], look: (t: number) => number = () => at[3]): Me[] {
  const p = new Player(world), down = new Set<Action>(), hit = new Set<Action>(), pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input, out: Me[] = []; p.tireless = true; p.legs = "flow"; p.place(v(at[0], at[1], at[2]), at[3], 0); let next = 0;
  for (let i = 0; i <= secs * 120; i++) { const t = i / 120; while (press[next] && press[next]![0] <= t) { for (const a of press[next]![1]) { down.add(a); hit.add(a); } for (const a of press[next]![2] ?? []) down.delete(a); next++; } p.yaw = look(t); p.update(1 / 120, pad, 0, 1); out.push(blank({ t, x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, turn: p.yaw, tall: p.bodyHeight, move: MOVES.indexOf(p.move.at), roll: p.roll })); } return out;
}
const ease = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b), act = (kind: (typeof ACTS)[number], from: number, secs: number) => (t: number) => (t >= from && t <= from + secs ? { act: ACTS.indexOf(kind), at: (t - from) / secs } : {});
const run: Action[] = ["forward", "sprint"];
/** Shot dead `at` a moment, `on` some joint, by a round going `way`. */
export interface Death { at: number; on: Joint; way: [number, number, number] }
/** Drops a body the way a round of yours does in a match (`Bot.hurt`). */
export function fell(r: Rig, { on, way }: Death, vel: THREE.Vector3) { const d = v(...way).normalize(), head = on === "head"; r.startRagdoll(vel.clone().addScaledVector(d, head ? 3.2 : 2.2).add(v(0, head ? 1.6 : 0.8, 0)), r.j[on].clone(), d.multiplyScalar(head ? 13 : 9).add(v(0, head ? 2.6 : 1.4, 0))); }
/** name -> what they do, and what they hold */
export const SCENES: Record<string, { me: () => Me[]; gun?: string; /** seconds to skip */ from?: number; /** moments a shot goes off */ shots?: number[]; dies?: Death }> = {
  walk: { me: () => go(3, () => ({ f: 1.6 })), from: 0.6 }, jog: { me: () => go(2.5, () => ({ f: 3.4 })), from: 0.6 }, run: { me: () => go(2.5, () => ({ f: 5.2 })), from: 0.6 }, sprint: { me: () => go(2.4, () => ({ f: 7.2 })), from: 0.6 }, fast: { me: () => go(2.4, () => ({ f: 9.2 })), from: 0.6 },
  ramp: { me: () => go(7, (t) => ({ f: 7.4 * ease(0.4, 3.4, t) * (1 - ease(4.6, 6, t)) })) }, startstop: { me: () => keys(3.4, [0, 0, 60, 0], [[0.4, run], [1.7, [], run]]) },
  strafe: { me: () => go(5, (t) => ({ s: Math.floor(t / 1.25) % 2 ? -3.9 : 3.9, aim: 1 })) }, side: { me: () => go(3, () => ({ s: 5 })) , from: 0.6 }, back: { me: () => go(3, () => ({ f: -4.6 })), from: 0.6 }, diagonal: { me: () => go(3, () => ({ f: 3.6, s: 3.6 })), from: 0.6 }, backdiagonal: { me: () => go(3, () => ({ f: -3, s: -3 })), from: 0.6 }, wheel: { me: () => go(8, (t) => ({ f: Math.cos((t * Math.PI) / 4) * 4, s: Math.sin((t * Math.PI) / 4) * 4, aim: 0.6 })) },
  curve: { me: () => go(4, (t) => ({ f: 6.6, turn: Math.sin(t * 2.2) * 1.4 })) }, turn: { me: () => go(5, (t) => ({ turn: 1.8 * ease(0.5, 1.2, t) - 3 * ease(2, 3, t) + 0.8 * ease(3.8, 4.1, t) })) },
  idle: { me: () => go(3, (t) => ({ aim: ease(1.2, 1.4, t) })) }, crouch: { me: () => go(4, (t) => ({ low: ease(0.4, 0.7, t) * (1 - ease(3.4, 3.7, t)), aim: ease(1, 1.2, t) })) }, crouchwalk: { me: () => go(3, () => ({ f: 2.6, low: 1, aim: 0.5 })), from: 0.6 },
  jump: { me: () => keys(2.4, [0, 0, 60, 0], [[0, run], [0.8, ["jump"]], [0.9, [], ["jump"]], [1.5, ["jump"]], [1.6, [], ["jump"]]]), from: 0.4 }, hop: { me: () => keys(1.8, [0, 0, 60, 0], [[0.4, ["jump"]], [0.5, [], ["jump"]]]) },
  slide: { me: () => keys(2.6, [0, 0, 60, 0], [[0, run], [0.8, ["slide"]], [0.9, [], ["slide"]]]), from: 0.4 }, dive: { me: () => keys(2.8, [0, 0, 60, 0], [[0, run], [0.8, ["jump"]], [0.9, ["dive"], ["jump"]], [1, [], ["dive"]]]), from: 0.4 },
  chain: { me: () => keys(3.6, [0, 0, 60, 0], [[0, run], [0.7, ["jump"]], [0.82, ["slide"], ["jump"]], [1.15, ["sprint"], ["slide"]], [1.3, ["jump"]], [1.42, ["slide"], ["jump"]], [1.75, ["sprint"], ["slide"]], [1.9, ["jump"]], [2, [], ["jump"]]]), from: 0.4 },
  wall: { me: () => keys(3, [4.3, 0, 18, 0], [[0, run], [0.6, ["jump"]], [0.7, [], ["jump"]], [1.9, ["jump"]], [2, [], ["jump"]]], (t) => (t < 0.9 ? -0.12 : 0)), from: 0.4 }, vault: { me: () => keys(2.4, [-20, 0, -1.6, 0], [[0, run], [0.5, ["jump"]], [1.1, [], ["jump"]]]), from: 0.2 },
  reload: { me: () => go(3, (t) => ({ ...act("reload", 0.4, 2)(t), aim: 0.2 })), gun: "ak47" }, runreload: { me: () => go(3, (t) => ({ f: 5.2, ...act("reload", 0.4, 2)(t) })), gun: "ak47" }, bolt: { me: () => go(2.4, (t) => ({ ...act("bolt", 0.6, 0.95)(t), aim: 1 })), gun: "awp", shots: [0.6] }, knife: { me: () => go(2.4, (t) => ({ f: 5.2, ...act("swing", 0.6, 0.5)(t) })), gun: "karambit" },
  swing: { me: () => go(2.2, (t) => ({ ...act("swing", 0.3, 0.45)(t), ...(t > 1.1 && t < 1.55 ? { act: ACTS.indexOf("swing"), at: (t - 1.1) / 0.45, n: 1 } : {}) })), gun: "karambit" }, lunge: { me: () => go(1.4, (t) => act("lunge", 0.4, 0.5)(t)), gun: "musket" }, pump: { me: () => go(2.4, (t) => ({ ...act("bolt", 0.6, 0.8)(t), aim: 1 })), gun: "r870", shots: [0.5] }, ram: { me: () => go(7, act("reload", 0.4, 6)), gun: "musket" }, spud: { me: () => go(4, act("reload", 0.4, 3.2)), gun: "potato" }, pistolload: { me: () => go(2.2, act("reload", 0.4, 1.3)), gun: "deagle" }, draw: { me: () => go(1.4, act("draw", 0.2, 0.5)) },
  diehead: { me: () => go(3, () => ({ aim: 1 })), from: 0.4, dies: { at: 0.5, on: "head", way: [0.1, 0, 1] } }, diechest: { me: () => go(3, () => ({ aim: 1 })), from: 0.4, dies: { at: 0.5, on: "chest", way: [0.2, 0, 1] } }, dieleg: { me: () => go(3, () => ({ aim: 1 })), from: 0.4, dies: { at: 0.5, on: "knL", way: [0.6, 0, 1] } }, dierun: { me: () => go(3, () => ({ f: 7.2 })), from: 0.6, dies: { at: 0.8, on: "chest", way: [1, 0, 0.2] } },
  pistol: { me: () => go(4, (t) => ({ f: 5.2 * ease(0.4, 0.8, t), aim: ease(2.4, 2.6, t) })), gun: "deagle" },
};

/** Turns one of those into what a body is told, a frame at a time, the same way a highlight does. */
export class Actor {
  now = 0; private phase = 0; readonly me: Me[]; private all: Stance[]; constructor(scene: (typeof SCENES)[string], /** the body from before all this, which had to be told its stride */ private old = false) { this.me = scene.me(); this.all = stances(this.me, (scene.shots ?? []).map((t) => ({ t }))); }
  get done() { return this.now >= this.me.at(-1)!.t; }
  step(dt: number) {
    this.now += dt; const i = Math.min(this.me.length - 1, Math.round(this.now * 120)), m = this.me[i]!, at = MOVES[m.move], sp = Math.hypot(m.vx, m.vz), s = this.all[i]!; if (!this.old) return standing(dt, m, s, s, 0);
    this.phase = sp < 0.3 ? 0 : at === "ground" || at === "wall" ? (this.phase + dt / (0.68 - 0.2 * Math.min(1, sp / 5.5))) % 1 : this.phase; return { ...standing(dt, m, s, s, 0), phase: this.phase, reach: s.reach };
  }
}

/** The two spots a foot can stand on, worked out from its ankle and toes alone so that any body can be asked. */
export const soles = (an: THREE.Vector3, to: THREE.Vector3) => { const d = to.clone().sub(an).normalize(), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize(), a = 0.391, ahead = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), top = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, -Math.sin(a)); return [an.clone().addScaledVector(ahead, 0.13).addScaledVector(top, -0.1), an.clone().addScaledVector(ahead, -0.065).addScaledVector(top, -0.1)] as const; };
