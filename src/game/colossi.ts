import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER, lit } from "../engine/lighting";
import { surfaceMap, type Collision } from "../engine/world";
import type { PlayOpts } from "../engine/audio";
import type { Bot } from "./bots";
import type { Fx } from "./fx";
import { along, standOf, type Act, type Fall } from "./giants";
import { handOf, hang, piecesOf } from "./models";
import type { Breed } from "./zombies";

type V3 = [number, number, number];
const dice = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** A lump of masonry with its corners knocked about. */
function slab(at: V3, size: V3, turn: V3, seed: number) {
  const g = new THREE.BoxGeometry(...size, 3, 3, 2).toNonIndexed(), p = g.getAttribute("position"), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.round(v.x * 997) * 31 + Math.round(v.y * 991) * 17 + Math.round(v.z * 983) + seed, edge = Math.abs(v.x / size[0]) + Math.abs(v.y / size[1]) + Math.abs(v.z / size[2]); v.multiplyScalar(1 - Math.max(0, edge - 0.9) * 0.5 - 0.12 * dice(k)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
}
/** Something long and round from `a` to `b`, broken off to a point at the far end. */
function spar(a: V3, b: V3, r: number, tip = r * 0.35, sides = 7) {
  const from = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(from), L = d.length(); return new THREE.CylinderGeometry(tip, r, L, sides, 1).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a).toNonIndexed();
}
const ring = (at: V3, r: number, thick: number, turn: V3, roll = 0) => new THREE.TorusGeometry(r, thick, 5, 14).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll)), new THREE.Vector3(1, 1, 1))).toNonIndexed();
type Stuff = "stone" | "wood" | "iron";
/** What has grown into a giant from the walls it has walked through, by the bone it's stuck to: on a body as it was modelled. */
const WRECK: Record<string, Partial<Record<Stuff, () => THREE.BufferGeometry[]>>> = {
  chest: {
    stone: () => [slab([-0.23, 1.53, 0.05], [0.22, 0.12, 0.25], [0.2, 0.3, 0.35], 1), slab([0.24, 1.52, 0.06], [0.2, 0.14, 0.22], [0.1, -0.4, -0.4], 2), slab([0.05, 1.5, 0.25], [0.24, 0.2, 0.1], [0.5, 0.2, 0.15], 3), slab([-0.13, 1.33, 0.27], [0.2, 0.22, 0.09], [0.1, 0.35, -0.2], 4), slab([0.14, 1.26, 0.25], [0.18, 0.18, 0.08], [-0.1, -0.3, 0.3], 5)],
    wood: () => [spar([-0.1, 1.38, 0.16], [-0.3, 1.86, 0.42], 0.026), spar([0.08, 1.4, 0.16], [0.17, 1.95, 0.46], 0.03), spar([0.17, 1.3, 0.16], [0.44, 1.62, 0.5], 0.022), spar([-0.17, 1.26, 0.16], [-0.38, 1.44, 0.52], 0.024), spar([-0.02, 1.24, 0.18], [-0.04, 1.48, 0.62], 0.02)],
    iron: () => [ring([0, 1.47, 0.02], 0.2, 0.017, [1.25, 0, 0]), ring([-0.22, 1.66, 0.31], 0.045, 0.011, [0.7, 0.4, 0]), ring([0.13, 1.7, 0.33], 0.05, 0.011, [0.7, -0.2, 0])],
  },
  head: { stone: () => [slab([0, 1.775, 0.02], [0.17, 0.05, 0.18], [0.1, 0.1, 0.05], 8)], wood: () => [spar([-0.07, 1.74, 0], [-0.2, 1.9, -0.06], 0.024, 0.004), spar([0.07, 1.74, 0], [0.19, 1.87, -0.09], 0.026, 0.004), spar([-0.03, 1.77, 0.03], [-0.07, 1.93, 0.05], 0.018, 0.004)] },
};
for (const [s, k] of [["L", -1], ["R", 1]] as const) {
  WRECK[`foreArm${s}`] = { iron: () => [0.42, 0.5].map((x) => ring([k * x, 1.6 - x, 0], 0.1, 0.011, [0, Math.PI / 2, 0], k * -Math.PI / 4)), stone: () => [slab([k * 0.53, 1.21, 0.0], [0.17, 0.07, 0.14], [0, 0, k * -0.8], 11 + k)], wood: () => [spar([k * 0.48, 1.18, 0.04], [k * 0.55, 1.36, 0.14], 0.018, 0.003)] };
  WRECK[`shin${s}`] = { stone: () => [slab([k * 0.13, 0.28, -0.085], [0.13, 0.2, 0.06], [0.05, 0, 0.1 * k], 21 + k), slab([k * 0.2, 0.36, 0.02], [0.06, 0.16, 0.13], [0, 0, 0], 23 + k)] };
}
const WRIST = 0.55, SLOPE = Math.SQRT1_2;
/** Four fingers and a thumb with nails like stakes, spread to take hold or closed round something, on a hand as it was modelled: at the end of an arm held out and down. */
function fingers(k: 1 | -1, shut: boolean) {
  const at = (along: number, into: number, z: number): V3 => [k * (WRIST + (along - into) * SLOPE), 1.05 - (along + into) * SLOPE, z], out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.042, fan = shut ? 0 : (i - 1.5) * 0.018, long = [0.85, 1, 1, 0.8][i]!, a = at(0.085, 0.0, z), b = shut ? at(0.135, 0.035, z) : at(0.085 + 0.065 * long, 0.012, z + fan), c = shut ? at(0.12, 0.1, z) : at(0.085 + 0.115 * long, 0.05, z + fan * 2), d = shut ? at(0.065, 0.105, z) : at(0.085 + 0.125 * long, 0.1, z + fan * 2.4); out.push(spar(a, b, 0.024, 0.021, 8), spar(b, c, 0.022, 0.016, 8), spar(c, d, 0.014, 0.002, 6)); }
  const a = at(0.03, 0.01, -0.06), b = shut ? at(0.07, 0.07, -0.085) : at(0.06, 0.05, -0.125), c = shut ? at(0.11, 0.115, -0.05) : at(0.09, 0.1, -0.15); out.push(spar(a, b, 0.026, 0.02, 8), spar(b, c, 0.02, 0.003, 7)); const g = mergeGeometries(out); g.deleteAttribute("uv"); return g;
}
const grips = new Map<string, THREE.BufferGeometry>(), gripOf = (k: 1 | -1, shut: boolean) => { const key = `${k}${shut}`; let g = grips.get(key); if (!g) grips.set(key, (g = fingers(k, shut))); return g; };
let cut: { bone: string; stuff: Stuff; g: THREE.BufferGeometry }[] | null = null, paint: Record<Stuff, THREE.Material> | null = null;
/** Puts all of that on a body, once. */
export function wreck(b: Bot) {
  const root = b.rig.root; if (root.userData.wreck) return; const grain = (id: "concrete" | "woodLight", scale: number, mix: number) => ({ map: surfaceMap(id, "diff"), scale, gain: 4.4, mix });
  paint ??= { stone: lit(new THREE.MeshStandardMaterial({ color: 0x8d7c60, roughness: 0.95 }), "actor", { objectDetail: grain("concrete", 9, 0.85) }), wood: lit(new THREE.MeshStandardMaterial({ color: 0x4d3420, roughness: 0.9 }), "actor", { objectDetail: grain("woodLight", 14, 0.7) }), iron: lit(new THREE.MeshStandardMaterial({ color: 0x3a3733, roughness: 0.55, metalness: 0.7 }), "actor", { objectDetail: grain("concrete", 11, 0.6) }) };
  cut ??= Object.entries(WRECK).flatMap(([bone, by]) => (Object.keys(by) as Stuff[]).map((stuff) => { const g = mergeGeometries(by[stuff]!()); g.deleteAttribute("uv"); return { bone, stuff, g }; }));
  root.userData.wreck = cut.map(({ bone, stuff, g }) => { const m = new THREE.Mesh(g, paint![stuff]); m.layers.enable(LAYER.dynShadow); m.frustumCulled = false; hang(root, bone, m); return m; });
  root.userData.grip = ([-1, 1] as const).map((k) => [false, true].map((shut) => { const m = new THREE.Mesh(gripOf(k, shut), bark()); m.layers.enable(LAYER.dynShadow); m.frustumCulled = false; hang(root, k < 0 ? "handL" : "handR", m); return m; }));
}
/** Whether it shows on this body, which was a giant's once and may be somebody else's now. */
export function wrecked(b: Bot, on: boolean) { for (const m of (b.rig.root.userData.wreck ?? []) as THREE.Mesh[]) m.visible = on; if (b.rig.root.userData.grip) for (const i of [0, 1] as const) grip(b, i, on ? false : null); }
/** Opens or closes a hand, or with null hides it. */
function grip(b: Bot, i: 0 | 1, shut: boolean | null) { const [open, closed] = (b.rig.root.userData.grip as THREE.Mesh[][])[i]!; open!.visible = shut === false; closed!.visible = shut === true; }

// ---------------------------------------------------------------- what they do to the ground, the air and your ears

/** What the big ones need to be seen and heard with. */
export interface Stagehand { fx: Pick<Fx, "puff" | "emit" | "impact">; world: Collision; play(cue: string, o: PlayOpts): void; /** shakes the view, `k` for something right beside you */ shake(at: THREE.Vector3, k: number, far: number): void }
const DUST = 0xb8a184, DOWN = new THREE.Vector3(0, -1, 0), P = new THREE.Vector3(), SPIN = new THREE.Vector3(1, 0.4, 0.2).normalize();
/** A patch on the ground that says something is about to land there. It follows the lie of the land and fills up as the time runs out. */
class Warning {
  readonly mesh: THREE.Mesh; private u = { k: { value: 0 }, strip: { value: 0 } }; private p: THREE.BufferAttribute;
  constructor(private wide: number, private long: number) {
    const g = new THREE.PlaneGeometry(1, 1, wide, long).rotateX(-Math.PI / 2); this.p = g.getAttribute("position") as THREE.BufferAttribute;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide, uniforms: this.u, vertexShader: "varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
      fragmentShader: "varying vec2 vAt; uniform float k; uniform float strip; void main() { float d = strip > 0.5 ? max( abs( vAt.x ), abs( vAt.y ) ) : length( vAt ), along = strip > 0.5 ? ( vAt.y + 1.0 ) * 0.5 : d; if ( d > 1.0 ) discard; float rim = smoothstep( 0.86, 0.95, d ), full = step( along, k ), bars = strip > 0.5 ? 0.5 + 0.5 * step( 0.5, fract( ( vAt.y * 5.0 + abs( vAt.x ) ) ) ) : 1.0; gl_FragColor = vec4( vec3( 2.4, 0.22, 0.05 ) * ( 0.6 + rim ), max( rim * 0.85, full * 0.34 * bars + 0.1 ) ); }" }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }
  /** Lays it about `at`, `rx` metres across to each side and `rz` along the way x,z. */
  lay(world: Collision, at: THREE.Vector3, rx: number, rz: number, x = 0, z = 1, strip = false) {
    this.u.strip.value = +strip; const { p, wide, long } = this; for (let j = 0; j <= long; j++) for (let i = 0; i <= wide; i++) { const a = ((i / wide) * 2 - 1) * rx, b = (1 - (j / long) * 2) * rz, px = at.x + z * a + x * b, pz = at.z - x * a + z * b, h = world.cast(P.set(px, at.y + 5, pz), DOWN, 14); p.setXYZ(j * (wide + 1) + i, px, (h && (strip || Math.abs(h.point.y - at.y) < 0.7) ? h.point.y : at.y) + 0.07, pz); } p.needsUpdate = true; this.mesh.visible = true;
  }
  fill(k: number) { this.u.k.value = k; }
  hide() { this.mesh.visible = false; }
}
interface Watched { act: Act | null; blows: number; fall: Fall | null; landed: boolean; rose: number; circle: Warning; strip: Warning; rock: THREE.Mesh; hands: [number, number]; laid: number; life: number }
/** Everything about giants beyond their bodies: the ground marked where a blow or a body will land, what they throw, the hands they lose, and how the ground takes it. It reads them and changes nothing. */
export class Colossi {
  readonly group = new THREE.Group(); private seen = new Map<Bot, Watched>(); private loose: { m: THREE.Mesh; v: THREE.Vector3; t: number; down: boolean }[] = []; private hand: Partial<Record<"L" | "R", THREE.BufferGeometry>> = {}; private boulder = slab([0, 0, 0], [1, 0.9, 0.95], [0, 0, 0], 5);
  constructor(private s: Stagehand) {}
  private watch(b: Bot) { let w = this.seen.get(b); if (!w) { w = { act: null, blows: 0, fall: null, landed: false, rose: 0, circle: new Warning(10, 10), strip: new Warning(6, 28), rock: new THREE.Mesh(this.boulder, paint!.stone), hands: [1, 1], laid: 0, life: -1 }; w.rock.visible = false; w.rock.layers.enable(LAYER.dynShadow); this.group.add(w.circle.mesh, w.strip.mesh, w.rock); this.seen.set(b, w); } return w; }
  /** A foot came down. */
  tread(b: Bot, breed: Breed) { const i = b.phase < 0.5 ? "L" : "R", at = P.copy(b.rig.j[`to${i}`]).clone(), k = breed.scale / 15; at.y = b.pos.y + 0.2; this.dust(at, 6 + 14 * k, 1.5 + 5 * k); this.s.play("blast_far", { at, gain: 0.5 + 2.2 * k, vary: 0.12 }); this.s.play("land", { at, gain: 1.5 + 2 * k, vary: 0.1 }); this.s.shake(at, 0.16 + 0.5 * k, 14 + 40 * k); }
  private dust(at: THREE.Vector3, n: number, wide: number) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, o = Math.random() * wide * 0.3; this.s.fx.emit({ pos: new THREE.Vector3(at.x + Math.cos(a) * o, at.y + 0.1, at.z + Math.sin(a) * o), vel: new THREE.Vector3(Math.cos(a) * wide * (0.6 + Math.random()), 0.6 + Math.random() * wide * 0.35, Math.sin(a) * wide * (0.6 + Math.random())), color: DUST, life: 0.8 + Math.random() * 1.3, size: 0.12 * wide + 0.15, grow: 0.5 * wide, alpha: 0.4, drag: 2.6 }); } }
  private land(at: THREE.Vector3, big: number) { this.dust(at, 34, 2.2 * big); for (let i = 0; i < 4; i++) this.s.fx.impact(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * big * 2, 0.1, (Math.random() - 0.5) * big * 2)), new THREE.Vector3(0, 1, 0), "stone", 2.2); this.s.play("blast_far", { at, gain: 2.4, vary: 0.08 }); this.s.play("wall_break", { at, gain: 2.2, vary: 0.08 }); this.s.shake(at, 0.9, 45); }
  update(dt: number, bots: readonly Bot[], breedOf: (b: Bot) => Breed | undefined) {
    for (const b of bots) {
      const breed = breedOf(b), g = breed?.giant, st = g && b.rig.root.visible ? standOf(b) : undefined; if (!g || !st) { const w = this.seen.get(b); if (w) { w.circle.hide(); w.strip.hide(); w.rock.visible = false; } continue; }
      const w = this.watch(b), s = breed.scale; if (w.life !== b.life) { w.life = b.life; w.hands = [1, 1]; w.act = null; w.blows = st.blows; w.landed = false; w.fall = null; w.rose = g.rise; for (const side of ["L", "R"] as const) b.rig.root.getObjectByName(`hand${side}`)!.scale.setScalar(1); }
      if (b.alive && w.rose > 0) { if ((w.rose -= dt) > 0 && Math.random() < dt * 14) this.dust(P.copy(b.pos).setY(b.rig.j.pelvis.y > b.pos.y ? b.pos.y + Math.max(0, s * 1.9 * (w.rose / g.rise)) : b.pos.y).clone(), 5, s * 0.28); if (Math.random() < dt * 2.5) this.s.shake(b.pos, 0.02 * s, 60); }
      if (st.blows !== w.blows) { w.blows = st.blows; const a = st.last; if (a && b.alive) { if (a.kind === "grab") { if (st.act?.kind === "hold") this.s.play("dead_roar", { at: a.at, gain: 3.5, vary: 0.05 }); else this.dust(a.at, 10, 1.4); } else this.land(a.at, a.kind === "slam" ? g.slam.radius : g.rock.radius); } }
      const a = st.act; if (a && a.kind !== "hold" && b.alive) {
        const t = a.kind === "slam" ? g.slam : a.kind === "rock" ? g.rock : g.grab!, whole = t.wind + ("flight" in t ? t.flight : 0); if (a !== w.act || (a.kind === "grab" && a.t < whole * 0.6 && (w.laid -= dt) < 0)) { if (a !== w.act) this.s.play("dead_grunt", { at: b.rig.j.head, gain: 3 + s * 0.12, vary: 0.06 }); w.act = a; w.laid = 0.08; w.circle.lay(this.s.world, a.at, t.radius, t.radius); } w.circle.fill(a.t / whole);
        const fly = a.kind === "rock"; w.rock.visible = fly; if (fly) { const k = THREE.MathUtils.clamp((a.t - g.rock.wind) / g.rock.flight, 0, 1), from = b.rig.j[a.side ? "wrR" : "wrL"]; if (k <= 0) w.rock.position.copy(from); else w.rock.position.lerpVectors(from, a.at, k).setY(from.y + (a.at.y - from.y) * k + 4 * 0.22 * from.distanceTo(a.at) * k * (1 - k)); w.rock.scale.setScalar(g.rock.radius * 0.62 * Math.min(1, a.t * 2)); w.rock.quaternion.setFromAxisAngle(SPIN, a.t * 3); }
      } else { w.act = null; w.circle.hide(); w.rock.visible = false; }
      for (const i of [0, 1] as const) grip(b, i, !!a && (a.kind === "slam" || a.kind === "rock" || (a.kind === "hold" && a.side === i)));
      for (const i of [0, 1] as const) if (st.wrists[i] <= 0 && w.hands[i]) { w.hands[i] = 0; this.drop(b, i, s); }
      const f = st.fall; if (f) {
        const tall = s * 1.75, run = Math.max(2, Math.sin(f.rest) * tall); if (f !== w.fall) { w.fall = f; w.strip.lay(this.s.world, P.set(b.pos.x + (f.x * run) / 2, b.pos.y, b.pos.z + (f.z * run) / 2).clone(), g.wide, run / 2, f.x, f.z, true); this.s.play("dead_roar", { at: b.rig.j.head, gain: 5, vary: 0.04 }); }
        w.strip.fill(f.t / (g.sway + g.drop)); if (f.t > g.sway + g.drop && !w.landed) { w.landed = true; w.strip.hide(); for (let k = 0.15; k < 1.05; k += 0.17) this.dust(along(b, f, tall, k, new THREE.Vector3()), 16, 0.32 * s); const mid = along(b, f, tall, 0.6, new THREE.Vector3()); this.s.play("blast", { at: mid, gain: 0.8 + s * 0.09 }); this.s.play("wall_break", { at: mid, gain: 1 + s * 0.12 }); this.s.play("bodyfall", { at: mid, gain: 3 }); this.s.shake(mid, 0.4 + s * 0.09, 24 + s * 3); }
      } else w.strip.hide();
    }
    this.loose = this.loose.filter((l) => { l.t += dt; if (!l.down) { l.v.y -= 14 * dt; l.m.position.addScaledVector(l.v, dt); l.m.rotateOnAxis(SPIN, dt * 1.6); const h = this.s.world.cast(P.copy(l.m.position).setY(l.m.position.y + 2), DOWN, 3.2); if (h && l.v.y < 0) { l.down = true; l.m.position.y = h.point.y + 0.5; this.land(h.point, 2.5); } } else if (l.t > 12) l.m.position.y -= dt * 0.5; if (l.t < 16) return true; this.group.remove(l.m); return false; });
  }
  /** A hand comes off at the wrist and falls. */
  private drop(b: Bot, i: 0 | 1, s: number) {
    const side = i ? "R" : "L", bone = b.rig.root.getObjectByName(`hand${side}`)!, g = (this.hand[side] ??= handOf(side)), m = new THREE.Mesh(g, bark()); m.add(new THREE.Mesh(gripOf(i ? 1 : -1, false).clone().translate(i ? -WRIST : WRIST, -1.05, 0), bark())); m.layers.enable(LAYER.dynShadow); m.frustumCulled = false; bone.getWorldQuaternion(m.quaternion); m.position.copy(b.rig.j[`wr${side}`]); m.scale.setScalar(s); this.group.add(m); this.loose.push({ m, v: new THREE.Vector3(0, 1, 0), t: 0, down: false }); bone.scale.setScalar(0.001);
    for (let k = 0; k < 40; k++) this.s.fx.emit({ pos: m.position.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(0.05 * s)), vel: new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 5), color: 0x3a0604, life: 0.7 + Math.random() * 0.8, size: 0.02 * s, drag: 0.6, grav: 9 }); this.s.play("dead_roar", { at: m.position, gain: 4, vary: 0.05 });
  }
}
let hide: THREE.Material | null = null; const bark = () => (hide ??= piecesOf("titan")[0]![0]);
