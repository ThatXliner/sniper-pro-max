import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lit } from "../engine/lighting";
import type { Bot } from "./bots";
import { bare } from "./giants";
import { BREEDS, spotsOf, wearOf, type Defenses, type Wear, type ZombieKind } from "./zombies";

/** Metres from one stake of a barricade to the next, and how thick one is: near enough solid, since nothing gets through one that's standing. */
const EVERY = 0.19, THICK = 0.17;
/** How much of a barricade's stakes are still up at each stage, and how far the rest lean. */
const STAGES: Record<Wear, { up: number; lean: number }> = { whole: { up: 1, lean: 0.02 }, cracked: { up: 0.88, lean: 0.06 }, failing: { up: 0.68, lean: 0.11 }, gone: { up: 0, lean: 0 } };
/** The most soft places shown at once. */
const SORES = 64, UP = new THREE.Vector3(0, 1, 0);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), AT = new THREE.Vector3(), spots: THREE.Vector3[] = [];
/** The same dice for the same stake every time, so a barricade breaks the same way on every screen. */
const dice = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** A weak spot's skin: a dark crust split open over something burning. Most of it burns, so it still reads as one bright mark from the far wall. */
const SORE = `
        { vec3 p = vSpmObj; float a = abs( spmNoise( p * 2.6 + 3.0 ) - 0.5 ), b = abs( spmNoise( p * 5.4 + 9.0 ) - 0.5 ), open = max( smoothstep( 0.19, 0.05, a ), 0.8 * smoothstep( 0.13, 0.03, b ) ), rim = smoothstep( 0.93, 1.02, length( p ) );
          diffuseColor.rgb *= 0.6 + rim; totalEmissiveRadiance *= mix( vec3( 0.2, 0.1, 0.06 ), vec3( 1.0 ), open ) * ( 1.0 - 0.45 * rim ); }`;
/** A growth of boils about a metre across its middle, for a weak spot to be drawn as at its own size. */
function sore(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.getAttribute("position"), v = new THREE.Vector3(), boils = Array.from({ length: 11 }, (_, i) => new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / 11), i * 2.4 + dice(i, 3)));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const d = Math.min(...boils.map((b, n) => v.distanceTo(b) / (0.8 + 0.5 * dice(n, 5)))); v.multiplyScalar(0.84 + 0.22 * Math.sqrt(Math.max(0, 1 - (d / 0.62) ** 2))); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute("uv"); const out = mergeVertices(g.deleteAttribute("normal")); out.computeVertexNormals(); return out;
}

/** What zombies and the defences they break look like, beyond the bodies themselves: the glow on a titan's weak spots, what a bomber carries, and each barricade as worn as it is. It reads the horde and changes nothing. */
export class Undead {
  readonly group = new THREE.Group();
  private hot = lit(new THREE.MeshStandardMaterial({ color: 0x4a2216, roughness: 0.55, emissive: BREEDS.titan.glow }), "prop", { extraFragment: SORE }); private lamp = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  /** a growth for each soft place, and what bombers carry, all of them at once */ private sores: THREE.InstancedMesh; private packs: THREE.InstancedMesh[]; private armed = new Map<Bot, number>();
  private stakes: THREE.InstancedMesh; private bands: THREE.InstancedMesh; private worn: Wear[] = []; private first: number[] = []; /** whether each has been built at all */ private ever: boolean[] = []; private t = 0;
  constructor(private wards: Defenses, bodies: number) {
    const ball = sore(), charge = lit(new THREE.MeshStandardMaterial({ color: 0x8a2a1e, roughness: 0.7 }), "prop"), strap = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.8 }), "prop"), stick = new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), belt = new THREE.BoxGeometry(0.34, 0.05, 0.1), bulb = new THREE.SphereGeometry(0.03, 8, 6);
    const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; this.group.add(o); return o; };
    this.sores = many(ball, this.hot, SORES); this.packs = [many(mergeGeometries([0, 1, 2, 3].map((k) => stick.clone().translate((k - 1.5) * 0.08, 0, 0))), charge, bodies), many(belt.translate(0, 0, 0.01), strap, bodies), many(bulb.translate(0, 0.16, -0.02), this.lamp, bodies)];
    const wood = lit(new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 }), "prop"), iron = lit(new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.5 }), "prop");
    let n = 0; for (const w of wards.list) { this.first.push(n); n += w.slight || w.plan.wall ? 0 : Math.max(2, Math.round((w.plan.wide * 2) / EVERY)); this.worn.push("whole"); }
    this.stakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(THICK / 2, THICK / 2 + 0.015, 1, 7).translate(0, 0.5, 0), wood, n); this.bands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.09, THICK + 0.05), iron, wards.list.length * 2);
    for (const m of [this.stakes, this.bands]) { m.frustumCulled = false; m.castShadow = true; } this.group.add(this.stakes, this.bands); wards.list.forEach((_, i) => this.stand(i, "gone"));
  }
  /** Lays out one barricade as worn as `wear` says: stakes go missing and the rest lean, until only stumps are left. */
  private stand(i: number, wear: Wear) {
    const { plan, block: b, at, slight, full } = this.wards.list[i]!, from = this.first[i]!, n = (this.first[i + 1] ?? this.stakes.count) - from, stage = STAGES[wear], yaw = Math.atan2(-b.uz, b.ux); this.worn[i] = wear; const ever = (this.ever[i] = /* a machine or a flag is no barricade, and neither is a wall */ full > 0 && !slight && !plan.wall);
    let gap = true; for (let k = 0; k < n; k++) {
      const off = ((k + 0.5) / n - 0.5) * 2 * plan.wide, up: boolean = stage.up > 0 && (gap || dice(i * 31 + k, 1) < stage.up), tall = up ? plan.tall * (0.9 + 0.1 * dice(i * 31 + k, 2)) * (wear === "whole" ? 1 : 0.72 + 0.28 * dice(i * 31 + k, 3)) : 0.18 + 0.3 * dice(i * 31 + k, 4), lean = up ? stage.lean : 0.5; gap = !up;
      E.set((dice(i * 31 + k, 5) - 0.5) * 2 * lean, yaw, (dice(i * 31 + k, 6) - 0.5) * 2 * lean, "YXZ"); M.compose(AT.set(at.x + b.ux * off, at.y - 0.05, at.z + b.uz * off), Q.setFromEuler(E), S.set(1, tall, 1)); if (!ever) M.makeScale(0, 0, 0); this.stakes.setMatrixAt(from + k, M);
    }
    [0.32, 0.74].forEach((h, k) => { E.set(0, yaw, wear === "whole" ? 0 : (dice(i, 7 + k) - 0.5) * 0.3, "YXZ"); M.compose(AT.set(at.x, at.y + plan.tall * h, at.z), Q.setFromEuler(E), S.set(plan.wide * 2 + 0.2, 1, 1)); if (!ever || wear === "gone" || (wear === "failing" && k === 1)) M.makeScale(0, 0, 0); this.bands.setMatrixAt(i * 2 + k, M); });
    this.stakes.instanceMatrix.needsUpdate = this.bands.instanceMatrix.needsUpdate = true;
  }
  /** What a bomber carries starts to blink fast: it's about to go off. */
  arm(b: Bot) { this.armed.set(b, this.t); }
  /** @param kind which kind each body is, or undefined for one that isn't a zombie */
  update(dt: number, bots: readonly Bot[], kind: (b: Bot) => ZombieKind | undefined) {
    this.t += dt; const pulse = 0.75 + 0.25 * Math.sin(this.t * 5); this.hot.emissiveIntensity = 3.4 * pulse;
    this.wards.list.forEach((w, i) => { const wear = wearOf(w.hp, w.full); if (wear !== this.worn[i] || (w.full > 0 && !w.plan.wall) !== this.ever[i]) this.stand(i, wear); });
    let sores = 0, packs = 0, lamps = 0; bots.forEach((b, i) => {
      const k = b.alive && b.rig.root.visible ? kind(b) : undefined, breed = k && BREEDS[k]; if (!breed) return;
      if (breed.spots) spotsOf(b, breed, spots).forEach((p, n) => { if (sores < SORES && bare(b, breed, n)) this.sores.setMatrixAt(sores++, M.compose(p, Q.identity(), S.setScalar(breed.spots![n]!.r * breed.scale * (0.92 + 0.08 * pulse)))); });
      if (breed.blast) { const { j, fwd } = b.rig, since = this.t - (this.armed.get(b) ?? -9), fast = since < 1.2; M.compose(AT.copy(j.chest).addScaledVector(fwd, 0.16 * breed.scale).setY(j.chest.y - 0.06), Q.setFromAxisAngle(UP, b.yaw), S.setScalar(breed.scale)); this.packs[0]!.setMatrixAt(packs, M); this.packs[1]!.setMatrixAt(packs++, M); if (Math.sin(this.t * (fast ? 40 : 9) + i) > 0) this.packs[2]!.setMatrixAt(lamps++, M); }
    });
    [[this.sores, sores], [this.packs[0]!, packs], [this.packs[1]!, packs], [this.packs[2]!, lamps]].forEach((x) => { const [m, n] = x as [THREE.InstancedMesh, number]; m.count = n; if (n) m.instanceMatrix.needsUpdate = true; });
    this.lamp.color.setHex(0xff2a1a).multiplyScalar(3);
  }
  /** Everything it draws, for building the shaders ahead of the first wave. */
  get parts(): THREE.Object3D[] { return [this.group]; }
}
/** What people had on when they died. */
const WORN = [0x55604a, 0x6b3b34, 0x3d4f66, 0x8a8372, 0x5c4a63, 0x77643c, 0x39403f, 0x4f6b62] as const, PAINT = new THREE.Color(), KIND = new THREE.Color();
/** What the `n`th body wears as this kind, and how it's built. A walker is anybody; the others keep more of their kind's own colour, so you know them far off. */
export function lookOf(kind: ZombieKind, n: number): { cloth: number; build: "dead" | "gaunt" | "stout" | "titan" } {
  if (BREEDS[kind].giant) return { cloth: BREEDS[kind].cloth, build: "titan" }; const i = Math.max(0, n);
  return { cloth: PAINT.setHex(WORN[i % WORN.length]!).lerp(KIND.setHex(BREEDS[kind].cloth), kind === "walker" ? 0.1 : 0.7).offsetHSL(0, 0, ((i * 7) % 5 - 2) * 0.012).getHex(), build: kind === "runner" ? "gaunt" : (["dead", "stout", "gaunt"] as const)[(i * 5 + (i >> 3)) % 3]! };
}
