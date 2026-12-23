import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Pipeline } from "../engine/pipeline";
import { LAYER, lit } from "../engine/lighting";
import type { Fx } from "./fx";
import type { Player } from "./player";
import { NADES, type NadeId, type Tool } from "./config";
import { loadGear } from "./models";

interface Can { kind: NadeId; mesh: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3; /** seconds since the pin came out */ t: number; cooked: number; landed: boolean }
interface Cloud { at: THREE.Vector3; t: number; slot: number }
const LIFE = 16, SQUASH = 0.8, /** metres you can still see inside a cloud */ NEAR = 3.5, HOOK_RANGE = 48, HEFT = 16, ARC = 26;

/** Moves a thrown thing one short step, bouncing off whatever it meets. Returns what it hit. */
function fly(world: Collision, pos: THREE.Vector3, vel: THREE.Vector3, dt: number) {
  vel.y -= HEFT * dt; const L = vel.length() * dt; if (L < 1e-5) return null;
  const h = world.cast(pos, vel.clone().normalize(), L + 0.04); if (!h) { pos.addScaledVector(vel, dt); return null; }
  const into = -vel.dot(h.normal); pos.copy(h.point).addScaledVector(h.normal, 0.05); vel.addScaledVector(h.normal, 1.35 * into).multiplyScalar(0.55); if (h.normal.y > 0.6 && vel.lengthSq() < 0.5) vel.set(0, 0, 0); return { ...h, into };
}

/** A refilling pocket: `n` charges, one back every `every` seconds. */
export class Pocket { t = 0; n: number; constructor(readonly max: number, readonly every: number) { this.n = max; } tick(dt: number) { if (this.n >= this.max) { this.t = 0; return; } this.t += dt; if (this.t >= this.every) { this.t = 0; this.n++; } } use() { if (this.n <= 0) return false; this.n--; return true; } get fill() { return this.t / this.every; } }

export class Gadgets {
  readonly pockets: Record<NadeId, Pocket>;
  /** the grenade in your hand with its pin out */
  cooking: { kind: NadeId; t: number } | null = null;
  tool: Pocket;
  private cans: Can[] = []; private clouds: Cloud[] = []; private slot = 0;
  private dots: THREE.InstancedMesh; private rope: THREE.Mesh; private claw: THREE.Mesh;
  private flying: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  onBlast: (kind: NadeId, at: THREE.Vector3, cooked: number) => void = () => {};
  onEvent: (e: "pin" | "throw" | "bounce" | "land" | "pop" | "shoot" | "bite" | "miss" | "blink" | "empty", at: THREE.Vector3) => void = () => {};
  readonly group = new THREE.Group();
  constructor(private world: Collision, private pipe: Pipeline, private fx: Fx, readonly kind: Tool) {
    this.tool = kind === "blink" ? new Pocket(2, 5) : new Pocket(1, 3.2);
    const steel = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, metalness: 0.7, roughness: 0.45 }), "prop");
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), steel); this.claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), steel);
    this.rope.frustumCulled = this.claw.frustumCulled = false; this.rope.visible = this.claw.visible = false; this.group.add(this.rope, this.claw);
    this.pockets = Object.fromEntries(Object.values(NADES).map((n) => [n.id, new Pocket(n.carry, n.refill)])) as Record<NadeId, Pocket>;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc94a).multiplyScalar(2.2) }), ARC); this.dots.frustumCulled = false; this.dots.count = 0; this.group.add(this.dots);
    this.pipe.smoke.forEach((s) => (s.w = 0));
  }
  /** Pull the pin. The fuse is running from here on. */
  pull(kind: NadeId, p: Player) { if (this.cooking) return false; if (!this.pockets[kind].use()) { this.onEvent("empty", p.pos); return false; } this.cooking = { kind, t: 0 }; this.onEvent("pin", p.pos); return true; }
  private aim(p: Player) { const d = p.dir(); return { pos: p.eyePos().addScaledVector(d, 0.35).add(new THREE.Vector3(-Math.cos(p.yaw) * 0.2, -0.08, Math.sin(p.yaw) * 0.2)), vel: d.multiplyScalar(20).add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(p.vel, 0.6) }; }
  /** Let go. `drop` lets it fall at your feet instead, which is what happens if you die holding one. */
  toss(p: Player, drop = false) {
    const c = this.cooking; if (!c) return; this.cooking = null;
    const { pos, vel } = this.aim(p); if (drop) vel.set(0, 1, 0);
    this.spawnCan(c.kind, pos, vel, c.t); if (!drop) this.onEvent("throw", p.pos);
  }
  private spawnCan(kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3, t: number) {
    const mesh = new THREE.Group(); mesh.position.copy(pos); this.group.add(mesh); void loadGear("prop").then((g) => { const m = g.nade(kind); m.traverse((o) => o.layers.enable(LAYER.dynShadow)); mesh.add(m); });
    this.cans.push({ kind, mesh, vel, spin: new THREE.Vector3(9, 2, 5), t, cooked: t, landed: false });
  }
  private burst(kind: NadeId, at: THREE.Vector3, cooked: number) {
    if (kind !== "smoke") { this.onBlast(kind, at.clone(), cooked); return; }
    const c = at.clone(), floor = this.world.cast(at.clone().add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(0, -1, 0), 2.4); c.y += floor ? 1.9 : 0;
    this.clouds.push({ at: c, t: 0, slot: this.slot }); this.slot = (this.slot + 1) % this.pipe.smoke.length; this.fx.puff(c, 0xe8e8ea, 24, 5, 1); this.onEvent("pop", c);
  }
  /** Returns the spot blinked away from, so bots can be fooled by it. */
  useTool(p: Player): THREE.Vector3 | null {
    if (this.kind === "grapple") {
      if (p.move.at === "hook") { p.releaseHook(true); return null; }
      if (this.flying) return null;
      const o = p.eyePos(), hit = this.world.cast(o, p.dir(), HOOK_RANGE);
      if (!hit) { this.onEvent("miss", p.pos); return null; }
      if (!this.tool.use()) { this.onEvent("empty", p.pos); return null; }
      this.flying = { t: 0, from: o.clone(), to: hit.point.clone().addScaledVector(hit.normal, 0.05) }; this.onEvent("shoot", p.pos);
    } else if (this.kind === "blink") {
      if (!this.tool.use()) { this.onEvent("empty", p.pos); return null; }
      const from = p.blink(9.5); this.onEvent("blink", p.pos);
      for (let i = 0; i < 40; i++) this.fx.emit({ pos: from.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 1.8, (Math.random() - 0.5) * 0.7)), vel: p.vel.clone().multiplyScalar(Math.random() * 0.5), color: 0x6fe3ff, life: 0.3 + Math.random() * 0.5, size: 0.05, glow: 4, drag: 3 });
      return from;
    }
    return null;
  }
  /** True when a cloud sits on the line between two points. */
  blocks(a: THREE.Vector3, b: THREE.Vector3) {
    if (a.distanceTo(b) < NEAR) return false;
    const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-3) return false; d.divideScalar(L);
    return this.clouds.some((c) => {
      const s = this.pipe.smoke[c.slot]!; if (s.w < 1.2) return false;
      // squash space so the cloud is a ball, then ask how close the line comes to its middle
      const f = new THREE.Vector3(1, 1 / SQUASH, 1), q = new THREE.Vector3(s.x, s.y, s.z).multiply(f), a2 = a.clone().multiply(f), v = b.clone().multiply(f).sub(a2), t = THREE.MathUtils.clamp(q.clone().sub(a2).dot(v) / v.lengthSq(), 0, 1);
      return a2.addScaledVector(v, t).distanceTo(q) < s.w * 0.86;
    });
  }
  update(dt: number, p: Player, hand: THREE.Vector3) {
    for (const k of Object.values(this.pockets)) k.tick(dt); if (p.move.at !== "hook") this.tool.tick(dt);
    if (this.cooking) { this.cooking.t += dt; if (this.cooking.t >= NADES[this.cooking.kind].fuse) { const c = this.cooking; this.cooking = null; this.burst(c.kind, this.aim(p).pos, c.t); } }
    this.preview(p);
    this.cans = this.cans.filter((c) => {
      const n = NADES[c.kind], steps = Math.max(1, Math.ceil(dt * 90)); let done = false;
      for (let i = 0; i < steps && !done; i++) {
        const h = fly(this.world, c.mesh.position, c.vel, dt / steps); c.t += dt / steps; done = c.t >= n.fuse;
        if (!h) continue;
        c.spin.multiplyScalar(c.vel.lengthSq() ? 0.6 : 0); if (h.into > 1.5) this.onEvent("bounce", c.mesh.position);
        if (n.touch && (c.kind !== "smoke" || h.normal.y > 0.6)) done = true; else if (!c.landed) { c.landed = true; if (n.damage) this.onEvent("land", c.mesh.position); }
      }
      c.mesh.rotation.x += dt * c.spin.x; c.mesh.rotation.z += dt * c.spin.z;
      if (!done) return true; this.group.remove(c.mesh); this.burst(c.kind, c.mesh.position, c.cooked); return false;
    });
    this.clouds = this.clouds.filter((c) => { c.t += dt; const g = 1 - Math.exp(-c.t * 3.2), out = THREE.MathUtils.smoothstep(c.t, LIFE - 3, LIFE); this.pipe.smoke[c.slot]!.set(c.at.x, c.at.y + c.t * 0.03, c.at.z, NADES.smoke.radius * g * (1 - out)); if (c.t < LIFE) return true; this.pipe.smoke[c.slot]!.w = 0; return false; });
    let end: THREE.Vector3 | null = null;
    if (this.flying) { const f = this.flying, D = f.from.distanceTo(f.to); f.t += (dt * 130) / D; if (f.t >= 1) { this.flying = null; end = f.to; p.hook(f.to); this.onEvent("bite", f.to); this.fx.puff(f.to, 0xd9c4a5, 6, 1.4); } else end = f.from.clone().lerp(f.to, f.t); } else if (p.move.at === "hook") end = p.move.to;
    this.rope.visible = this.claw.visible = !!end;
    if (end) { const d = new THREE.Vector3().subVectors(end, hand), L = d.length(); d.divideScalar(L); this.rope.position.copy(hand); this.rope.scale.y = L; this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); this.claw.position.copy(end); this.claw.quaternion.copy(this.rope.quaternion); }
  }
  /** Dots along the path the grenade in your hand would take. */
  private preview(p: Player) {
    this.dots.count = 0; if (!this.cooking) return;
    const { pos, vel } = this.aim(p), n = NADES[this.cooking.kind], m = new THREE.Matrix4(), q = new THREE.Quaternion(); let i = 0, t = this.cooking.t, hits = 0;
    for (let s = 0; s < 170 && i < ARC && t < n.fuse; s++) { const h = fly(this.world, pos, vel, 1 / 90); t += 1 / 90; if (h && (n.touch || ++hits > 1)) { this.dots.setMatrixAt(i++, m.compose(pos, q, new THREE.Vector3().setScalar(0.13))); break; } if (s % 6 === 5 && s > 6) this.dots.setMatrixAt(i++, m.compose(pos, q, new THREE.Vector3().setScalar(0.022 + 0.0045 * pos.distanceTo(p.pos)))); }
    this.dots.count = i; this.dots.instanceMatrix.needsUpdate = true;
  }
  canHook(p: Player) { return this.kind === "grapple" && this.tool.n > 0 && !!this.world.cast(p.eyePos(), p.dir(), HOOK_RANGE); }
}
