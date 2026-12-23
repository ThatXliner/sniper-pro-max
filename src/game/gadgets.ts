import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Pipeline } from "../engine/pipeline";
import { LAYER, lit } from "../engine/lighting";
import type { Fx } from "./fx";
import type { Player } from "./player";
import type { Tool } from "./config";

interface Can { mesh: THREE.Mesh; vel: THREE.Vector3; t: number; live: boolean }
interface Cloud { at: THREE.Vector3; t: number; slot: number }
const LIFE = 13, RADIUS = 4.4, HOOK_RANGE = 48;

/** A refilling pocket: `n` charges, one back every `every` seconds. */
export class Pocket { t = 0; n: number; constructor(readonly max: number, readonly every: number) { this.n = max; } tick(dt: number) { if (this.n >= this.max) { this.t = 0; return; } this.t += dt; if (this.t >= this.every) { this.t = 0; this.n++; } } use() { if (this.n <= 0) return false; this.n--; return true; } get fill() { return this.t / this.every; } }

export class Gadgets {
  readonly smokes = new Pocket(2, 12);
  tool: Pocket;
  private cans: Can[] = []; private clouds: Cloud[] = []; private slot = 0;
  private rope: THREE.Mesh; private claw: THREE.Mesh;
  private flying: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  onEvent: (e: "throw" | "pop" | "shoot" | "bite" | "miss" | "blink" | "empty", at: THREE.Vector3) => void = () => {};
  readonly group = new THREE.Group();
  constructor(private world: Collision, private pipe: Pipeline, private fx: Fx, readonly kind: Tool) {
    this.tool = kind === "blink" ? new Pocket(2, 5) : new Pocket(1, 3.2);
    const steel = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, metalness: 0.7, roughness: 0.45 }), "prop");
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), steel); this.claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), steel);
    this.rope.frustumCulled = this.claw.frustumCulled = false; this.rope.visible = this.claw.visible = false; this.group.add(this.rope, this.claw);
    const body = lit(new THREE.MeshStandardMaterial({ color: 0x5b6a5f, metalness: 0.4, roughness: 0.5 }), "prop");
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.09, 4, 12), body); m.visible = false; m.layers.enable(LAYER.dynShadow); this.group.add(m); this.cans.push({ mesh: m, vel: new THREE.Vector3(), t: 0, live: false }); }
    this.pipe.smoke.forEach((s) => (s.w = 0));
  }
  throwSmoke(p: Player) {
    if (!this.smokes.use()) { this.onEvent("empty", p.pos); return; }
    const c = this.cans.find((x) => !x.live) ?? this.cans[0]!, d = p.dir();
    c.mesh.position.copy(p.eyePos()).addScaledVector(d, 0.4); c.vel.copy(d).multiplyScalar(19).add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(p.vel, 0.6); c.t = 0; c.live = true; c.mesh.visible = true; this.onEvent("throw", p.pos);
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
    const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-3) return false; d.divideScalar(L);
    return this.clouds.some((c) => { const s = this.pipe.smoke[c.slot]!; if (s.w < 1.2) return false; const q = new THREE.Vector3(s.x, s.y, s.z), t = THREE.MathUtils.clamp(q.clone().sub(a).dot(d), 0, L); return a.clone().addScaledVector(d, t).distanceTo(q) < s.w * 0.72; });
  }
  update(dt: number, p: Player, hand: THREE.Vector3) {
    this.smokes.tick(dt); if (p.move.at !== "hook") this.tool.tick(dt);
    for (const c of this.cans) {
      if (!c.live) continue; c.t += dt; c.vel.y -= 16 * dt; const L = c.vel.length() * dt, h = L > 1e-5 ? this.world.cast(c.mesh.position, c.vel.clone().normalize(), L + 0.04) : null;
      if (h) { c.mesh.position.copy(h.point).addScaledVector(h.normal, 0.05); c.vel.addScaledVector(h.normal, -1.35 * c.vel.dot(h.normal)).multiplyScalar(0.55); } else c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += dt * 9; c.mesh.rotation.z += dt * 5;
      if ((h && h.normal.y > 0.6) || c.t > 1.6) { c.live = false; c.mesh.visible = false; const at = c.mesh.position.clone(); at.y += 1.5; this.clouds.push({ at, t: 0, slot: this.slot }); this.slot = (this.slot + 1) % this.pipe.smoke.length; this.fx.puff(at, 0xe8e8ea, 24, 5, 1); this.onEvent("pop", at); }
    }
    this.clouds = this.clouds.filter((c) => { c.t += dt; const g = 1 - Math.exp(-c.t * 3.2), out = THREE.MathUtils.smoothstep(c.t, LIFE - 3, LIFE); this.pipe.smoke[c.slot]!.set(c.at.x, c.at.y + c.t * 0.03, c.at.z, RADIUS * g * (1 - out)); if (c.t < LIFE) return true; this.pipe.smoke[c.slot]!.w = 0; return false; });
    let end: THREE.Vector3 | null = null;
    if (this.flying) { const f = this.flying, D = f.from.distanceTo(f.to); f.t += (dt * 130) / D; if (f.t >= 1) { this.flying = null; end = f.to; p.hook(f.to); this.onEvent("bite", f.to); this.fx.puff(f.to, 0xd9c4a5, 6, 1.4); } else end = f.from.clone().lerp(f.to, f.t); } else if (p.move.at === "hook") end = p.move.to;
    this.rope.visible = this.claw.visible = !!end;
    if (end) { const d = new THREE.Vector3().subVectors(end, hand), L = d.length(); d.divideScalar(L); this.rope.position.copy(hand); this.rope.scale.y = L; this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); this.claw.position.copy(end); this.claw.quaternion.copy(this.rope.quaternion); }
  }
  canHook(p: Player) { return this.kind === "grapple" && this.tool.n > 0 && !!this.world.cast(p.eyePos(), p.dir(), HOOK_RANGE); }
}
