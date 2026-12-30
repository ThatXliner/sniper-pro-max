import * as THREE from "three";
import type { Bot } from "./bots";
import { GLASS, drawTime, manual, picture } from "./config";
import type { GunAct } from "./viewmodel";
import { paced } from "./reload";
import { room, SHOULDER, type Walls } from "./director";

/** How the camera shows whoever you're on: out of their eyes, or from over their shoulder. Flying free is the freecam's. */
export type View = "eyes" | "shoulder";

/** Seconds the camera stays on somebody who went down before it moves on, the least it stays on anyone before the auto camera cuts away, and how long after their last look at an enemy somebody still counts as in a fight. */
const MOURN = 2.4, HOLD = 6, OVER = 2.5;
/** How quickly the camera swings round after them, and comes back out once a wall stops pushing it in, as rates a second. */
const SWING = 7, EASE = 3;
/** Nearer than this to a body and the camera backs off to watch it fall. */
const BACK = 2.6;
const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What a bot's hands are doing to its gun, as the hands in front of your camera would do it. */
export const hands = (b: Bot): GunAct => b.reload > 0 ? { kind: "reload", t: paced(b.gun, 1 - b.reload / b.gun.reload), warm: false } : b.draw > 0 ? { kind: "draw", t: 1 - b.draw / drawTime(b.gun) } : manual(b.gun) && b.cool > 0 ? { kind: "bolt", t: 1 - b.cool / b.gun.cycle } : { kind: "idle" };

/** A match you only watch: who you're on, how, and the camera that shows them. With `auto` on it cuts to whoever is in a fight, as somebody running a stream would. */
export class Watch {
  who: Bot | null = null; view: View = "shoulder"; auto = true;
  /** when the camera came to whoever it's on, and when they went down and who did it */ private since = -Infinity; private fell: { at: number; by: unknown } | null = null;
  /** when each was last in a fight */ private fought = new Map<Bot, number>();
  /** the camera's own way round them, which trails theirs, which shoulder it's over and how far back a wall lets it go */ private yaw = 0; private pitch = 0; private side: 1 | -1 = 1; private reach: number = SHOULDER[0][0];
  /** the next picture starts fresh rather than swinging over from the last */ private cut = true;
  /** whose body is left out of the picture, because the camera is behind its eyes */ private hid: Bot | null = null;

  /** Moves `by` places along everyone alive, a side at a time. Picking somebody yourself turns the auto camera off. */
  step(bots: readonly Bot[], by: 1 | -1, now: number) {
    const order = bots.filter((b) => b.alive || b === this.who).sort((a, b) => a.team - b.team || a.id - b.id), here = this.who ? order.indexOf(this.who) : -1;
    for (let i = 1; i <= order.length; i++) { const b = order[(((here + by * i) % order.length) + order.length) % order.length]!; if (b.alive) { this.auto = false; this.go(b, now); return; } }
  }
  /** The other view. */
  swap() { this.view = this.view === "eyes" ? "shoulder" : "eyes"; this.cut = true; }
  /** Decides who the camera is on this frame. */
  pick(bots: readonly Bot[], now: number) {
    for (const b of bots) if (b.alive && b.seen && b.target?.alive) this.fought.set(b, now);
    const w = this.who;
    // whoever did it is the one to watch next, as long as they're still up, even if the one who went down is back before then
    if (w && (!w.alive || this.fell)) { this.fell ??= { at: now, by: w.wound?.by }; if (!w.alive && now - this.fell.at < MOURN) return; const by = this.fell.by; this.go(bots.find((b) => b === by && b.alive) ?? this.best(bots, now), now); return; }
    if (!w || !bots.includes(w)) { this.go(this.best(bots, now), now); return; }
    if (!this.auto || now - this.since < HOLD || this.hot(w, now)) return;
    const next = this.best(bots, now, w); if (next && this.hot(next, now)) this.go(next, now);
  }
  private hot(b: Bot, now: number) { return b.alive && now - (this.fought.get(b) ?? -Infinity) < OVER; }
  /** Somebody in a fight first, then whoever is doing best. */
  private best(bots: readonly Bot[], now: number, not: Bot | null = null) {
    let pick: Bot | null = null, ps = -Infinity;
    for (const b of bots) { if (!b.alive || b === not) continue; const s = (this.hot(b, now) ? 100 : 0) + b.kills - b.deaths * 0.5; if (s > ps) { ps = s; pick = b; } }
    return pick;
  }
  private go(b: Bot | null, now: number) { this.fell = null; if (b === this.who) return; this.who = b; this.since = now; this.cut = true; }

  /** Puts `cam` on them, and says how far up the scope they're looking through is, 0 to 1. `view` is the hip field of view, in degrees. */
  place(cam: THREE.PerspectiveCamera, walls: Walls, dt: number, now: number, view: number): number {
    const b = this.who, eyes = this.view === "eyes" && !!b?.alive, cut = this.cut; this.hide(eyes ? b : null); this.cut = false; if (!b) return 0;
    let scope = 0;
    if (!b.alive) {
      // where the camera was when they went down, backed off enough to see them land
      const at = b.rig.j.chest, off = A.subVectors(cam.position, at), L = off.length(); if (L < BACK) cam.position.copy(at).addScaledVector(L > 1e-3 ? off.divideScalar(L) : UP, BACK);
      M.lookAt(cam.position, at, UP); Q.setFromRotationMatrix(M); cam.quaternion.slerp(Q, 1 - Math.exp(-4 * dt)); cam.fov += (view - cam.fov) * (1 - Math.exp(-4 * dt));
    } else if (eyes) {
      // its eyes, its aim and its sight, sway and kick included, as it would see it
      cam.position.copy(b.rig.j.head); M.lookAt(cam.position, B.copy(cam.position).add(b.view(A, now)), UP); cam.quaternion.setFromRotationMatrix(M);
      const e = b.ads * b.ads * (3 - 2 * b.ads), hip = Math.tan(THREE.MathUtils.degToRad(view) / 2); cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(hip ** (1 - e) * (GLASS / b.gun.zoom[0]) ** e));
      scope = picture(b.gun) ? THREE.MathUtils.smoothstep(b.ads, 0.6, 0.94) : 0;
      this.yaw = b.yaw; this.pitch = b.pitch;
    } else {
      // over their shoulder, looking where they look, never through a wall
      const k = cut ? 1 : 1 - Math.exp(-SWING * dt); this.yaw += turn(b.yaw - this.yaw) * k; this.pitch += (THREE.MathUtils.clamp(b.pitch, -0.7, 0.7) - this.pitch) * k;
      const mid = b.chest(C).setY(b.rig.j.chest.y + 0.25), ahead = A.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)), [back, side, up] = SHOULDER[0];
      const out = (s: number) => B.copy(ahead).multiplyScalar(-back).add(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(side * s)).addScaledVector(UP, up).clone(), far = (o: THREE.Vector3) => room(walls, mid, o.clone().normalize(), o.length());
      let o = out(this.side), free = far(o); if (free < o.length() * 0.6) { const p = out(-this.side), there = far(p); if (there > free + 0.5) { this.side = -this.side as 1 | -1; o = p; free = there; } }
      this.reach = cut || free < this.reach ? free : this.reach + (free - this.reach) * (1 - Math.exp(-EASE * dt));
      cam.position.copy(mid).addScaledVector(o.normalize(), Math.min(this.reach, free)); cam.rotation.set(this.pitch, this.yaw, 0, "YXZ"); cam.fov = view;
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return scope;
  }
  /** Where the camera comes back to after flying. */
  get home() { return this.who?.rig.j.head.clone() ?? null; }
  /** Leaves its own body and gun out of the picture from behind somebody's eyes, where the hands in front of the camera hold it, and puts back whoever it left out before. */
  private hide(b: Bot | null) {
    if (b === this.hid) return; const was = this.hid; this.hid = b;
    if (was) { was.rig.root.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.visible = true; }); was.rig.gun.visible = was.rig.root.visible; }
    if (b) { b.rig.root.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.visible = false; }); b.rig.gun.visible = false; }
  }
  /** The match is over: every body goes back in every picture. */
  end() { this.hide(null); }
}
