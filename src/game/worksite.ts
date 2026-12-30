import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER, lit } from "../engine/lighting";
import type { Machine } from "./bases";
import { HEIGHT, isMachine, type Works } from "./works";

const STEEL = 0x4a5157, DARK = 0x24282c, BRASS = 0xb08a3c, OLIVE = 0x5a6040, WOOD = 0x6f4f31, CLOTH = 0x8a7a58, RED = 0x9c3526, IRON = 0x3a3533;
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
type V3 = readonly [number, number, number];
/** One piece of something, all one colour, turned and put where it goes. */
function bit(g: THREE.BufferGeometry, hex: number, at: V3, turn: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute("position").count, c = C.setHex(hex).toArray(), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(c, i * 3);
  o.setAttribute("color", new THREE.BufferAttribute(col, 3)); o.deleteAttribute("uv"); return o.applyMatrix4(M.compose(P.set(...at), Q.setFromEuler(E.set(...turn, "YXZ")), S.set(1, 1, 1)));
}
const box = (w: number, h: number, d: number, hex: number, at: V3, turn?: V3) => bit(new THREE.BoxGeometry(w, h, d), hex, at, turn);
const rod = (r: number, l: number, hex: number, at: V3, turn?: V3, n = 12, top = r) => bit(new THREE.CylinderGeometry(top, r, l, n), hex, at, turn);
/** A round bar from one place to another. */
const bar = (r: number, hex: number, a: V3, b: V3, n = 8) => { const u = P.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = u.length(), g = new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(Q.setFromUnitVectors(UP, u.divideScalar(l))); return bit(g, hex, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); };
const LIE: V3 = [Math.PI / 2, 0, 0];
/** A barrel along -z from `z`, with the jacket round its near half. */
const barrel = (x: number, y: number, z: number, l: number, r: number) => [rod(r, l, DARK, [x, y, z - l / 2], LIE), rod(r * 1.75, l * 0.5, STEEL, [x, y, z - l * 0.27], LIE), rod(r * 1.6, 0.09, DARK, [x, y, z - l], LIE)];
const bags = (r: number, rows: number, n: number) => Array.from({ length: rows * n }, (_, i) => { const row = Math.floor(i / n), a = ((i % n) + (row % 2) / 2) * ((Math.PI * 2) / n); return bit(new THREE.CapsuleGeometry(0.12, 0.3, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.72, 1), CLOTH, [Math.sin(a) * r, 0.09 + row * 0.16, Math.cos(a) * r], [0, a, 0]); });

/** What each stands as at each step, in two parts: what's fixed to the floor, and what turns, about the height it turns at. */
const SHAPES: Record<Machine, (step: number) => { foot: THREE.BufferGeometry[]; head: THREE.BufferGeometry[] }> = {
  sentry: (s) => ({
    foot: [...[0, 2.1, 4.2].flatMap((a) => [bar(0.045, STEEL, [Math.sin(a) * 0.62, 0.02, Math.cos(a) * 0.62], [0, 1.6, 0]), rod(0.1, 0.05, DARK, [Math.sin(a) * 0.62, 0.025, Math.cos(a) * 0.62])]), rod(0.09, 0.75, DARK, [0, 1.85, 0]), rod(0.17, 0.1, BRASS, [0, 2.18, 0]), rod(0.04, 0.7, STEEL, [0, 0.9, 0]), ...(s > 1 ? [box(0.42, 0.34, 0.3, OLIVE, [0, 0.5, 0]), box(0.44, 0.05, 0.32, DARK, [0, 0.69, 0])] : []), ...(s > 2 ? bags(0.86, 2, 9) : [])],
    head: [box(0.34, 0.3, 0.6, s > 2 ? DARK : OLIVE, [0, 0.02, 0.06]), box(0.2, 0.09, 0.3, STEEL, [0, 0.21, 0.08]), rod(0.055, 0.1, RED, [0, 0.16, -0.26], LIE), ...(s === 1 ? barrel(0, -0.02, -0.22, 0.75, 0.032) : s === 2 ? [-0.11, 0.11].flatMap((x) => barrel(x, -0.02, -0.22, 0.85, 0.032)) : [-0.13, 0.13].flatMap((x) => [-0.09, 0.09].flatMap((y) => barrel(x, y, -0.22, 0.95, 0.034)))), rod(0.17, 0.2, BRASS, [0.28, -0.02, 0.1], [0, 0, Math.PI / 2], 16), ...(s > 1 ? [rod(0.17, 0.2, BRASS, [-0.28, -0.02, 0.1], [0, 0, Math.PI / 2], 16)] : []), ...(s > 2 ? [box(0.05, 0.46, 0.7, STEEL, [0.42, 0.04, -0.05], [0, 0.12, 0]), box(0.05, 0.46, 0.7, STEEL, [-0.42, 0.04, -0.05], [0, -0.12, 0])] : [])],
  }),
  gun: (s) => ({
    foot: [rod(0.62, 0.12, DARK, [0, 0.06, 0], undefined, 20, 0.58), rod(0.26, 1.7, STEEL, [0, 0.95, 0], undefined, 16, 0.15), rod(0.2, 0.16, BRASS, [0, 1.84, 0], undefined, 16), bar(0.06, DARK, [0.2, 1.88, 0], [0.24, 2.3, 0]), bar(0.06, DARK, [-0.2, 1.88, 0], [-0.24, 2.3, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => rod(0.035, 0.05, BRASS, [Math.sin(k * 1.047) * 0.48, 0.14, Math.cos(k * 1.047) * 0.48])), ...(s > 1 ? bags(0.78, 2, 8) : [])],
    // you look over the top of it, between the two plates
    head: [box(0.21, 0.2, 0.62, DARK, [0, -0.02, 0.1]), box(0.12, 0.04, 0.36, STEEL, [0, 0.1, 0.1]), rod(0.05, 0.56, BRASS, [0, 0, 0.02], [0, 0, Math.PI / 2]), ...(s === 1 ? [-0.085, 0.085].flatMap((x) => barrel(x, 0, -0.2, 1.25, 0.036)) : [-0.1, 0.1].flatMap((x) => [-0.08, 0.08].flatMap((y) => barrel(x, y, -0.2, 1.45, 0.036)))), box(0.36, 0.52, 0.035, OLIVE, [0.42, 0, -0.3], [0, -0.22, 0]), box(0.36, 0.52, 0.035, OLIVE, [-0.42, 0, -0.3], [0, 0.22, 0]), box(0.5, 0.2, 0.035, OLIVE, [0, -0.2, -0.34]), box(0.26, 0.2, 0.34, OLIVE, [-0.32, -0.12, 0.1]), bar(0.02, BRASS, [-0.2, 0.05, 0.1], [-0.13, 0.1, 0.1]), bar(0.022, DARK, [0.12, 0, 0.44], [0.12, 0.02, 0.62]), bar(0.022, DARK, [-0.12, 0, 0.44], [-0.12, 0.02, 0.62]), rod(0.028, 0.14, WOOD, [0.12, 0.03, 0.62]), rod(0.028, 0.14, WOOD, [-0.12, 0.03, 0.62]), bit(new THREE.TorusGeometry(0.05, 0.006, 6, 20), BRASS, [0, 0.42, -0.3]), rod(0.005, 0.3, BRASS, [0, 0.22, -0.3]), ...(s > 1 ? [box(0.05, 0.6, 0.5, STEEL, [0.7, -0.03, -0.12], [0, -0.1, 0]), box(0.05, 0.6, 0.5, STEEL, [-0.7, -0.03, -0.12], [0, 0.1, 0])] : [])],
  }),
  bench: (s) => ({
    foot: [box(1.8, 0.08, 0.7, WOOD, [0, 0.9, 0]), ...[-0.8, 0.8].flatMap((x) => [-0.26, 0.26].map((z) => box(0.09, 0.88, 0.09, WOOD, [x, 0.44, z]))), box(1.6, 0.05, 0.55, WOOD, [0, 0.28, 0]), box(0.36, 0.2, 0.24, OLIVE, [-0.6, 1.04, 0.02], [0, 0.2, 0]), box(0.38, 0.03, 0.26, DARK, [-0.6, 1.15, 0.02], [0, 0.2, 0]), box(0.44, 0.26, 0.32, OLIVE, [-0.45, 0.44, 0]), box(0.44, 0.26, 0.32, CLOTH, [0.2, 0.44, 0], [0, 0.12, 0]), ...Array.from({ length: 9 }, (_, i) => rod(0.018, 0.11, BRASS, [-0.18 + (i % 3) * 0.06, 0.995, -0.08 + Math.floor(i / 3) * 0.06], undefined, 7, 0.009)), box(0.14, 0.12, 0.2, DARK, [0.62, 1, 0.12]), box(0.05, 0.12, 0.26, STEEL, [0.62, 1.08, 0.1]),
      ...(s > 1 ? [box(0.1, 0.5, 0.1, RED, [0.3, 1.19, -0.12]), bar(0.022, STEEL, [0.3, 1.38, -0.1], [0.56, 1.56, 0.02]), rod(0.04, 0.08, DARK, [0.58, 1.58, 0.03]), rod(0.09, 0.2, BRASS, [0.3, 1.52, -0.12]), box(1.8, 0.9, 0.05, WOOD, [0, 1.4, -0.33]), ...[-0.55, -0.25, 0.7].map((x) => box(0.05, 0.4, 0.04, DARK, [x, 1.5, -0.28], [0, 0, 0.12]))] : []),
      ...(s > 2 ? [box(0.62, 1.9, 0.5, OLIVE, [1.3, 0.95, 0]), box(0.02, 1.7, 0.42, DARK, [0.985, 0.95, 0]), box(0.02, 0.34, 0.1, 0xe8e2d4, [0.972, 1.3, 0]), box(0.02, 0.1, 0.34, 0xe8e2d4, [0.971, 1.3, 0]), box(0.02, 0.24, 0.06, RED, [0.966, 1.3, 0]), box(0.02, 0.06, 0.24, RED, [0.965, 1.3, 0]), box(2.5, 0.06, 0.9, CLOTH, [0.3, 2.12, 0.05], [0.12, 0, 0]), ...[-0.85, 1.55].map((x) => bar(0.03, WOOD, [x, 0, 0.4], [x, 2.08, 0.42]))] : [])],
    head: [],
  }),
  radio: (s) => ({
    foot: [box(0.9, 0.08, 0.6, WOOD, [0, 0.72, 0]), ...[-0.38, 0.38].flatMap((x) => [-0.22, 0.22].map((z) => box(0.07, 0.7, 0.07, WOOD, [x, 0.35, z]))), box(0.56, 0.36, 0.34, OLIVE, [-0.1, 0.94, 0]), box(0.5, 0.28, 0.02, DARK, [-0.1, 0.95, 0.175]), ...[-0.26, -0.1, 0.06].map((x) => rod(0.035, 0.03, BRASS, [x, 0.88, 0.19], LIE)), box(0.2, 0.09, 0.02, 0xd8c06a, [-0.1, 1.02, 0.187]), rod(0.04, 0.2, DARK, [0.32, 0.8, 0.06], [0, 0.4, Math.PI / 2]), rod(0.045, 3.2, STEEL, [0.36, 1.6, -0.24]), ...[2.2, 2.6, 3].map((y, i) => bar(0.014, STEEL, [0.36 - 0.34 + i * 0.07, y, -0.24], [0.36 + 0.34 - i * 0.07, y, -0.24], 6)),
      ...(s > 1 ? [rod(0.11, 1.5, STEEL, [1.05, 0.75, -0.1]), rod(0.4, 0.08, DARK, [1.05, 0.04, -0.1]), box(0.4, 0.5, 0.34, DARK, [1.05, 0.33, 0.3]), box(0.3, 0.04, 0.02, 0x7fd8ff, [1.05, 0.46, 0.48]), box(0.3, 0.04, 0.02, 0x7fd8ff, [1.05, 0.36, 0.48])] : [])],
    head: s > 1 ? [bit(new THREE.SphereGeometry(0.62, 24, 8, 0, Math.PI * 2, 0, 0.95).scale(1, 0.62, 1), 0xb9bdb8, [0, -0.35, 0]), rod(0.02, 0.62, DARK, [0, 0.26, 0]), rod(0.05, 0.08, RED, [0, 0.58, 0])] : [],
  }),
};
// the dish is modelled the way a bowl lies, then opened upwards
const DISH = new THREE.Vector3(-1.05, 1.85, 0.1);
/** What a barricade gets on top of its stakes: braces and iron at the second step, plates at the third. */
function armour(wide: number, tall: number, step: number): THREE.BufferGeometry[] {
  if (step < 2) return []; const n = Math.max(2, Math.round(wide * 1.2)), out = [0.18, 0.5, 0.82].map((h) => box(wide * 2, 0.12, 0.32, IRON, [0, tall * h, 0]));
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * wide; out.push(bar(0.07, WOOD, [x, 0.04, 0.95], [x, tall * 0.62, 0.14]), rod(0.05, 0.36, BRASS, [x, tall * 0.5, 0], LIE), rod(0.05, 0.36, BRASS, [x, tall * 0.82, 0], LIE)); }
  if (step > 2) { const m = Math.max(2, Math.round(wide * 1.6)), w = (wide * 2) / m; for (let i = 0; i < m; i++) { const x = (i + 0.5 - m / 2) * w, h = tall * (0.9 + 0.08 * ((i * 7) % 3)); out.push(box(w * 0.94, h, 0.05, i % 2 ? STEEL : 0x565d62, [x, h / 2, -0.2]), ...[0.12, 0.88].flatMap((k) => [-0.38, 0.38].map((o) => rod(0.03, 0.04, DARK, [x + o * w, h * k, -0.235], LIE, 6)))); } }
  return out;
}

const shapes = new Map<string, THREE.BufferGeometry | null>();
const shape = (key: string, make: () => THREE.BufferGeometry[]) => { let g = shapes.get(key); if (g === undefined) { const all = make(); shapes.set(key, (g = all.length ? mergeGeometries(all) : null)); } return g; };
/** Benches and radios are modelled with their fronts toward you, and stand with them the way they face. */
const part = (kind: Machine, step: number, which: "foot" | "head") => shape(`${kind}${step}${which}`, () => { const g = SHAPES[kind](step)[which]; return kind === "radio" && which === "head" ? g.map((q, i) => (i ? q : q.rotateX(Math.PI))) : kind === "bench" || kind === "radio" ? g.map((q) => q.rotateY(Math.PI)) : g; });
/** Metres from which a spot with nothing on it shows what could be. */
const HINT = 9;
/** Seconds something takes to go up. */
const RISE = 0.4;
const ease = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;

interface Stand { root: THREE.Group; foot: THREE.Mesh; head: THREE.Mesh; level: number; up: boolean; grew: number; yaw: number; pitch: number }
/** What's been built as it stands in the world, the spots where more could go, and the mark where a strike is about to fall. It reads the works and changes nothing. */
export class Worksite {
  readonly group = new THREE.Group(); private stands: Stand[]; private rings: THREE.InstancedMesh; private ring: THREE.Mesh; private aim: THREE.Mesh; private beam: THREE.Mesh; private t = 0; private shown = -1;
  private ghost: THREE.Mesh; private made: THREE.Material[];
  constructor(private works: Works) {
    const metal = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25, side: THREE.DoubleSide }), "prop"), glow = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o }), paint = glow({ color: 0xffffff, opacity: 0.8 }), hot = glow({ color: 0xff5a2a, opacity: 0.85, side: THREE.DoubleSide, depthTest: false }), ghost = glow({ color: 0xffd27a, opacity: 0.2 }); this.made = [metal, paint, hot, ghost];
    const flat = new THREE.RingGeometry(0.46, 0.56, 40).rotateX(-Math.PI / 2), none = new THREE.BufferGeometry();
    this.stands = works.plots.map((p, i) => {
      const root = new THREE.Group(), foot = new THREE.Mesh(none, metal), head = new THREE.Mesh(none, metal); root.position.copy(p.at); root.rotation.y = isMachine(p.kind) ? p.yaw : Math.atan2(-works.wards.list[i]!.block.uz, works.wards.list[i]!.block.ux); root.add(foot, head); root.visible = false;
      if (p.kind === "radio") { head.position.copy(DISH); head.rotation.x = 0.5; } else head.position.y = HEIGHT[p.kind === "gun" ? "gun" : "sentry"]; head.rotation.order = "YXZ"; for (const m of [foot, head]) { m.castShadow = true; m.layers.enable(LAYER.dynShadow); } this.group.add(root); return { root, foot, head, level: 0, up: false, grew: 1, yaw: 0, pitch: 0 };
    });
    this.rings = new THREE.InstancedMesh(flat, paint, works.plots.length); this.rings.frustumCulled = false; works.plots.forEach((p, i) => { this.rings.setMatrixAt(i, M.makeTranslation(p.at.x, p.at.y + 0.04, p.at.z)); this.rings.setColorAt(i, C.setHex(0xffffff)); });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), hot); this.aim = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.6, 32).rotateX(-Math.PI / 2), hot); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 160, 8, 1, true).translate(0, 80, 0), hot); this.ghost = new THREE.Mesh(none, ghost);
    for (const m of [this.ring, this.aim, this.beam, this.ghost]) { m.visible = false; m.frustumCulled = false; } this.group.add(this.rings, this.ring, this.aim, this.beam, this.ghost);
  }
  /** Where a machine's barrels point from, and the way they point just now. */
  muzzle(i: number, out: THREE.Vector3, dir: THREE.Vector3, long: number) { const s = this.stands[i]!, yaw = s.root.rotation.y + s.yaw; dir.set(-Math.sin(yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(yaw) * Math.cos(s.pitch)); return out.copy(s.root.position).setY(s.root.position.y + s.head.position.y).addScaledVector(dir, long); }
  /** Shows where a strike would land, or is about to, `wide` metres across, or puts the mark away. */
  mark(at: THREE.Vector3 | null, wide = 0, called = false) { for (const m of [this.ring, this.aim, this.beam]) m.visible = !!at; if (!at) return; for (const m of [this.ring, this.aim, this.beam]) m.position.copy(at).setY(at.y + 0.12); this.beam.visible = called; this.ring.scale.setScalar(wide * (called ? 1 : 0.97 + 0.03 * Math.sin(this.t * 6))); }
  /** @param from where you are @param look the way each gun with somebody on it points, by plot, and where each turret's mark is */
  update(dt: number, from: THREE.Vector3, look: (i: number) => { yaw: number; pitch: number } | THREE.Vector3 | null) {
    this.t += dt; const { works } = this; let near = -1, nd = HINT;
    this.stands.forEach((s, i) => {
      const p = works.plots[i]!, w = works.wards.list[i]!, level = works.levels[i]!, up = w.hp > 0;
      if (level !== s.level) { s.level = level; s.grew = 0; const g = isMachine(p.kind) ? [part(p.kind, level || 1, "foot"), part(p.kind, level || 1, "head")] : [shape(`ward${i}:${level}`, () => armour(w.plan.wide, w.plan.tall, level)), null]; [s.foot, s.head].forEach((m, k) => { m.visible = !!g[k]; if (g[k]) m.geometry = g[k]!; }); }
      s.root.visible = level > 0 && (up || isMachine(p.kind)); if (s.grew < 1) { s.grew = Math.min(1, s.grew + dt / RISE); s.root.scale.y = Math.max(0.02, ease(s.grew)); }
      if (up !== s.up) { s.up = up; /* a wreck slumps and hangs its head */ if (isMachine(p.kind)) s.root.rotation.z = up || !level ? 0 : 0.34; }
      if (p.kind === "sentry" || p.kind === "gun") {
        const to = up ? look(i) : null; let yaw = s.yaw, pitch = up ? 0 : -0.7; if (to instanceof THREE.Vector3) { P.copy(to).sub(s.root.position); P.y -= s.head.position.y; yaw = Math.atan2(-P.x, -P.z) - s.root.rotation.y; pitch = Math.atan2(P.y, Math.hypot(P.x, P.z)); } else if (to) { yaw = to.yaw - s.root.rotation.y; pitch = to.pitch; } else if (up && p.kind === "sentry") yaw = Math.sin(this.t * 0.5 + i) * 0.7;
        const k = to && p.kind === "gun" ? 1 : 1 - Math.exp(-(to ? 16 : 2.5) * dt); s.yaw += Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * k; s.pitch += (pitch - s.pitch) * k; s.head.rotation.set(s.pitch, s.yaw, 0);
      } else if (p.kind === "radio" && up) s.head.rotation.y = this.t * 0.25;
      const d = p.at.distanceTo(from), show = level === 0; if (show && d < nd) { nd = d; near = i; }
      const e = this.rings.instanceMatrix.array as Float32Array, size = show ? 1 : 0; if (e[i * 16] !== size) { e[i * 16] = e[i * 16 + 10] = size; this.rings.instanceMatrix.needsUpdate = true; }
      this.rings.setColorAt(i, show && works.money >= (works.job(i)?.price ?? 1e9) ? C.setRGB(2.2, 1.5, 0.45) : C.setRGB(0.5, 0.48, 0.44));
    });
    this.rings.instanceColor!.needsUpdate = true;
    if (near !== this.shown) { this.shown = near; this.ghost.visible = near >= 0; if (near >= 0) { const s = this.stands[near]!, p = works.plots[near]!, w = works.wards.list[near]!; this.ghost.position.copy(s.root.position); this.ghost.rotation.copy(s.root.rotation); this.ghost.geometry = isMachine(p.kind) ? shape(`${p.kind}ghost`, () => { const g = part(p.kind as Machine, 1, "foot")!.clone(), h = part(p.kind as Machine, 1, "head")?.clone(); return h ? [g, h.translate(0, HEIGHT[p.kind === "gun" ? "gun" : "sentry"], 0)] : [g]; })! : shape(`ghost${near}`, () => [box(w.plan.wide * 2, w.plan.tall, 0.2, 0xffffff, [0, w.plan.tall / 2, 0])])!; } }
    if (near >= 0) (this.ghost.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.07 * Math.sin(this.t * 3);
  }
  drop() { this.rings.dispose(); for (const m of this.made) m.dispose(); for (const m of [this.rings, this.ring, this.aim, this.beam]) m.geometry.dispose(); }
}
