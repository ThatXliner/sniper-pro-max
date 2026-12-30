import * as THREE from "three";
import { lit } from "../engine/lighting";
import type { Bot } from "./bots";
import { BREEDS, ZOMBIES, spotsOf, wearOf, type Defenses, type Wear, type ZombieKind } from "./zombies";

/** Metres from one stake of a barricade to the next, and how thick one is. */
const EVERY = 0.36, THICK = 0.17;
/** How much of a barricade's stakes are still up at each stage, and how far the rest lean. */
const STAGES: Record<Wear, { up: number; lean: number }> = { whole: { up: 1, lean: 0.02 }, cracked: { up: 0.8, lean: 0.1 }, failing: { up: 0.55, lean: 0.22 }, gone: { up: 0, lean: 0 } };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), AT = new THREE.Vector3(), spots: THREE.Vector3[] = [];
/** The same dice for the same stake every time, so a barricade breaks the same way on every screen. */
const dice = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** What zombies and the defences they break look like, beyond the bodies themselves: the glow on a titan's weak spots, what a bomber carries, and each barricade as worn as it is. It reads the horde and changes nothing. */
export class Undead {
  readonly group = new THREE.Group();
  private hot = new THREE.MeshBasicMaterial({ color: 0xff7a1a }); private lamp = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  private marks: { glow: THREE.Mesh[]; pack: THREE.Group; lamp: THREE.Mesh }[] = []; private armed = new Map<Bot, number>();
  private stakes: THREE.InstancedMesh; private bands: THREE.InstancedMesh; private worn: Wear[] = []; private first: number[] = []; private t = 0;
  constructor(private wards: Defenses, bodies: number) {
    const ball = new THREE.SphereGeometry(1, 14, 10), charge = lit(new THREE.MeshStandardMaterial({ color: 0x8a2a1e, roughness: 0.7 }), "prop"), strap = lit(new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.8 }), "prop"), stick = new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), belt = new THREE.BoxGeometry(0.34, 0.05, 0.1), bulb = new THREE.SphereGeometry(0.03, 8, 6);
    for (let i = 0; i < bodies; i++) {
      const glow = BREEDS.titan.spots!.map(() => { const m = new THREE.Mesh(ball, this.hot); m.visible = false; this.group.add(m); return m; }), pack = new THREE.Group(), lamp = new THREE.Mesh(bulb, this.lamp);
      for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(stick, charge); s.position.set((k - 1.5) * 0.08, 0, 0); pack.add(s); } const b = new THREE.Mesh(belt, strap); b.position.z = 0.01; lamp.position.set(0, 0.16, -0.02); pack.add(b, lamp); pack.visible = false; this.group.add(pack); this.marks.push({ glow, pack, lamp });
    }
    const wood = lit(new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 }), "prop"), iron = lit(new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.5 }), "prop");
    let n = 0; for (const w of wards.list) { this.first.push(n); n += Math.max(2, Math.round((w.plan.wide * 2) / EVERY)); this.worn.push("whole"); }
    this.stakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(THICK / 2, THICK / 2 + 0.015, 1, 7).translate(0, 0.5, 0), wood, n); this.bands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.09, THICK + 0.05), iron, wards.list.length * 2);
    for (const m of [this.stakes, this.bands]) { m.frustumCulled = false; m.castShadow = true; } this.group.add(this.stakes, this.bands); wards.list.forEach((_, i) => this.stand(i, "whole"));
  }
  /** Lays out one barricade as worn as `wear` says: stakes go missing and the rest lean, until only stumps are left. */
  private stand(i: number, wear: Wear) {
    const { plan, block: b, at } = this.wards.list[i]!, from = this.first[i]!, n = (this.first[i + 1] ?? this.stakes.count) - from, stage = STAGES[wear], yaw = Math.atan2(-b.uz, b.ux); this.worn[i] = wear;
    for (let k = 0; k < n; k++) {
      const off = ((k + 0.5) / n - 0.5) * 2 * plan.wide, up = dice(i * 31 + k, 1) < stage.up, tall = up ? plan.tall * (0.9 + 0.1 * dice(i * 31 + k, 2)) * (wear === "whole" ? 1 : 0.72 + 0.28 * dice(i * 31 + k, 3)) : 0.18 + 0.3 * dice(i * 31 + k, 4), lean = up ? stage.lean : 0.5;
      E.set((dice(i * 31 + k, 5) - 0.5) * 2 * lean, yaw, (dice(i * 31 + k, 6) - 0.5) * 2 * lean, "YXZ"); M.compose(AT.set(at.x + b.ux * off, at.y - 0.05, at.z + b.uz * off), Q.setFromEuler(E), S.set(1, tall, 1)); this.stakes.setMatrixAt(from + k, M);
    }
    [0.32, 0.74].forEach((h, k) => { E.set(0, yaw, wear === "whole" ? 0 : (dice(i, 7 + k) - 0.5) * 0.3, "YXZ"); M.compose(AT.set(at.x, at.y + plan.tall * h, at.z), Q.setFromEuler(E), S.set(wear === "gone" || (wear === "failing" && k === 1) ? 0.001 : plan.wide * 2 + 0.2, 1, 1)); this.bands.setMatrixAt(i * 2 + k, M); });
    this.stakes.instanceMatrix.needsUpdate = this.bands.instanceMatrix.needsUpdate = true;
  }
  /** What a bomber carries starts to blink fast: it's about to go off. */
  arm(b: Bot) { this.armed.set(b, this.t); }
  /** @param kind which kind each body is, or undefined for one that isn't a zombie */
  update(dt: number, bots: readonly Bot[], kind: (b: Bot) => ZombieKind | undefined) {
    this.t += dt; const pulse = 0.75 + 0.25 * Math.sin(this.t * 5); this.hot.color.setHex(BREEDS.titan.glow).multiplyScalar(2.2 * pulse);
    this.wards.list.forEach((w, i) => { const wear = wearOf(w.hp, w.plan.hp); if (wear !== this.worn[i]) this.stand(i, wear); });
    this.marks.forEach((m, i) => {
      const b = bots[i], k = b && b.alive && b.rig.root.visible ? kind(b) : undefined, breed = k && BREEDS[k]; for (const g of m.glow) g.visible = false; m.pack.visible = false; if (!b || !breed) return;
      if (breed.spots) spotsOf(b, breed, spots).forEach((p, n) => { const g = m.glow[n]!; g.visible = true; g.position.copy(p); g.scale.setScalar(breed.spots![n]!.r * breed.scale * (0.92 + 0.08 * pulse)); });
      if (breed.blast) { const { j, fwd } = b.rig, since = this.t - (this.armed.get(b) ?? -9), fast = since < 1.2; m.pack.visible = true; m.pack.position.copy(j.chest).addScaledVector(fwd, 0.16 * breed.scale); m.pack.position.y -= 0.06; m.pack.rotation.y = b.yaw; m.pack.scale.setScalar(breed.scale); m.lamp.visible = Math.sin(this.t * (fast ? 40 : 9) + i) > 0; }
    });
    this.lamp.color.setHex(0xff2a1a).multiplyScalar(3);
  }
  /** Everything it draws, for building the shaders ahead of the first wave. */
  get parts(): THREE.Object3D[] { return [this.group]; }
}
/** Every kind, for whoever dresses the bodies. */
export const LOOKS = ZOMBIES.map((k) => ({ kind: k, cloth: BREEDS[k].cloth, glow: BREEDS[k].glow }));
