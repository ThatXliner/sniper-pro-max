import * as THREE from "three";
import type { Collision } from "../engine/world";
import { MAX_SMOKE, type Pipeline } from "../engine/pipeline";
import { step } from "./lob";
import { LAYER, lit } from "../engine/lighting";
import type { Fx } from "./fx";
import type { Player, Route } from "./player";
import { characterOf } from "./characters";
import { NADES, type NadeId, type Tool } from "./config";
import { loadGear } from "./models";
import { FADE, PULL, over, type Trip } from "./passage";
import type { Shade } from "./shade";
import { Smoke } from "./smoke";

interface Can { kind: NadeId; mesh: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3; /** seconds since the pin came out */ t: number; cooked: number; landed: boolean; n: number; /** set on a grenade somebody else threw */ key: string | null }
/** How far away Skip can put the orb, in metres. */
const REACH = 30;
/** How far Shift goes, in metres. */
const SHIFT = 9.5;
const HOOK_RANGE = 48, ARC = 26, AMBER = new THREE.Color(0xffc94a).multiplyScalar(2.2);


/** A refilling pocket: `n` charges, one back every `every` seconds. */
export class Pocket { t = 0; n: number; constructor(readonly max: number, readonly every: number) { this.n = max; } tick(dt: number) { if (this.n >= this.max) { this.t = 0; return; } this.t += dt; if (this.t >= this.every) { this.t = 0; this.n++; } } /** `s` seconds off the wait */ feed(s: number) { if (this.n < this.max) this.tick(s); } use() { if (this.n <= 0) return false; this.n--; return true; } get fill() { return this.t / this.every; } }

/** The grapple's rope, from a hand to whatever it bit. */
export class Rope {
  readonly group = new THREE.Group(); private rope: THREE.Mesh; private claw: THREE.Mesh;
  constructor() { const steel = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, metalness: 0.7, roughness: 0.45 }), "prop"); this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), steel); this.claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), steel); this.rope.frustumCulled = this.claw.frustumCulled = false; this.rope.visible = this.claw.visible = false; this.group.add(this.rope, this.claw); }
  put(hand: THREE.Vector3, end: THREE.Vector3 | null) {
    this.rope.visible = this.claw.visible = !!end; if (!end) return; const d = new THREE.Vector3().subVectors(end, hand), L = d.length(); d.divideScalar(L); this.rope.position.copy(hand); this.rope.scale.y = L; this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); this.claw.position.copy(end); this.claw.quaternion.copy(this.rope.quaternion);
  }
}
/** A ring, a post and a turning dial, where you're about to step out. */
export function beacon(g: THREE.Group, glow: THREE.Material, face: THREE.Material) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.024, 6, 48).rotateX(Math.PI / 2), glow), post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.7, 5).translate(0, 0.85, 0), glow);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.4, 3).rotateX(-Math.PI / 2), face); g.add(ring, post, dial); return dial;
}

export class Gadgets {
  readonly pockets: Record<NadeId, Pocket>;
  /** the grenade in your hand with its pin out */
  cooking: { kind: NadeId; t: number } | null = null;
  /** choosing where to go, or already on the way. `way` is null while there's nowhere to stand */ mark: { going: boolean; t: number; way: Route | null } | null = null;
  /** your trip through the dark, from the moment you go until the last of it has blown away */ trip: Trip | null = null;
  /** whose power it is */ kind: Tool = "none"; tool = new Pocket(0, 1); /** seconds left of a power that runs for a while */ running = 0; private charges = new Map<Tool, Pocket>();
  /** in the air or lying about */ cans: Can[] = []; /** where your rope ends, while it's out */ end: THREE.Vector3 | null = null; private smoke: Smoke; private thrown = 0;
  private dots: THREE.InstancedMesh; private rope = new Rope();
  private spot = new THREE.Group(); private glow = new THREE.Color(); private ring = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); private face = new THREE.MeshBasicMaterial({ wireframe: true }); private dial: THREE.Mesh; /** there's a mark on the ground */ private shown = false;
  private flying: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  /** you stepped through the dark, from here */ onStep: (from: THREE.Vector3) => void = () => {};
  onBlast: (kind: NadeId, at: THREE.Vector3, cooked: number) => void = () => {};
  onEvent: (e: "pin" | "throw" | "bounce" | "land" | "pop" | "shoot" | "bite" | "miss" | "blink" | "mark" | "fade" | "through" | "dash" | "pulse" | "rush" | "updraft" | "empty", at: THREE.Vector3) => void = () => {};
  /** your own throws, for telling others */ onThrow: (n: number, kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3) => void = () => {}; onBurst: (n: number, kind: NadeId, at: THREE.Vector3, cooked: number) => void = () => {};
  readonly group = new THREE.Group();
  constructor(private world: Collision, pipe: Pipeline, private fx: Fx, kind: Tool, /** what there is to see of a teleport, where there's anybody to see it */ private shade: Shade | null = null) {
    this.group.add(this.rope.group);
    this.pockets = Object.fromEntries(Object.values(NADES).map((n) => [n.id, new Pocket(n.carry, n.refill)])) as Record<NadeId, Pocket>;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: AMBER }), ARC); this.dots.frustumCulled = false; this.dots.count = 0; this.group.add(this.dots);
    this.dial = beacon(this.spot, this.ring, this.face); this.spot.visible = false; this.group.add(this.spot); if (shade) { shade.world = world; this.group.add(shade.group); }
    this.smoke = new Smoke(world, pipe.smoke.slice(0, MAX_SMOKE)); this.become(kind);
  }
  /** Gives you another character's power. What's already in the air stays there, and each character's charges are kept, so changing back and forth is no way to refill them. */
  become(kind: Tool) {
    const who = characterOf(kind); this.kind = kind; this.tool = this.charges.get(kind) ?? new Pocket(who.carry, who.refill); this.charges.set(kind, this.tool);
    this.glow.set(who.visor).multiplyScalar(1.7); this.ring.color.copy(this.glow); this.face.color.set(who.visor).multiplyScalar(0.8);
  }
  /** A life ended, and whatever its hands were in the middle of ends with it. A trip you hadn't finished lets go of you by itself. */
  rest() { this.cooking = this.mark = this.flying = null; this.running = 0; this.shown = this.spot.visible = false; }
  /** Nobody's playing any more, so nothing is left hanging in the air. */
  still() { this.rest(); this.trip = null; this.shade?.off(); }
  /** Pull the pin. The fuse is running from here on. */
  pull(kind: NadeId, p: Player) { if (this.busy) return false; if (!this.pockets[kind].use()) { this.onEvent("empty", p.pos); return false; } this.cooking = { kind, t: 0 }; this.onEvent("pin", p.pos); return true; }
  private aim(p: Player) { const d = p.dir(); return { pos: p.eyePos().addScaledVector(d, 0.35).add(new THREE.Vector3(-Math.cos(p.yaw) * 0.2, -0.08, Math.sin(p.yaw) * 0.2)), vel: d.multiplyScalar(20).add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(p.vel, 0.6) }; }
  /** Let go. `drop` lets it fall at your feet instead, which is what happens if you die holding one. */
  toss(p: Player, drop = false) {
    const c = this.cooking; if (!c) return; this.cooking = null;
    const { pos, vel } = this.aim(p); if (drop) vel.set(0, 1, 0);
    this.onThrow(this.spawnCan(c.kind, pos, vel, c.t), c.kind, pos, vel); if (!drop) this.onEvent("throw", p.pos);
  }
  private spawnCan(kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3, t: number, key: string | null = null) {
    const mesh = new THREE.Group(); mesh.position.copy(pos); this.group.add(mesh); void loadGear("prop").then((g) => { const m = g.nade(kind); m.traverse((o) => o.layers.enable(LAYER.dynShadow)); mesh.add(m); });
    this.cans.push({ kind, mesh, vel, spin: new THREE.Vector3(9, 2, 5), t, cooked: t, landed: false, n: ++this.thrown, key }); return this.thrown;
  }
  private burst(kind: NadeId, at: THREE.Vector3, cooked: number, n = 0) {
    this.onBurst(n, kind, at, cooked);
    if (kind !== "smoke") { this.onBlast(kind, at.clone(), cooked); return; }
    this.cloud(at);
  }
  /** Your hands are full, so no shooting or aiming. */
  get busy() { return !!this.cooking || !!this.mark; }
  /** Go to the marked spot. */
  go(p: Player) {
    const m = this.mark; if (!m || m.going) return; if (!m.way || !this.tool.use()) { this.onEvent("miss", p.pos); return; }
    if (this.kind === "shift") { this.mark = null; this.shown = this.spot.visible = false; const from = p.dashTo(m.way.to); for (let i = 1; i <= 5; i++) this.wisps(from.clone().lerp(p.pos, i / 7), 5, i < 4); this.onEvent("dash", p.pos); return; }
    m.going = true; m.t = 0; this.trip = { s: 0, from: p.pos.clone(), to: m.way.to.clone(), cut: null }; for (const i of [0, 1] as const) this.stand(i, p); this.onEvent("fade", p.pos);
  }
  private stand(i: 0 | 1, p: Player) { this.shade?.stand(i, { dt: Infinity, pos: i ? this.trip!.to : this.trip!.from, yaw: p.yaw, pitch: THREE.MathUtils.clamp(p.pitch, -0.6, 0.6), vel: new THREE.Vector3(), crouch: THREE.MathUtils.clamp((1.78 - p.bodyHeight) / 0.78, 0, 1), aim: 0.35, recoil: 0, air: 0, flinch: 0 }); }
  /** Dark wisps along a dash. Sparks only where you won't have your face in them. */
  private wisps(at: THREE.Vector3, n: number, sparks = false) {
    const near = (w: number) => at.clone().add(new THREE.Vector3((Math.random() - 0.5) * w, Math.random() * 1.8, (Math.random() - 0.5) * w)), up = () => new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.4 * Math.random(), (Math.random() - 0.5) * 0.8);
    for (let i = 0; i < n; i++) { this.fx.emit({ pos: near(0.6), vel: up(), color: 0x10131f, life: 0.35 + Math.random() * 0.5, size: 0.16, grow: 0.7, alpha: 0.5, drag: 2.5 }); if (sparks && i % 3 === 0) this.fx.emit({ pos: near(0.8), vel: up(), color: characterOf(this.kind).visor, life: 0.25 + Math.random() * 0.4, size: 0.035, glow: 4, drag: 2 }); }
  }
  private stepping(dt: number, p: Player) {
    const m = this.mark, shown = this.shown; this.shown = !!m?.way; if (m) {
      const was = m.t; m.t += dt; if (m.going && was < PULL && m.t >= PULL) this.onEvent("through", p.pos); if (!m.going) m.way = this.kind === "shift" ? p.along(SHIFT) : p.point(REACH); this.shown = !!m.way;
      if (m.way) { this.spot.position.lerp(m.way.to.clone().setY(m.way.to.y + 0.03), shown ? 1 - Math.exp(-30 * dt) : 1); this.dial.rotation.y += dt * 1.6; }
      if (m.going && m.t >= FADE) { this.mark = null; this.shown = false; const from = p.stepTo(m.way!.to); this.onEvent("blink", p.pos); this.onStep(from); }
    }
    const t = this.trip; if (t) {
      if (t.cut !== null) t.cut += dt; else if (m?.going) { t.s = m.t; if (this.mark) { t.from.copy(p.pos); this.stand(0, p); } } else if (t.s < FADE) t.cut = 0; else t.s += dt;
      if (over(t)) this.trip = null;
    }
    this.spot.visible = this.shown && this.kind === "shift"; const s = this.shade; if (!s) return;
    if (this.trip) s.trip(this.trip, true, this.trip.to.distanceTo(p.pos)); else s.off(); if (this.shown && !m?.going && this.kind === "blink") s.mark(this.spot.position, this.spot.position.distanceTo(p.pos));
  }
  useTool(p: Player) {
    if (this.kind === "grapple") {
      if (p.move.at === "hook") { p.releaseHook(true); return; }
      if (this.flying) return;
      const o = p.eyePos(), hit = this.world.cast(o, p.dir(), HOOK_RANGE);
      if (!hit) { this.onEvent("miss", p.pos); return; }
      if (!this.tool.use()) { this.onEvent("empty", p.pos); return; }
      this.flying = { t: 0, from: o.clone(), to: hit.point.clone().addScaledVector(hit.normal, 0.05) }; this.onEvent("shoot", p.pos);
    } else if (this.kind === "blink" || this.kind === "shift") {
      if (this.mark?.going || this.cooking) return; if (this.mark) { this.mark = null; return; }
      if (!this.tool.n) { this.onEvent("empty", p.pos); return; } this.mark = { going: false, t: 0, way: null }; this.onEvent("mark", p.pos);
    } else if (this.kind !== "none") {
      if (this.running > 0 || !this.tool.use()) { this.onEvent("empty", p.pos); return; }
      this.running = characterOf(this.kind).lasts ?? 0; if (this.kind === "updraft") { p.lift(); this.fx.puff(p.pos, 0xe9e4d6, 26, 3.4, 0.5); } this.onEvent(this.kind, p.pos);
    }
  }
  /** True when a cloud sits on the line between two points. */
  blocks(a: THREE.Vector3, b: THREE.Vector3) { return this.smoke.blocks(a, b); }
  /** Somebody else's grenade. It flies here, but only goes off when they say so. */
  foreign(key: string, kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3) { this.spawnCan(kind, pos, vel, 0, key); }
  foreignBurst(key: string, kind: NadeId, at: THREE.Vector3) { this.cans = this.cans.filter((c) => { if (c.key !== key) return true; this.group.remove(c.mesh); return false; }); if (kind === "smoke") this.cloud(at); }
  cloud(at: THREE.Vector3, age = 0) { const c = this.smoke.add(at, age); if (!age) { this.fx.puff(c, 0xe8e8ea, 24, 5, 1); this.onEvent("pop", c); } }
  update(dt: number, p: Player, hand: THREE.Vector3) {
    for (const k of Object.values(this.pockets)) k.tick(dt); this.running = Math.max(0, this.running - dt); for (const c of this.charges.values()) if (c !== this.tool || (p.move.at !== "hook" && !this.running)) c.tick(dt);
    if (this.cooking) { this.cooking.t += dt; if (this.cooking.t >= NADES[this.cooking.kind].fuse) { const c = this.cooking; this.cooking = null; this.burst(c.kind, this.aim(p).pos, c.t); } }
    this.stepping(dt, p); this.preview(p);
    this.cans = this.cans.filter((c) => {
      const n = NADES[c.kind], steps = Math.max(1, Math.ceil(dt * 90)); let done = false;
      for (let i = 0; i < steps && !done; i++) {
        const h = step(this.world, c.mesh.position, c.vel, dt / steps); c.t += dt / steps; done = c.t >= n.fuse && !c.key;
        if (!h) continue;
        if (c.key && n.touch) c.vel.set(0, 0, 0); c.spin.multiplyScalar(c.vel.lengthSq() ? 0.6 : 0); if (h.into > 1.5) this.onEvent("bounce", c.mesh.position);
        if (c.key) continue; if (n.touch && (c.kind !== "smoke" || h.normal.y > 0.6)) done = true; else if (!c.landed) { c.landed = true; if (n.damage) this.onEvent("land", c.mesh.position); }
      }
      c.mesh.rotation.x += dt * c.spin.x; c.mesh.rotation.z += dt * c.spin.z;
      if (!done && c.t < 12) return true; this.group.remove(c.mesh); if (!c.key) this.burst(c.kind, c.mesh.position, c.cooked, c.n); return false;
    });
    this.smoke.update(dt);
    let end: THREE.Vector3 | null = null;
    if (this.flying) { const f = this.flying, D = f.from.distanceTo(f.to); f.t += (dt * 130) / D; if (f.t >= 1) { this.flying = null; end = f.to; p.hook(f.to); this.onEvent("bite", f.to); this.fx.puff(f.to, 0xd9c4a5, 6, 1.4); } else end = f.from.clone().lerp(f.to, f.t); } else if (p.move.at === "hook") end = p.move.to;
    this.end = end; this.rope.put(hand, end);
  }
  /** Where you're about to step out, while you choose. */
  get goal() { return this.shown ? this.spot.position : null; }
  /** Dots along the path the grenade in your hand would take. */
  private preview(p: Player) {
    this.dots.count = 0; const way = this.mark?.way; (this.dots.material as THREE.MeshBasicMaterial).color.copy(way ? this.glow : AMBER);
    if (way) {
      // the dash's line runs along the ground, the orb's hangs from where you're looking to where you'd land
      const low = this.kind === "shift", m = new THREE.Matrix4(), q = new THREE.Quaternion(), last = way.path.length - 1, every = Math.max(1, Math.ceil(last / (ARC - 2))); let i = 0;
      for (let n = low ? 2 : 0; n <= last && i < ARC; n += low ? 3 : every) { const at = way.path[n]!.clone(); if (low) at.y -= 0.08; this.dots.setMatrixAt(i++, m.compose(at, q, new THREE.Vector3().setScalar((0.02 + 0.004 * at.distanceTo(p.pos)) * (this.mark!.going ? Math.max(0, 1 - this.mark!.t / 0.14) : 1)))); }
      this.dots.count = i; this.dots.instanceMatrix.needsUpdate = true; return;
    }
    if (!this.cooking) return;
    const { pos, vel } = this.aim(p), n = NADES[this.cooking.kind], m = new THREE.Matrix4(), q = new THREE.Quaternion(); let i = 0, t = this.cooking.t, hits = 0;
    for (let s = 0; s < 170 && i < ARC && t < n.fuse; s++) { const h = step(this.world, pos, vel, 1 / 90); t += 1 / 90; if (h && (n.touch || ++hits > 1)) { this.dots.setMatrixAt(i++, m.compose(pos, q, new THREE.Vector3().setScalar(0.13))); break; } if (s % 6 === 5 && s > 6) this.dots.setMatrixAt(i++, m.compose(pos, q, new THREE.Vector3().setScalar(0.022 + 0.0045 * pos.distanceTo(p.pos)))); }
    this.dots.count = i; this.dots.instanceMatrix.needsUpdate = true;
  }
  /** Every pocket full, right now. */
  refill() { for (const q of [...Object.values(this.pockets), ...this.charges.values()]) { q.n = q.max; q.t = 0; } }
  /** Kills feed your power. */
  reward() { const who = characterOf(this.kind); if (this.kind === "rush" && this.running > 0) this.running += 1; else this.tool.feed(who.perKill); }
  canHook(p: Player) { return this.kind === "grapple" && this.tool.n > 0 && !!this.world.cast(p.eyePos(), p.dir(), HOOK_RANGE); }
}
