import * as THREE from "three";
import type { Collision } from "../engine/world";
import { MAX_SMOKE, ROOM, type Pipeline } from "../engine/pipeline";
import { step } from "./lob";
import { LAYER, lit } from "../engine/lighting";
import type { Fx } from "./fx";
import type { Player, Route } from "./player";
import { characterOf, HOOK_RANGE } from "./characters";
import { DRINK, NADE_GAP, NADES, PACKS, type NadeId, type Tool } from "./config";
import { loadGear } from "./models";
import { FADE, PULL, over, type Trip } from "./passage";
import type { Shade } from "./shade";
import { Smoke } from "./smoke";
import { Ice, growing, shatter, type Body } from "./ice";
import { WALL, Walls, plan, spot, type Plan, type Wall } from "./wall";

interface Can { kind: NadeId; mesh: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3; /** seconds since the pin came out */ t: number; cooked: number; landed: boolean; n: number; /** set on a grenade somebody else threw */ key: string | null }
/** How far away Skip can put the orb, in metres. */
const REACH = 30;
/** Looking this near to where your rope already is, in metres, isn't asking for another. */
const SAME = 5;
/** Where in getting a can down, as a share of it, each sound is heard. */
export const SIP: [at: number, e: "crack" | "gulp"][] = [[0.26, "crack"], [0.46, "gulp"], [0.64, "gulp"], [0.82, "gulp"]];
const ARC = 26, AMBER = new THREE.Color(0xffc94a).multiplyScalar(2.2);


/** A refilling pocket: `n` charges, one back every `every` seconds. */
export class Pocket { t = 0; n: number; constructor(readonly max: number, readonly every: number) { this.n = max; } tick(dt: number) { if (this.n >= this.max) { this.t = 0; return; } this.t += dt; if (this.t >= this.every) { this.t = 0; this.n++; } } /** `s` seconds off the wait */ feed(s: number) { if (this.n < this.max) this.tick(s); } use() { if (this.n <= 0) return false; this.n--; return true; } get fill() { return this.t / this.every; } }

const LINE = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** The grapple's rope, from a hand to whatever it bit. */
export class Rope {
  readonly group = new THREE.Group(); private rope: THREE.Mesh; private claw: THREE.Mesh;
  constructor() { const steel = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, metalness: 0.7, roughness: 0.45 }), "prop"); this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), steel); this.claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), steel); this.rope.frustumCulled = this.claw.frustumCulled = false; this.rope.visible = this.claw.visible = false; this.group.add(this.rope, this.claw); }
  put(hand: THREE.Vector3, end: THREE.Vector3 | null) {
    this.rope.visible = this.claw.visible = !!end; if (!end) return; const d = LINE.subVectors(end, hand), L = d.length(); d.divideScalar(L); this.rope.position.copy(hand); this.rope.scale.y = L; this.rope.quaternion.setFromUnitVectors(UP, d); this.claw.position.copy(end); this.claw.quaternion.copy(this.rope.quaternion);
  }
}
/** What you're in the middle of choosing: somewhere to step to, or already on the way there, or where a wall goes. `way` and `plan` are null while there's nowhere for it. */
export type Mark = { to: "step"; going: boolean; t: number; way: Route | null } | { to: "wall"; plan: Plan | null };

export class Gadgets {
  readonly pockets: Record<NadeId | "drink", Pocket>;
  /** seconds into getting a can down, with both hands on it, or null */
  sipping: number | null = null;
  /** seconds of buzz left, once it's down */
  buzz = 0;
  /** the grenade in your hand with its pin out */
  cooking: { kind: NadeId; t: number } | null = null;
  mark: Mark | null = null;
  /** your trip through the dark, from the moment you go until the last of it has blown away */ trip: Trip | null = null;
  /** whose power it is */ kind: Tool = "none"; tool = new Pocket(0, 1); /** seconds left of a power that runs for a while */ running = 0; private charges = new Map<Tool, Pocket>(); /** how many times as fast charges come back */ quick = 1;
  /** in the air or lying about */ cans: Can[] = []; /** where your rope ends, while it's out */ end: THREE.Vector3 | null = null; private smoke: Smoke; private thrown = 0; /** seconds since the last one left your hand */ private since = Infinity;
  private dots: THREE.InstancedMesh; private rope = new Rope();
  /** where you'd step out */ private spot = new THREE.Vector3(); private glow = new THREE.Color(); /** there's somewhere to step out */ private shown = false;
  readonly walls: Walls; private ice = new Ice(); private raised = 0; /** seconds since you last called one up */ hauled = 9; /** who you are in a live game, so everyone calls your walls the same thing */ id = 0;
  /** the side of whoever raised the wall called `key`, yours being 0: theirs see and shoot through it. Alone, every wall is yours */ side: (key: string) => number | undefined = () => 0; /** who else is about, to show through frosted ice */ bodies: () => Iterable<Body> = () => [];
  private flying: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  /** you stepped through the dark, from here */ onStep: (from: THREE.Vector3) => void = () => {};
  onBlast: (kind: NadeId, at: THREE.Vector3, cooked: number) => void = () => {};
  onEvent: (e: "crack" | "gulp" | "pin" | "throw" | "bounce" | "splash" | "land" | "pop" | "shoot" | "bite" | "miss" | "blink" | "mark" | "fade" | "through" | "wall" | "pulse" | "empty", at: THREE.Vector3) => void = () => {};
  /** your own throws, for telling others */ onThrow: (n: number, kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3) => void = () => {}; onBurst: (n: number, kind: NadeId, at: THREE.Vector3, cooked: number) => void = () => {};
  /** a wall of your own went up */ onWall: (n: number, at: THREE.Vector3, yaw: number) => void = () => {}; /** a part of anybody's wall is gone, shot down or not */ onBroke: (key: string, i: number, at: THREE.Vector3, shot: boolean) => void = () => {};
  readonly group = new THREE.Group();
  constructor(private world: Collision, pipe: Pipeline, private fx: Fx, kind: Tool, /** what there is to see of a teleport, where there's anybody to see it */ private shade: Shade | null = null) {
    this.group.add(this.rope.group);
    this.pockets = Object.fromEntries(Object.values(PACKS).map((n) => [n.id, new Pocket(n.carry, n.refill)])) as Record<NadeId | "drink", Pocket>;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: AMBER }), ARC); this.dots.frustumCulled = false; this.dots.count = 0; this.group.add(this.dots);
    if (shade) { shade.world = world; this.group.add(shade.group); }
    this.walls = new Walls(world, (w, i, was, why) => { shatter(this.fx, was, why === "shot"); this.onBroke(w.key, i, new THREE.Vector3(was.x, was.y + was.tall / 2, was.z), why === "shot"); }, (key) => this.side(key)); this.group.add(this.ice.group);
    this.smoke = new Smoke(world, pipe.smoke.slice(0, MAX_SMOKE), pipe.room.subarray(0, MAX_SMOKE * ROOM)); this.become(kind);
  }
  /** Gives you another character's power. What's already in the air stays there, and each character's charges are kept, so changing back and forth is no way to refill them. */
  become(kind: Tool) {
    const who = characterOf(kind); this.kind = kind; this.tool = this.charges.get(kind) ?? new Pocket(who.carry, who.refill); this.charges.set(kind, this.tool);
    this.glow.set(who.visor).multiplyScalar(1.7);
  }
  /** A life ended, and whatever its hands were in the middle of ends with it. A trip you hadn't finished lets go of you by itself. */
  rest() { this.cooking = this.mark = this.flying = this.sipping = null; this.running = this.buzz = 0; this.shown = false; }
  /** Nobody's playing any more, so nothing is left hanging in the air. */
  still() { this.rest(); this.trip = null; this.shade?.off(); this.walls.clear(); }
  /** Pull the pin. The fuse is running from here on. */
  pull(kind: NadeId, p: Player) { if (this.busy || this.since < NADE_GAP) return false; if (!this.pockets[kind].use()) { this.onEvent("empty", p.pos); return false; } this.cooking = { kind, t: 0 }; this.onEvent("pin", p.pos); return true; }
  /** Crack a can open and get it down. It does nothing to anybody, and your hands are full until it's gone. */
  drink(p: Player) { if (this.busy || this.buzz > 0 || !this.pockets.drink.use()) { this.onEvent("empty", p.pos); return false; } this.sipping = 0; return true; }
  /** 0 to 1: how far into the buzz you are. It builds up as the can goes down and wears off before the end, so nothing snaps. */
  get rush() { const e = DRINK.ease; return THREE.MathUtils.smoothstep(Math.min((DRINK.lasts - this.buzz) / e, this.buzz / e, 1), 0, 1); }
  /** How much wider the picture is, as a multiple on the tangent of half the angle. */
  get wide() { return 1 + (DRINK.view - 1) * this.rush; }
  private aim(p: Player) { const d = p.dir(); return { pos: p.eyePos().addScaledVector(d, 0.35).add(new THREE.Vector3(-Math.cos(p.yaw) * 0.2, -0.08, Math.sin(p.yaw) * 0.2)), vel: d.multiplyScalar(20).add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(p.vel, 0.6) }; }
  /** Let go. `drop` lets it fall at your feet instead, which is what happens if you die holding one. */
  toss(p: Player, drop = false) {
    const c = this.cooking; if (!c) return; this.cooking = null;
    const { pos, vel } = this.aim(p); if (drop) vel.set(0, 1, 0);
    this.onThrow(this.spawnCan(c.kind, pos, vel, c.t), c.kind, pos, vel); if (!drop) { this.onEvent("throw", p.pos); this.since = 0; }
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
  get busy() { return !!this.cooking || !!this.mark || this.sipping !== null; }
  /** On the way to a spot, with no hands for anything else. */
  get going() { return this.mark?.to === "step" && this.mark.going; }
  /** Go to the marked spot, or put the wall up where it's marked. */
  go(p: Player) {
    const m = this.mark; if (!m || this.going) return;
    if (m.to === "wall") { this.mark = null; if (!m.plan || !this.tool.use()) { this.onEvent("miss", p.pos); return; } this.running = WALL.life; this.hauled = 0; const n = ++this.raised; this.wall(m.plan.at, m.plan.yaw, `${this.id}:${n}`); this.onWall(n, m.plan.at, m.plan.yaw); return; }
    if (!m.way || !this.tool.use()) { this.onEvent("miss", p.pos); return; }
    m.going = true; m.t = 0; this.trip = { s: 0, from: p.pos.clone(), to: m.way.to.clone(), cut: null }; for (const i of [0, 1] as const) this.stand(i, p); this.onEvent("fade", p.pos);
  }
  private stand(i: 0 | 1, p: Player) { this.shade?.stand(i, { dt: Infinity, pos: i ? this.trip!.to : this.trip!.from, yaw: p.yaw, pitch: THREE.MathUtils.clamp(p.pitch, -0.6, 0.6), vel: new THREE.Vector3(), crouch: THREE.MathUtils.clamp((1.78 - p.bodyHeight) / 0.78, 0, 1), aim: 0.35, recoil: 0, air: 0, flinch: 0 }); }
  /** Anybody's wall goes up, yours included. `age` and `gone` are for one that was standing before you got here. */
  wall(at: THREE.Vector3, yaw: number, key: string, age = 0, gone = 0): Wall | null { const w = this.walls.raise(key, at, yaw, age, gone); if (!w || age) return w; this.onEvent("wall", at); return w; }
  private stepping(dt: number, p: Player) {
    const m = this.mark?.to === "step" ? this.mark : null, shown = this.shown; this.shown = !!m?.way; if (this.mark?.to === "wall") { const at = spot(this.world, p.eyePos(), p.dir()); this.mark.plan = at && plan(this.world.bare, at, Math.round(p.yaw * 1000) / 1000); }
    if (m) {
      const was = m.t; m.t += dt; if (m.going && was < PULL && m.t >= PULL) this.onEvent("through", p.pos); if (!m.going) m.way = p.point(REACH); this.shown = !!m.way;
      if (m.way) this.spot.lerp(m.way.to.clone().setY(m.way.to.y + 0.03), shown ? 1 - Math.exp(-30 * dt) : 1);
      if (m.going && m.t >= FADE) { this.mark = null; this.shown = false; const from = p.stepTo(m.way!.to); this.onEvent("blink", p.pos); this.onStep(from); }
    }
    const t = this.trip; if (t) {
      if (t.cut !== null) t.cut += dt; else if (m?.going) { t.s = m.t; if (this.mark) { t.from.copy(p.pos); this.stand(0, p); } } else if (t.s < FADE) t.cut = 0; else t.s += dt;
      if (over(t)) this.trip = null;
    }
    const s = this.shade; if (!s) return;
    if (this.trip) s.trip(this.trip, true, this.trip.to.distanceTo(p.pos)); else s.off(); if (this.shown && !m?.going) s.mark(this.spot, this.spot.distanceTo(p.pos));
  }
  /** what a hook can bite besides the map: where, and what carries that place about */ grips: ((o: THREE.Vector3, d: THREE.Vector3, far: number) => { point: THREE.Vector3; on: number; carry(out: THREE.Vector3): void } | null) | null = null;
  /** who the hook in flight or in use is stuck in, and what moves its end with them */ held: { to: THREE.Vector3; on: number; carry(out: THREE.Vector3): void } | null = null;
  useTool(p: Player) {
    if (this.kind === "grapple") {
      if (this.flying) return;
      // on a rope already, the next one takes over when it bites. With nothing new to hook, you just let go
      const o = p.eyePos(), wall = this.world.cast(o, p.dir(), HOOK_RANGE), body = this.grips?.(o, p.dir(), wall?.distance ?? HOOK_RANGE), hit = body ? { point: body.point, normal: p.dir().negate() } : wall, m = p.move;
      if (m.at === "hook" && (!hit || !this.tool.n || hit.point.distanceTo(m.to) < SAME)) { p.releaseHook(true); return; }
      if (!hit) { this.onEvent("miss", p.pos); return; }
      if (!this.tool.use()) { this.onEvent("empty", p.pos); return; }
      this.flying = { t: 0, from: o.clone(), to: hit.point.clone().addScaledVector(hit.normal, 0.05) }; this.held = body ? { to: this.flying.to, on: body.on, carry: body.carry } : null; this.onEvent("shoot", p.pos);
    } else if (this.kind === "blink" || this.kind === "wall") {
      if (this.going || this.cooking) return; if (this.mark) { this.mark = null; return; }
      if (!this.tool.n) { this.onEvent("empty", p.pos); return; } this.mark = this.kind === "wall" ? { to: "wall", plan: null } : { to: "step", going: false, t: 0, way: null }; this.onEvent("mark", p.pos);
    } else if (this.kind !== "none") {
      if (this.running > 0 || !this.tool.use()) { this.onEvent("empty", p.pos); return; }
      this.running = characterOf(this.kind).lasts ?? 0; this.onEvent(this.kind, p.pos);
    }
  }
  /** True when a cloud sits on the line between two points. */
  blocks(a: THREE.Vector3, b: THREE.Vector3) { return this.smoke.blocks(a, b); }
  /** Somebody else's grenade. It flies here, but only goes off when they say so. */
  foreign(key: string, kind: NadeId, pos: THREE.Vector3, vel: THREE.Vector3) { this.spawnCan(kind, pos, vel, 0, key); }
  foreignBurst(key: string, kind: NadeId, at: THREE.Vector3) { this.cans = this.cans.filter((c) => { if (c.key !== key) return true; this.group.remove(c.mesh); return false; }); if (kind === "smoke") this.cloud(at); }
  cloud(at: THREE.Vector3, age = 0) { const c = this.smoke.add(at, age); if (!age) { this.fx.puff(c, 0xe8e8ea, 24, 5, 1); this.onEvent("pop", c); } }
  update(dt: number, p: Player, hand: THREE.Vector3) {
    for (const k of Object.values(this.pockets)) k.tick(dt * this.quick); this.since += dt; this.hauled += dt; this.running = Math.max(0, this.running - dt); // Reel gets a burst of swings, not a life in the air, so hooks wait for the ground
    for (const c of this.charges.values()) if (c !== this.tool || (!this.running && (this.kind !== "grapple" || p.grounded))) c.tick(dt * this.quick);
    if (this.sipping !== null) { const was = this.sipping / DRINK.sip; this.sipping += dt; const now = this.sipping / DRINK.sip; for (const [at, e] of SIP) if (was < at && now >= at) this.onEvent(e, p.pos); if (now >= 1) { this.sipping = null; this.buzz = DRINK.lasts; } }
    this.buzz = Math.max(0, this.buzz - dt); p.haste = 1 + (DRINK.speed - 1) * this.rush; p.agile = 1 + (DRINK.agile - 1) * this.rush;
    if (this.cooking) { this.cooking.t += dt; if (this.cooking.t >= NADES[this.cooking.kind].fuse) { const c = this.cooking; this.cooking = null; this.burst(c.kind, this.aim(p).pos, c.t); } }
    this.stepping(dt, p); this.preview(p);
    this.cans = this.cans.filter((c) => {
      const n = NADES[c.kind], steps = Math.max(1, Math.ceil(dt * 90)); let done = false;
      const was = c.mesh.position.clone();
      for (let i = 0; i < steps && !done; i++) {
        const h = step(this.world, c.mesh.position, c.vel, dt / steps); c.t += dt / steps; done = c.t >= n.fuse && !c.key;
        if (!h) continue;
        if (c.key && n.touch) c.vel.set(0, 0, 0); c.spin.multiplyScalar(c.vel.lengthSq() ? 0.6 : 0); if (h.into > 1.5) this.onEvent("bounce", c.mesh.position);
        if (c.key) continue; if (n.touch && (c.kind !== "smoke" || h.normal.y > 0.6)) done = true; else if (!c.landed) { c.landed = true; if (n.damage) this.onEvent("land", c.mesh.position); }
      }
      const wet = this.fx.water?.enters(was, c.mesh.position); if (wet) { c.vel.multiplyScalar(0.35); this.fx.splash(wet, 0.7, 0.6); this.onEvent("splash", wet); }
      c.mesh.rotation.x += dt * c.spin.x; c.mesh.rotation.z += dt * c.spin.z;
      if (!done && c.t < 12) return true; this.group.remove(c.mesh); if (!c.key) this.burst(c.kind, c.mesh.position, c.cooked, c.n); return false;
    });
    this.smoke.update(dt); this.walls.update(dt); for (const w of this.walls.list) growing(this.fx, w.parts, w.t - dt, w.t); this.ice.draw(this.walls.list, this.mark?.to === "wall" ? this.mark.plan : null, this.glow, { team: 0, eye: p.eyePos(), bodies: this.bodies() });
    let end: THREE.Vector3 | null = null; if (this.held) { if (this.flying?.to === this.held.to || (p.move.at === "hook" && p.move.to === this.held.to)) this.held.carry(this.held.to); else this.held = null; }
    if (this.flying) { const f = this.flying, D = f.from.distanceTo(f.to); f.t += (dt * 130) / D; if (f.t >= 1) { this.flying = null; end = f.to; p.hook(f.to, this.held?.to === f.to); this.onEvent("bite", f.to); this.fx.puff(f.to, 0xd9c4a5, 6, 1.4); } else end = f.from.clone().lerp(f.to, f.t); } else if (p.move.at === "hook") end = p.move.to;
    this.end = end; this.rope.put(hand, end);
  }
  /** Where you're about to step out, while you choose. */
  get goal() { const m = this.mark; return m?.to === "wall" ? m.plan?.at ?? null : this.shown ? this.spot : null; }
  /** Dots along the path the grenade in your hand would take. */
  private preview(p: Player) {
    this.dots.count = 0; const on = this.mark?.to === "step" ? this.mark : null, way = on?.way; (this.dots.material as THREE.MeshBasicMaterial).color.copy(way ? this.glow : AMBER);
    if (on && way) {
      // the orb's line hangs from where you're looking to where you'd land
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), last = way.path.length - 1, every = Math.max(1, Math.ceil(last / (ARC - 2))); let i = 0;
      for (let n = 0; n <= last && i < ARC; n += every) { const at = way.path[n]!; this.dots.setMatrixAt(i++, m.compose(at, q, new THREE.Vector3().setScalar((0.02 + 0.004 * at.distanceTo(p.pos)) * (on.going ? Math.max(0, 1 - on.t / 0.14) : 1)))); }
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
  reward() { this.tool.feed(characterOf(this.kind).perKill); }
  canHook(p: Player) { return this.kind === "grapple" && this.tool.n > 0 && (!!this.grips?.(p.eyePos(), p.dir(), HOOK_RANGE) || !!this.world.cast(p.eyePos(), p.dir(), HOOK_RANGE)); }
}
