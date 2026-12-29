import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER, lit } from "../engine/lighting";
import type { Collision } from "../engine/world";
import type { Actor } from "./actor";
import type { Bot } from "./bots";
import type { Throw } from "./config";
import type { Fx } from "./fx";
import { dice } from "./panes";
import { HITBOX, type Joint, type Rig } from "./rig";

const STAINS = 180, BLOBS = 150, /** of each thing in the air at once */ FLYING = { potato: 5, paint: 44, firework: 5 }, MASH = 0xe8d795, SKIN = 0xa9793f;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), any = (s: number) => v(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * s), Z = v(0, 0, 1);
const tint = (g: THREE.BufferGeometry, hex: number) => { const c = new THREE.Color(hex), n = g.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };
/** A potato, lying along z. */
function tuber() { const g = new THREE.IcosahedronGeometry(1, 3), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.09 * (Math.sin(x * 2.3 + 1.3) * Math.cos(y * 2.9) + 0.6 * Math.sin(y * 4 + z * 2)); p.setXYZ(i, x * k * 0.05, y * k * 0.047, z * k * 0.078); } return tint(g, 0xb98848); }
/** A firework on its stick, nose at the origin and pointing along z. A bit fatter than the one on the gun, or it would be hard to follow. */
function rocket() {
  const tube = (r0: number, r1: number, z: number, long: number, hex: number) => tint(new THREE.CylinderGeometry(r1, r0, long, 14).rotateX(Math.PI / 2).translate(0, 0, z - long / 2), hex), out = [tube(0.03, 0.001, 0, 0.07, 0xffc42e)];
  for (let i = 0; i < 6; i++) out.push(tube(0.024, 0.024, -0.07 - i * 0.03, 0.03, i % 2 ? 0xf4efe2 : 0xd3222f)); out.push(tint(new THREE.BoxGeometry(0.009, 0.009, 0.62).translate(0.027, 0, -0.44), 0xc99a5e)); return mergeGeometries(out);
}
interface Flyer { mesh: THREE.Mesh; life: number }
interface Blob { b: Bot; life: number; p: Joint; q: Joint; along: number; /** out from the bone, seen from the body: right, up, ahead */ out: THREE.Vector3; size: number }

/** The mess silly guns make: what they throw, what it leaves on walls and on people, and what a firework does to the sky. Only a picture. What it does to anyone is in throws.ts. */
export class Mess {
  readonly group = new THREE.Group();
  private air: Record<Throw["what"], Flyer[]>; private turn = { potato: 0, paint: 0, firework: 0 }; private inks = new Map<number, THREE.MeshStandardMaterial>();
  private stains: THREE.InstancedMesh; private si = 0; private blobs: THREE.InstancedMesh; private worn: (Blob | null)[] = Array.from({ length: BLOBS }, () => null); private wi = 0;
  /** sparks still to come out of a burst */ private late: { t: number; p: THREE.Vector3; hex: number }[] = [];

  /** what a potato looks like, cold and hot */ private skin: THREE.Material; private hot: THREE.Material;

  constructor(private world: Collision, private fx: Fx) {
    const skin = (this.skin = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), "prop")); this.hot = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xff4a12, emissiveIntensity: 1.4 }), "prop");
    const shapes = { potato: tuber(), paint: new THREE.IcosahedronGeometry(0.034, 2), firework: rocket() };
    const many = (what: Throw["what"]) => Array.from({ length: FLYING[what] }, () => { const mesh = new THREE.Mesh(shapes[what], skin); mesh.visible = false; mesh.layers.enable(LAYER.dynShadow); this.group.add(mesh); return { mesh, life: 0 }; });
    this.air = { potato: many("potato"), paint: many("paint"), firework: many("firework") };
    // a wet middle with a ragged edge, and drops flung out past it. Where it is on the wall decides the shape, so no two match
    const wet = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), "prop", { extraFragment: `vec2 mq = vSpmObj.xy * 2.0; float mr = length( mq ), ma = atan( mq.y, mq.x );
      float rag = 0.62 + 0.09 * sin( ma * 5.0 ) + 0.07 * sin( ma * 9.0 + 2.0 ) + 0.2 * ( spmNoise( vSpmPos * 9.0 ) - 0.5 ); float pool = smoothstep( rag, rag - 0.05, mr ), flung = smoothstep( 0.66, 0.72, spmNoise( vSpmPos * 22.0 ) ) * smoothstep( 1.0, 0.85, mr );
      diffuseColor.rgb *= 0.82 + 0.28 * spmNoise( vSpmPos * 21.0 ); diffuseColor.a *= max( pool, flung );` });
    this.stains = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), wet, STAINS); this.blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), "prop", { extraFragment: "totalEmissiveRadiance += vColor.rgb * 0.3;" }), BLOBS);
    for (const m of [this.stains, this.blobs]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < m.count; i++) m.setColorAt(i, new THREE.Color(0xffffff)); this.group.add(m); }
    this.stains.renderOrder = 1; this.clear();
  }
  clear() { const none = new THREE.Matrix4().makeScale(0, 0, 0); for (const m of [this.stains, this.blobs]) { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, none); m.instanceMatrix.needsUpdate = true; } this.worn.fill(null); this.late = []; for (const f of Object.values(this.air).flat()) { f.life = 0; f.mesh.visible = false; } }
  private ink(hex: number) { let m = this.inks.get(hex); if (!m) this.inks.set(hex, (m = lit(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25, emissive: hex, emissiveIntensity: 0.35 }), "prop"))); return m; }

  /** A hot potato, only to be got ready before a fight, so the first one out doesn't stall it. */
  warm() { return new THREE.Mesh(this.air.potato[0]!.mesh.geometry, this.hot); }
  /** One of them to put in the air. It's gone as soon as nobody moves it. */
  fly(what: Throw["what"], ink: number, hot = false) {
    const pool = this.air[what], f = pool[(this.turn[what] = (this.turn[what] + 1) % pool.length)]!, from = v(), to = new THREE.Quaternion(), tumble = any(1).normalize(); let t = 0; if (what === "paint") f.mesh.material = this.ink(ink); if (what === "potato") f.mesh.material = hot ? this.hot : this.skin;
    return (p: THREE.Vector3, d: THREE.Vector3) => {
      f.life = 2; f.mesh.visible = true; f.mesh.position.copy(p); const first = t++ === 0;
      if (what === "potato") f.mesh.quaternion.copy(to.setFromAxisAngle(tumble, t * 0.19)).multiply(new THREE.Quaternion().setFromUnitVectors(Z, d)); else f.mesh.quaternion.setFromUnitVectors(Z, d);
      if (!first && what === "paint") this.fx.trail(from, p, ink, 0.035, 0.07, false, 0.9);
      if (!first && what === "potato") this.fx.trail(from, p, hot ? 0x4a4440 : 0xe6ddc6, hot ? 0.08 : 0.05, hot ? 0.6 : 0.3, true, hot ? 0.7 : 0.5);
      if (!first && hot) for (let i = 0; i < 3; i++) this.fx.emit({ pos: p, vel: any(1.2).addScaledVector(d, -2), color: i % 2 ? 0xffb45e : 0xff6a1c, life: 0.2 + Math.random() * 0.3, size: 0.018, glow: 9, drag: 2, grav: 5, stretch: 0.02 });
      if (what === "firework") { const tail = p.clone().addScaledVector(d, -0.26); for (let i = 0; i < 4; i++) this.fx.emit({ pos: tail, vel: any(1.1).addScaledVector(d, -4 - Math.random() * 5), color: i % 2 ? 0xffd890 : 0xff9a3c, life: 0.18 + Math.random() * 0.32, size: 0.02, glow: 8, drag: 2, grav: 4, stretch: 0.02 }); this.fx.emit({ pos: tail, vel: any(0.3), color: 0xd9d5cc, life: 0.9, size: 0.09, grow: 0.5, alpha: 0.28, drag: 3 }); this.fx.emit({ pos: tail, color: 0xffb050, life: 0.04, size: 0.05 + Math.min(0.3, t * 0.02), glow: 4 }); }
      from.copy(p);
    };
  }

  /** Paint or mash on a wall. It's kept smaller near an edge, so it doesn't hang over it. */
  stain(p: THREE.Vector3, n: THREE.Vector3, hex: number, size: number) {
    if (this.fx.loose(p)) return;
    const q = new THREE.Quaternion().setFromUnitVectors(Z, n).multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.random() * 6.28)), back = n.clone().negate(), flat = (s: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => { const h = this.world.cast(v(x! * s * 0.35, y! * s * 0.35, 0.1).applyQuaternion(q).add(p), back, 0.2); return !!h && Math.abs(h.distance - 0.1) < 0.03; });
    const fits = [1, 0.7, 0.45].find((k) => flat(size * k)) ?? 0.28; this.stains.setMatrixAt(this.si, new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.008 + (this.si % 7) * 0.0006), q, v().setScalar(size * fits))); this.stains.setColorAt(this.si, new THREE.Color(hex)); this.stains.instanceMatrix.needsUpdate = this.stains.instanceColor!.needsUpdate = true; this.si = (this.si + 1) % STAINS;
  }
  /** Drops thrown off whatever it hit. */
  private spray(p: THREE.Vector3, n: THREE.Vector3, hex: number, count: number, pace: number, size: number) { for (let i = 0; i < count; i++) this.fx.emit({ pos: p, vel: any(0.8 * pace).addScaledVector(n, pace * (0.4 + Math.random())), color: hex, life: 0.25 + Math.random() * 0.4, size: size * (0.5 + Math.random()), alpha: 1, drag: 1.5, grav: 13 }); }
  /** `on` is who it hit, or null for a wall. You can't see your own back, so on you it only sprays. */
  splat(p: THREE.Vector3, n: THREE.Vector3, hex: number, on: Actor | null) { this.spray(p, n, hex, 16, 2.6, 0.05); if (on) this.wear(on, p, hex, 0.1); else this.stain(p, n, hex, 0.5 + Math.random() * 0.16); }
  mash(p: THREE.Vector3, n: THREE.Vector3, on: Actor | null) {
    this.spray(p, n, MASH, 34, 4.2, 0.085); for (let i = 0; i < 9; i++) this.fx.bit(2, p, any(2.4).addScaledVector(n, 2 + Math.random() * 3), v().setScalar(0.014 + Math.random() * 0.026), 4); this.fx.puff(p, MASH, 5, 1.4, 0.2);
    if (on) for (const s of [0.1, 0.06, 0.05]) this.wear(on, p.clone().add(any(0.09)), s === 0.05 ? SKIN : MASH, s);
    // what doesn't stay on them ends up on the floor
    const under = on ? this.world.cast(p, v(0, -1, 0), 2.5) : null; if (!on) this.stain(p, n, MASH, 1.3); else if (under) this.stain(under.point, under.normal, MASH, 1.1);
  }
  /** Which way a body faces, standing or lying down. */
  private frame(r: Rig) { const j = r.j, up = v().subVectors(j.neck, j.pelvis).normalize(), side = v().subVectors(j.shR, j.shL); side.addScaledVector(up, -side.dot(up)).normalize(); return new THREE.Matrix4().makeBasis(side, up, v().crossVectors(up, side)); }
  /** Sticks to the nearest part of somebody and stays until they come back clean. */
  wear(who: Actor, p: THREE.Vector3, hex: number, size: number) {
    if (who.human) return; const b = who as Bot; let best = Infinity, at: Omit<Blob, "b" | "life" | "size"> | null = null; const line = new THREE.Line3(), c = v(), frame = this.frame(b.rig).transpose();
    for (const [a, z, r] of HITBOX) { line.set(b.rig.j[a], b.rig.j[z]); const along = line.closestPointToPointParameter(p, true); line.at(along, c); const off = v().subVectors(p, c), d = off.length() - r; if (d < best) { best = d; at = { p: a, q: z, along, out: off.setLength(r * (a === "neck" ? 1.02 : 0.94)).transformDirection(frame).multiplyScalar(r * (a === "neck" ? 1.02 : 0.94)) }; } }
    if (!at) return; this.worn[this.wi] = { ...at, b, life: b.life, size }; this.blobs.setColorAt(this.wi, new THREE.Color(hex)); this.blobs.instanceColor!.needsUpdate = true; this.wi = (this.wi + 1) % BLOBS;
  }

  /** What comes out of the barrel with it. */
  cough(what: Throw["what"], p: THREE.Vector3, d: THREE.Vector3) {
    if (what === "potato") for (let i = 0; i < 6; i++) this.fx.emit({ pos: p.clone().addScaledVector(d, i * 0.05), vel: any(0.4).addScaledVector(d, 3), color: i % 2 ? 0x86b4ff : 0xffa14a, life: 0.07 + Math.random() * 0.06, size: 0.13, glow: 4, grow: 0.8 });
    if (what === "firework") for (let i = 0; i < 24; i++) this.fx.emit({ pos: p, vel: any(2.2).addScaledVector(d, -1 + Math.random() * 4), color: i % 2 ? 0xffd890 : 0xff9a3c, life: 0.12 + Math.random() * 0.25, size: 0.008, glow: 8, drag: 3, grav: 6, stretch: 0.02 });
    const n = what === "paint" ? 3 : 14; for (let i = 0; i < n; i++) this.fx.emit({ pos: p, vel: any(0.5).addScaledVector(d, 1 + Math.random() * (what === "potato" ? 7 : 2.5)), color: 0xdcd8d0, life: 0.4 + Math.random() * 0.7, size: 0.08, grow: 0.8, alpha: 0.24, drag: 4, grav: -0.3 });
  }

  /** Three colours of sparks in a ball, a crackle after it and a light on everything around. */
  burst(at: THREE.Vector3, n: THREE.Vector3, hex: number) {
    // a step off whatever it hit, or the wall would cut the flash in half
    const p = at.clone().addScaledVector(n, 0.7), inks = [hex, 0xffffff, 0xffc94a];
    for (let i = 0; i < 260; i++) { const d = v().randomDirection(); this.fx.emit({ pos: p, vel: d.multiplyScalar(i % 3 ? 11 + Math.random() * 3.5 : 5 + Math.random() * 3), color: inks[i % 3 === 2 ? 0 : i % 7 ? (i % 2 ? 0 : 2) : 1]!, life: 0.7 + Math.random() * 0.8, size: 0.05, glow: 9, drag: 2.1, grav: 2.4, stretch: 0.045 }); }
    this.fx.fireball(p, 0.4, dice(2, 0, at));
    this.fx.emit({ pos: p, color: hex, life: 0.2, size: 1, glow: 3, grow: 5 }); this.fx.emit({ pos: p, color: 0xffffff, life: 0.1, size: 0.6, glow: 9 }); this.fx.light(p, 190);
    for (let i = 0; i < 26; i++) this.late.push({ t: 0.3 + Math.random() * 0.75, p: p.clone().add(v().randomDirection().multiplyScalar(2 + Math.random() * 2.6)), hex: inks[i % 3]! });
  }
  /** Glitter coming off somebody a firework caught. */
  glitter(b: Bot, hex: number, dt: number) { const j = b.rig.j; for (let i = Math.floor(dt * 70 + Math.random()); i > 0; i--) { const [p, q, r] = HITBOX[Math.floor(Math.random() * HITBOX.length)]!; this.fx.emit({ pos: v().lerpVectors(j[p], j[q], Math.random()).add(v().randomDirection().multiplyScalar(r * 1.35)), vel: any(0.3).add(v(0, -0.25, 0)), color: Math.random() < 0.45 ? 0xfff2c0 : hex, life: 0.2 + Math.random() * 0.45, size: 0.05 + Math.random() * 0.05, glow: 9, grav: 1 }); } }

  update(dt: number) {
    for (const f of Object.values(this.air).flat()) if (f.life > 0 && --f.life <= 0) f.mesh.visible = false;
    this.late = this.late.filter((s) => { if ((s.t -= dt) > 0) return true; for (let i = 0; i < 5; i++) this.fx.emit({ pos: s.p, vel: any(2.6), color: i ? s.hex : 0xffffff, life: 0.08 + Math.random() * 0.14, size: 0.03, glow: 11, drag: 3, stretch: 0.02 }); return false; });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = v(), out = v(), frames = new Map<Bot, THREE.Matrix4>(); let moved = false;
    this.worn.forEach((w, i) => {
      if (!w) return; moved = true; if (w.b.life !== w.life || !w.b.rig.root.visible) { this.worn[i] = null; this.blobs.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
      let f = frames.get(w.b); if (!f) frames.set(w.b, (f = this.frame(w.b.rig))); out.copy(w.out).applyMatrix4(f); at.lerpVectors(w.b.rig.j[w.p], w.b.rig.j[w.q], w.along).add(out); this.blobs.setMatrixAt(i, m.compose(at, q.setFromUnitVectors(Z, out.normalize()), v(w.size, w.size * 0.85, w.size * 0.42)));
    });
    if (moved) this.blobs.instanceMatrix.needsUpdate = true;
  }
}
