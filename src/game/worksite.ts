import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER, lit } from "../engine/lighting";
import { baseOf, type Machine } from "./bases";
import { DARK, BRASS, CLOTH, IRON, LIE, OLIVE, RED, STEEL, WOOD, bags, bar, barrel, bit, box, rod } from "./pieces";
import { STAGED, blaze } from "./stages";
import { Campfire } from "./campfire";
import { WeakPlaces } from "./weak";
import type { Ward } from "./zombies";
import { ARM, HEIGHT, STAGE, hung, isMachine, isRuin, isWall, type Works } from "./works";

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();

/** The curve of a goat's horn, bell first, how thick it is on the way, and the horn itself, open at the bell. */
const CURL = new THREE.CatmullRomCurve3([[0, 0.34, -0.95], [0, 0.1, -0.66], [0, -0.03, -0.3], [0, 0, 0.1], [0, 0.16, 0.42], [0, 0.4, 0.6]].map((p) => new THREE.Vector3(...p)));
const along = (t: number): [THREE.Vector3, number] => [CURL.getPointAt(t), 0.19 * (1 - t) ** 0.85 + 0.028], tangent = (t: number) => CURL.getTangentAt(t);
const ram = () => { const g = new THREE.TubeGeometry(CURL, 40, 1, 18), p = g.getAttribute("position"), c = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const ring = Math.floor(i / 19), t = ring / 40, [q, r] = along(t); c.copy(CURL.getPointAt(t)); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r * (1 + 0.05 * Math.sin(ring * 1.9))).add(q); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
/** Stone, timber and tools, put down where a ruin is about to be made good. */
const materials = () => ({ foot: [...[[-0.5, 0, 0], [0.02, 0, 0.04], [0.5, 0, -0.03], [-0.24, 0.3, 0.02], [0.27, 0.3, 0]].map(([x, y, z], i) => box(0.48, 0.29, 0.34, i % 2 ? 0xcfc4b0 : 0xb9ae9a, [x!, y! + 0.15, z! - 0.3], [0, (i - 2) * 0.05, 0])), ...[0, 1, 2, 3].map((i) => box(1.9, 0.09, 0.2, WOOD, [0.1, 0.05 + (i > 1 ? 0.1 : 0), 0.25 + (i % 2) * 0.24], [0, i * 0.03, 0])), box(0.3, 0.14, 0.16, DARK, [-0.24, 0.67, -0.28], [0, 0.5, 0]), rod(0.02, 0.6, WOOD, [-0.24, 0.72, -0.28], [Math.PI / 2, 0.5, 0], 8)], head: [] });
/** Joins the wall arm to the footing on the battlements. */
const wallPost = () => [rod(0.115, 1.36, STEEL, [0, 0.98, 0]), rod(0.18, 0.11, DARK, [0, 0.4, 0]), rod(0.145, 0.12, BRASS, [0, 1.6, 0])];
/** What each stands as at each step, in two parts: what's fixed to the floor, and what turns, about the height it turns at. */
const SHAPES: Record<Machine, (step: number) => { foot: THREE.BufferGeometry[]; head: THREE.BufferGeometry[] }> = {
  sentry: (s) => ({
    foot: [...[0, 2.1, 4.2].flatMap((a) => [bar(0.045, STEEL, [Math.sin(a) * 0.62, 0.02, Math.cos(a) * 0.62], [0, 1.6, 0]), rod(0.1, 0.05, DARK, [Math.sin(a) * 0.62, 0.025, Math.cos(a) * 0.62])]), rod(0.09, 0.75, DARK, [0, 1.85, 0]), rod(0.17, 0.1, BRASS, [0, 2.18, 0]), rod(0.04, 0.7, STEEL, [0, 0.9, 0]), ...(s > 1 ? [box(0.42, 0.34, 0.3, OLIVE, [0, 0.5, 0]), box(0.44, 0.05, 0.32, DARK, [0, 0.69, 0])] : []), ...(s > 2 ? bags(0.86, 2, 9) : [])],
    head: [box(0.34, 0.3, 0.6, s > 2 ? DARK : OLIVE, [0, 0.02, 0.06]), box(0.2, 0.09, 0.3, STEEL, [0, 0.21, 0.08]), rod(0.055, 0.1, RED, [0, 0.16, -0.26], LIE), bit(new THREE.TorusGeometry(0.05, 0.006, 6, 20), BRASS, [0, 0.42, -0.3]), rod(0.005, 0.24, BRASS, [0, 0.25, -0.3]), ...[-0.1, 0.1].flatMap((x) => [bar(0.02, DARK, [x, 0, 0.34], [x, 0.03, 0.56]), rod(0.026, 0.13, WOOD, [x, 0.04, 0.56])]), ...(s === 1 ? barrel(0, -0.02, -0.22, 0.75, 0.032) : s === 2 ? [-0.11, 0.11].flatMap((x) => barrel(x, -0.02, -0.22, 0.85, 0.032)) : [-0.13, 0.13].flatMap((x) => [-0.09, 0.09].flatMap((y) => barrel(x, y, -0.22, 0.95, 0.034)))), rod(0.17, 0.2, BRASS, [0.28, -0.02, 0.1], [0, 0, Math.PI / 2], 16), ...(s > 1 ? [rod(0.17, 0.2, BRASS, [-0.28, -0.02, 0.1], [0, 0, Math.PI / 2], 16)] : []), ...(s > 2 ? [box(0.05, 0.46, 0.7, STEEL, [0.42, 0.04, -0.05], [0, 0.12, 0]), box(0.05, 0.46, 0.7, STEEL, [-0.42, 0.04, -0.05], [0, -0.12, 0])] : [])],
  }),
  gun: (s) => ({
    foot: [rod(0.62, 0.12, DARK, [0, 0.06, 0], undefined, 20, 0.58), rod(0.26, 1.7, STEEL, [0, 0.95, 0], undefined, 16, 0.15), rod(0.2, 0.16, BRASS, [0, 1.84, 0], undefined, 16), bar(0.06, DARK, [0.2, 1.88, 0], [0.24, 2.3, 0]), bar(0.06, DARK, [-0.2, 1.88, 0], [-0.24, 2.3, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => rod(0.035, 0.05, BRASS, [Math.sin(k * 1.047) * 0.48, 0.14, Math.cos(k * 1.047) * 0.48])), ...(s > 1 ? bags(0.78, 2, 8) : [])],
    // you look over the top of it, between the two plates
    head: [box(0.21, 0.2, 0.62, DARK, [0, -0.02, 0.1]), box(0.12, 0.04, 0.36, STEEL, [0, 0.1, 0.1]), rod(0.05, 0.56, BRASS, [0, 0, 0.02], [0, 0, Math.PI / 2]), ...(s === 1 ? [-0.085, 0.085].flatMap((x) => barrel(x, 0, -0.2, 1.25, 0.036)) : [-0.1, 0.1].flatMap((x) => [-0.08, 0.08].flatMap((y) => barrel(x, y, -0.2, 1.45, 0.036)))), box(0.36, 0.52, 0.035, OLIVE, [0.42, 0, -0.3], [0, -0.22, 0]), box(0.36, 0.52, 0.035, OLIVE, [-0.42, 0, -0.3], [0, 0.22, 0]), box(0.5, 0.2, 0.035, OLIVE, [0, -0.2, -0.34]), box(0.26, 0.2, 0.34, OLIVE, [-0.32, -0.12, 0.1]), bar(0.02, BRASS, [-0.2, 0.05, 0.1], [-0.13, 0.1, 0.1]), bar(0.022, DARK, [0.12, 0, 0.44], [0.12, 0.02, 0.62]), bar(0.022, DARK, [-0.12, 0, 0.44], [-0.12, 0.02, 0.62]), rod(0.028, 0.14, WOOD, [0.12, 0.03, 0.62]), rod(0.028, 0.14, WOOD, [-0.12, 0.03, 0.62]), bit(new THREE.TorusGeometry(0.05, 0.006, 6, 20), BRASS, [0, 0.42, -0.3]), rod(0.005, 0.3, BRASS, [0, 0.22, -0.3]), ...(s > 1 ? [box(0.05, 0.6, 0.5, STEEL, [0.7, -0.03, -0.12], [0, -0.1, 0]), box(0.05, 0.6, 0.5, STEEL, [-0.7, -0.03, -0.12], [0, 0.1, 0])] : []),
      ...(s > 2 ? [box(0.2, 0.16, 0.24, DARK, [0.43, 0.32, -0.3]), rod(0.065, 0.09, BRASS, [0.43, 0.32, -0.42], LIE), rod(0.044, 0.035, 0x65c4af, [0.43, 0.32, -0.466], LIE)] : [])],
  }),
  bucket: () => ({
    foot: [box(0.62, 0.22, 0.53, WOOD, [0, 0.11, 0]), box(0.48, 0.14, 0.44, STEEL, [0, 0.29, 0]), ...wallPost()],
    head: [
      bit(new THREE.CylinderGeometry(0.44, 0.31, 0.64, 12, 1, true), STEEL, [0, 0.16, 0]),
      rod(0.32, 0.06, DARK, [0, -0.14, 0]), rod(0.39, 0.02, 0x629da4, [0, 0.31, 0]),
      bit(new THREE.TorusGeometry(0.44, 0.035, 6, 16), DARK, [0, 0.48, 0], [Math.PI / 2, 0, 0]),
      rod(0.045, 1, BRASS, [0, 0.05, 0], [0, 0, Math.PI / 2]),
    ],
  }),
  grenade: () => ({
    foot: [box(0.58, 0.28, 0.52, OLIVE, [0, 0.17, 0]), box(0.61, 0.05, 0.55, DARK, [0, 0.33, 0]), ...wallPost()],
    head: [
      box(0.48, 0.35, 0.64, OLIVE, [0, -0.04, 0.09]), rod(0.15, 0.78, STEEL, [0, 0.04, -0.42], LIE),
      rod(0.17, 0.2, DARK, [0, 0.04, -0.79], LIE), rod(0.093, 0.022, IRON, [0, 0.04, -0.895], LIE),
      rod(0.16, 0.065, BRASS, [0, 0.04, -0.34], LIE), box(0.28, 0.24, 0.42, DARK, [0.35, -0.04, 0.03]),
    ],
  }),
  bench: (s) => ({
    foot: [box(1.8, 0.08, 0.7, WOOD, [0, 0.9, 0]), ...[-0.8, 0.8].flatMap((x) => [-0.26, 0.26].map((z) => box(0.09, 0.88, 0.09, WOOD, [x, 0.44, z]))), box(1.6, 0.05, 0.55, WOOD, [0, 0.28, 0]), box(0.36, 0.2, 0.24, OLIVE, [-0.6, 1.04, 0.02], [0, 0.2, 0]), box(0.38, 0.03, 0.26, DARK, [-0.6, 1.15, 0.02], [0, 0.2, 0]), box(0.44, 0.26, 0.32, OLIVE, [-0.45, 0.44, 0]), box(0.44, 0.26, 0.32, CLOTH, [0.2, 0.44, 0], [0, 0.12, 0]), ...Array.from({ length: 9 }, (_, i) => rod(0.018, 0.11, BRASS, [-0.18 + (i % 3) * 0.06, 0.995, -0.08 + Math.floor(i / 3) * 0.06], undefined, 7, 0.009)), box(0.14, 0.12, 0.2, DARK, [0.62, 1, 0.12]), box(0.05, 0.12, 0.26, STEEL, [0.62, 1.08, 0.1]),
      ...(s > 1 ? [box(0.1, 0.5, 0.1, RED, [0.3, 1.19, -0.12]), bar(0.022, STEEL, [0.3, 1.38, -0.1], [0.56, 1.56, 0.02]), rod(0.04, 0.08, DARK, [0.58, 1.58, 0.03]), rod(0.09, 0.2, BRASS, [0.3, 1.52, -0.12]), box(1.8, 0.9, 0.05, WOOD, [0, 1.4, -0.33]), ...[-0.55, -0.25, 0.7].map((x) => box(0.05, 0.4, 0.04, DARK, [x, 1.5, -0.28], [0, 0, 0.12]))] : []),
      ...(s > 2 ? [box(0.62, 1.9, 0.5, OLIVE, [1.3, 0.95, 0]), box(0.02, 1.7, 0.42, DARK, [0.985, 0.95, 0]), box(0.02, 0.34, 0.1, 0xe8e2d4, [0.972, 1.3, 0]), box(0.02, 0.1, 0.34, 0xe8e2d4, [0.971, 1.3, 0]), box(0.02, 0.24, 0.06, RED, [0.966, 1.3, 0]), box(0.02, 0.06, 0.24, RED, [0.965, 1.3, 0]), box(2.5, 0.06, 0.9, CLOTH, [0.3, 2.12, 0.05], [0.12, 0, 0]), ...[-0.85, 1.55].map((x) => bar(0.03, WOOD, [x, 0, 0.4], [x, 2.08, 0.42]))] : [])],
    head: [],
  }),
  flag: (s) => ({
    foot: [box(1.1, 0.24, 1.1, 0x8b8272, [0, 0.12, 0]), box(0.76, 0.22, 0.76, 0x9a917f, [0, 0.35, 0]), rod(0.06, 4.6 + s, WOOD, [0, 2.7 + s / 2, 0], undefined, 12, 0.045), rod(0.1, 0.12, BRASS, [0, 5.05 + s, 0], undefined, 12, 0.02), ...(s > 1 ? [0, 1, 2, 3].map((k) => rod(0.13, 0.5, BRASS, [Math.sin(k * 1.571 + 0.785) * 0.66, 0.25, Math.cos(k * 1.571 + 0.785) * 0.66])) : []), ...(s > 2 ? bags(1.05, 2, 10) : [])],
    head: Array.from({ length: 9 }, (_, i) => box(0.23, 1 + s * 0.22, 0.02, i % 4 === 3 ? BRASS : s > 2 ? 0x7d1f24 : s > 1 ? 0x2c4a78 : 0xa8873f, [0.16 + i * 0.22, Math.sin(i) * 0.03, Math.sin(i * 0.9) * 0.09], [0, Math.cos(i * 0.9) * -0.35, 0])),
  }),
  horn: () => ({
    foot: [...[-0.42, 0.42].flatMap((x) => [bar(0.05, WOOD, [x - Math.sign(x) * 0.06, 1.32, 0], [x, 0, -0.34]), bar(0.05, WOOD, [x - Math.sign(x) * 0.06, 1.32, 0], [x, 0, 0.34]), rod(0.06, 0.1, BRASS, [x - Math.sign(x) * 0.06, 1.32, 0], [0, 0, Math.PI / 2], 12)]), bar(0.035, WOOD, [-0.4, 0.45, -0.22], [0.4, 0.45, -0.22]), bar(0.035, WOOD, [-0.4, 0.45, 0.22], [0.4, 0.45, 0.22])],
    head: [rod(0.032, 0.8, WOOD, [0, 0, 0], [0, 0, Math.PI / 2]), bit(ram(), 0x6b4a33, [0, 0.1, 0]), ...[0.12, 0.42, 0.7].map((t) => { const [p, r] = along(t); return bit(new THREE.TorusGeometry(r + 0.008, 0.016, 8, 24).rotateX(Math.atan2(-tangent(t).y, tangent(t).z)), BRASS, [0, p.y + 0.1, p.z]); }), bit(new THREE.TorusGeometry(along(0)[1], 0.014, 8, 28).rotateX(Math.atan2(-tangent(0).y, tangent(0).z)), 0xe8dcc0, [0, along(0)[0].y + 0.1, along(0)[0].z])],
  }),
  armory: (s) => ({
    foot: [box(2.1, 0.08, 0.62, WOOD, [0, 0.92, 0.12]), box(2, 0.86, 0.05, WOOD, [0, 0.46, 0.36]), ...[-0.98, 0.98].flatMap((x) => [box(0.09, 0.9, 0.5, WOOD, [x, 0.45, 0.12]), box(0.1, 2.3, 0.1, WOOD, [x, 1.15, -0.42])]), box(1.9, 1.1, 0.05, 0x5a4632, [0, 1.52, -0.42]), ...[1.24, 1.86].map((y) => box(1.84, 0.05, 0.12, DARK, [0, y, -0.36])),
      ...Array.from({ length: s + 3 }, (_, i) => { const x = ((i + 0.5) / (s + 3) - 0.5) * 1.7; return [box(0.055, 0.42, 0.05, WOOD, [x, 1.17, -0.31], [0, 0, 0.06]), rod(0.018, 0.72, DARK, [x, 1.68, -0.31]), box(0.05, 0.22, 0.06, DARK, [x, 1.44, -0.31]), ...(i % 2 ? [] : [rod(0.026, 0.24, STEEL, [x, 1.56, -0.25])])]; }).flat(),
      box(0.46, 0.2, 0.3, OLIVE, [-0.66, 1.06, 0.1], [0, 0.15, 0]), ...Array.from({ length: 7 }, (_, i) => rod(0.02, 0.12, BRASS, [0.1 + (i % 4) * 0.07, 1.02, 0.05 + (i > 3 ? 0.09 : 0)])), box(0.34, 0.03, 0.24, DARK, [0.72, 0.98, 0.12], [0, -0.2, 0]),
      ...(s > 1 ? [box(2.5, 0.05, 1.5, OLIVE, [0, 2.4, 0.05], [0.14, 0, 0]), ...[-1.1, 1.1].map((x) => bar(0.035, WOOD, [x, 0, 0.72], [x, 2.3, 0.74])), box(0.12, 0.16, 0.34, DARK, [0.45, 1.06, 0.14])] : []), ...(s > 2 ? [box(0.7, 0.62, 0.5, DARK, [-1.5, 0.31, 0]), box(0.72, 0.06, 0.52, BRASS, [-1.5, 0.64, 0]), ...bags(1.55, 1, 9)] : [])],
    head: [],
  }),
  medbay: (s) => ({
    foot: [...[-1.1, 1.1].flatMap((x) => [-0.8, 0.8].map((z) => bar(0.035, WOOD, [x, 0, z], [x, 1.9, z]))), bar(0.03, WOOD, [-1.15, 2.35, 0], [1.15, 2.35, 0]), ...[-1, 1].map((k) => box(2.4, 0.04, 1.02, 0xe8e2d4, [0, 2.12, k * 0.45], [k * 0.5, 0, 0])), box(2.2, 1.7, 0.03, 0xd8d0be, [0, 1, -0.84]),
      box(0.72, 0.72, 0.04, 0xf4f0e6, [0, 2.2, 0.96]), box(0.5, 0.15, 0.05, RED, [0, 2.2, 0.99]), box(0.15, 0.5, 0.05, RED, [0, 2.2, 0.99]),
      ...(s > 1 ? [-0.55, 0.55] : [-0.4]).flatMap((x) => [box(0.66, 0.07, 1.4, CLOTH, [x, 0.46, 0]), box(0.5, 0.1, 0.28, 0xf4f0e6, [x, 0.54, -0.5]), ...[-0.28, 0.28].flatMap((a) => [-0.6, 0.6].map((z) => box(0.05, 0.44, 0.05, WOOD, [x + a, 0.22, z])))]),
      ...(s > 1 ? [] : [box(0.5, 0.5, 0.4, 0xe8e2d4, [0.72, 0.25, -0.4]), box(0.3, 0.09, 0.02, RED, [0.72, 0.28, -0.19]), box(0.09, 0.3, 0.02, RED, [0.72, 0.28, -0.19])]), ...(s > 2 ? [box(0.5, 1.5, 0.4, 0xe8e2d4, [1.5, 0.75, -0.3]), box(0.3, 0.09, 0.02, RED, [1.5, 1.1, -0.09]), box(0.09, 0.3, 0.02, RED, [1.5, 1.1, -0.09]), rod(0.02, 1.6, STEEL, [0, 0.8, -0.55]), box(0.16, 0.26, 0.06, 0xc94a4a, [0, 1.5, -0.55])] : [])],
    head: [],
  }),
  tower: materials, farm: materials,
  radio: (s) => ({
    foot: [box(0.9, 0.08, 0.6, WOOD, [0, 0.72, 0]), ...[-0.38, 0.38].flatMap((x) => [-0.22, 0.22].map((z) => box(0.07, 0.7, 0.07, WOOD, [x, 0.35, z]))), box(0.56, 0.36, 0.34, OLIVE, [-0.1, 0.94, 0]), box(0.5, 0.28, 0.02, DARK, [-0.1, 0.95, 0.175]), ...[-0.26, -0.1, 0.06].map((x) => rod(0.035, 0.03, BRASS, [x, 0.88, 0.19], LIE)), box(0.2, 0.09, 0.02, 0xd8c06a, [-0.1, 1.02, 0.187]), rod(0.04, 0.2, DARK, [0.32, 0.8, 0.06], [0, 0.4, Math.PI / 2]), rod(0.045, 3.2, STEEL, [0.36, 1.6, -0.24]), ...[2.2, 2.6, 3].map((y, i) => bar(0.014, STEEL, [0.36 - 0.34 + i * 0.07, y, -0.24], [0.36 + 0.34 - i * 0.07, y, -0.24], 6)),
      ...(s > 1 ? [rod(0.11, 1.5, STEEL, [1.05, 0.75, -0.1]), rod(0.4, 0.08, DARK, [1.05, 0.04, -0.1]), box(0.4, 0.5, 0.34, DARK, [1.05, 0.33, 0.3]), box(0.3, 0.04, 0.02, 0x7fd8ff, [1.05, 0.46, 0.48]), box(0.3, 0.04, 0.02, 0x7fd8ff, [1.05, 0.36, 0.48])] : [])],
    head: s > 1 ? [bit(new THREE.SphereGeometry(0.62, 24, 8, 0, Math.PI * 2, 0, 0.95).scale(1, 0.62, 1), 0xb9bdb8, [0, -0.35, 0]), rod(0.02, 0.62, DARK, [0, 0.26, 0]), rod(0.05, 0.08, RED, [0, 0.58, 0])] : [],
  }),
};
// the dish is modelled the way a bowl lies, then opened upwards
const DISH = new THREE.Vector3(-1.05, 1.85, 0.1);
/** What a barricade gets on top of its stakes, so each step can be told from the far side of the field: pale iron straps, a cross and spikes at the second, and a wall of painted steel at the third. */
function armour(wide: number, tall: number, step: number): THREE.BufferGeometry[] {
  if (step < 2) return []; const n = Math.max(2, Math.round(wide * 1.2)), out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * wide; out.push(bar(0.08, WOOD, [x, 0.04, 1], [x, tall * 0.62, 0.14])); }
  if (step === 2) {
    for (const z of [-0.17, 0.17]) { for (const h of [0.16, 0.52, 0.88]) out.push(box(wide * 2, 0.24, 0.05, 0x8f989e, [0, tall * h, z])); out.push(bar(0.07, 0x8f989e, [-wide, tall * 0.16, z], [wide, tall * 0.88, z]), bar(0.07, 0x8f989e, [wide, tall * 0.16, z], [-wide, tall * 0.88, z])); }
    for (let i = 0, m = Math.round(wide * 3); i < m; i++) { const x = ((i + 0.5) / m - 0.5) * 2 * wide; for (const h of [0.16, 0.52]) out.push(bit(new THREE.ConeGeometry(0.06, 0.5, 6), IRON, [x, tall * h, -0.42], [-Math.PI / 2, 0, 0])); }
    return out;
  }
  const m = Math.max(2, Math.round(wide * 1.4)), w = (wide * 2) / m;
  for (const z of [-0.22, 0.22]) for (let i = 0; i < m; i++) { const x = (i + 0.5 - m / 2) * w; out.push(box(w * 0.96, tall * 1.04, 0.06, i % 2 ? 0x6f8291 : 0x7d909e, [x, tall * 0.52, z]), ...[0.08, 0.96].flatMap((k) => [-0.4, 0.4].map((o) => rod(0.045, 0.05, DARK, [x + o * w, tall * k, z * 1.15], LIE, 6)))); }
  for (const z of [-0.26, 0.26]) { const c = Math.round(wide * 5), s = (wide * 2) / c; for (let i = 0; i < c; i++) out.push(box(s, 0.34, 0.03, i % 2 ? 0x1c1c1c : 0xe0a920, [(i + 0.5 - c / 2) * s, tall * 0.55, z])); }
  for (let i = 0, k = Math.round(wide * 3); i < k; i++) out.push(bit(new THREE.ConeGeometry(0.07, 0.42, 6), STEEL, [((i + 0.5) / k - 0.5) * 2 * wide, tall * 1.04 + 0.2, 0]));
  return out;
}
/** What one up on a wall stands on: an arm out over the battlements with a brace under it, a weight behind to balance it and a post up at the far end. It all stays below the gun, out of the way of whoever looks along it. */
const boom = () => { const y = HEIGHT.gun + ARM.up - 0.7; return [rod(0.1, y - 1.6, STEEL, [0, (y + 1.6) / 2, 0]), bar(0.075, OLIVE, [0, y, 0.6], [0, y, -ARM.out - 0.08]), bar(0.04, STEEL, [0, y - 0.6, 0], [0, y, -0.65]), rod(0.14, 0.18, BRASS, [0, y, 0]), box(0.34, 0.3, 0.3, DARK, [0, y, 0.6]), rod(0.06, 0.62, STEEL, [0, y + 0.31, -ARM.out]), rod(0.12, 0.08, BRASS, [0, y + 0.1, -ARM.out])]; };
/** Where whoever is at a gun stands: a grating on an arm off the column, with a rail behind it. Its foot is at the height it hangs at with the gun level. */
const stand = () => [box(0.62, 0.05, 0.56, DARK, [0, 0, 0.9]), box(0.66, 0.07, 0.05, BRASS, [0, 0.02, 0.63]), ...[-0.24, 0.24].flatMap((x) => [bar(0.035, STEEL, [x * 0.5, 0.62, 0.08], [x, 0.03, 0.72]), bar(0.022, STEEL, [x * 1.2, 0, 1.15], [x * 1.2, 0.86, 1.15])]), bar(0.03, WOOD, [-0.3, 0.86, 1.15], [0.3, 0.86, 1.15]), bar(0.018, STEEL, [-0.29, 0.45, 1.15], [0.29, 0.45, 1.15]), rod(0.2, 0.12, BRASS, [0, 0.62, 0], undefined, 16), ...[-0.25, -0.55].map((y) => bar(0.02, STEEL, [-0.2, y, 1.12], [0.2, y, 1.12])), ...[-0.2, 0.2].map((x) => bar(0.018, STEEL, [x, 0, 1.12], [x, -0.7, 1.12]))];

const shapes = new Map<string, THREE.BufferGeometry | null>();
const shape = (key: string, make: () => THREE.BufferGeometry[]) => { let g = shapes.get(key); if (g === undefined) { const all = make(); shapes.set(key, (g = all.length ? mergeGeometries(all) : null)); } return g; };
/** Benches and radios are modelled with their fronts toward you, and stand with them the way they face. */
const part = (kind: Machine, step: number, which: "foot" | "head") => shape(`${kind}${step}${which}`, () => { const g = SHAPES[kind](step)[which]; return kind === "radio" && which === "head" ? g.map((q, i) => (i ? q : q.rotateX(Math.PI))) : kind === "bench" || kind === "radio" || kind === "armory" || kind === "medbay" ? g.map((q) => q.rotateY(Math.PI)) : g; });
/** Where whoever fires a gun has their eyes, from what it turns on: metres over it and behind it. They swing with the gun, so looking down over a wall lifts you to see past the edge. */
export const EYES = { over: 0.42, back: 0.85 }, EYE = 1.62;
/** The same with the gun tipped by `pitch`. */
export const perched = (pitch: number) => { const c = Math.cos(pitch), s = Math.sin(pitch); return { up: EYES.over * c - EYES.back * s, back: EYES.over * s + EYES.back * c }; };
/** Metres from which a spot with nothing on it shows what could be. */
const HINT = 9;
/** Seconds a horn is blown for. */
const BLAST = 2.7;
/** Seconds something takes to go up. */
const RISE = 0.4;
const ease = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;

interface Stand { root: THREE.Group; foot: THREE.Mesh; head: THREE.Mesh; /** what whoever is at it stands on */ seat: THREE.Mesh | null; level: number; up: boolean; grew: number; yaw: number; pitch: number }
/** What's been built as it stands in the world, the spots where more could go, and the mark where a strike is about to fall. It reads the works and changes nothing. */
export class Worksite {
  readonly group = new THREE.Group(); private stands: Stand[]; private rings: THREE.InstancedMesh; private ring: THREE.Mesh; private beam: THREE.Mesh; private t = 0; private shown = -1; private stages: THREE.Group[] = []; private fire: THREE.MeshBasicMaterial;
  private ghost: THREE.Mesh; private made: THREE.Material[];
  private weak: WeakPlaces; private camp: Campfire | null = null;
  /** @param crumbled a bit has come out of a wall */
  constructor(private works: Works, crumbled: (w: Ward) => void = () => {}) {
    this.weak = new WeakPlaces(works.wards.list.filter((w) => w.plan.wall), new THREE.Vector3(...baseOf(works.site)!.core), crumbled); this.group.add(this.weak.group); if (works.fire) this.group.add((this.camp = new Campfire(works.fire)).mesh);
    const metal = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25, side: THREE.DoubleSide }), "prop"), glow = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o }), paint = glow({ color: 0xffffff, opacity: 0.8 }), hot = glow({ color: 0xff5a2a, opacity: 0.85, side: THREE.DoubleSide, depthTest: false }), ghost = glow({ color: 0xffd27a, opacity: 0.2 }); this.fire = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.made = [metal, paint, hot, ghost, this.fire];
    // what a castle puts on hangs off its own walls, so nothing before it wears any
    for (const [n, make] of works.grown ? STAGED.entries() : []) { const { solid, lit: burning } = make(), g = new THREE.Group(); [[solid, metal], [burning, this.fire]].forEach(([parts, mat]) => { const all = parts as THREE.BufferGeometry[]; if (!all.length) return; const m = new THREE.Mesh(shape(`stage${n}:${(mat as THREE.Material).id}`, () => all)!, mat as THREE.Material); // the last step is plates flat on walls and thin wire, whose shadows nobody would miss and every frame would pay for
      if (mat === metal && n < 2) { m.castShadow = true; m.layers.enable(LAYER.dynShadow); } m.matrixAutoUpdate = false; g.add(m); }); g.visible = false; this.stages.push(g); this.group.add(g); }
    const flat = new THREE.RingGeometry(0.46, 0.56, 40).rotateX(-Math.PI / 2), none = new THREE.BufferGeometry();
    this.stands = works.plots.map((p, i) => {
      const root = new THREE.Group(), foot = new THREE.Mesh(none, metal), head = new THREE.Mesh(none, metal); root.position.copy(p.at); root.rotation.y = isMachine(p.kind) ? p.yaw : Math.atan2(-works.wards.list[i]!.block.uz, works.wards.list[i]!.block.ux); root.add(foot, head); root.visible = false; const seat = p.kind === "gun" || p.kind === "sentry" ? new THREE.Mesh(shape("stand", stand)!, metal) : null; if (seat) { seat.castShadow = true; seat.layers.enable(LAYER.dynShadow); root.add(seat); }
      if (p.kind === "radio") { head.position.copy(DISH); head.rotation.x = 0.5; } else head.position.y = p.kind === "flag" ? 5 : p.kind === "horn" ? 1.32 : 0; if (seat || p.kind === "bucket" || p.kind === "grenade") hung(p.kind, p.over, head.position); if (p.over) { const arm = new THREE.Mesh(shape("arm", boom)!, metal); arm.castShadow = true; arm.layers.enable(LAYER.dynShadow); root.add(arm); } head.rotation.order = "YXZ"; for (const m of [foot, head]) { m.castShadow = true; m.layers.enable(LAYER.dynShadow); } this.group.add(root); return { root, foot, head, seat, level: 0, up: false, grew: 1, yaw: 0, pitch: 0 };
    });
    this.rings = new THREE.InstancedMesh(flat, paint, works.plots.length); this.rings.frustumCulled = false; works.plots.forEach((p, i) => { this.rings.setMatrixAt(i, isWall(p.kind) ? M.makeScale(0, 0, 0) : M.makeTranslation(p.at.x, p.at.y + 0.04, p.at.z)); this.rings.setColorAt(i, C.setHex(0xffffff)); });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), hot); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 160, 8, 1, true).translate(0, 80, 0), hot); this.ghost = new THREE.Mesh(none, ghost);
    for (const m of [this.ring, this.beam, this.ghost]) { m.visible = false; m.frustumCulled = false; } this.group.add(this.rings, this.ring, this.beam, this.ghost);
  }
  /** When each horn or bucket last moved. */ private moved = new Map<number, number>();
  swing(i: number) { this.moved.set(i, this.t); }
  /** Where a machine's barrels point from, and the way they point just now. */
  muzzle(i: number, out: THREE.Vector3, dir: THREE.Vector3, long: number) { const s = this.stands[i]!, yaw = s.root.rotation.y + s.yaw; dir.set(-Math.sin(yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(yaw) * Math.cos(s.pitch)); return out.copy(s.head.position).applyAxisAngle(UP, s.root.rotation.y).add(s.root.position).addScaledVector(dir, long); }
  /** Shows where a strike is about to land, `wide` metres from its middle to its edge, or puts the mark away. */
  mark(at: THREE.Vector3 | null, wide = 0) { for (const m of [this.ring, this.beam]) { m.visible = !!at; if (at) m.position.copy(at).setY(at.y + 0.12); } this.ring.scale.setScalar(wide || 1); }
  /** @param from where you are @param look the way each gun with somebody on it points, by plot, and where each turret's mark is */
  update(dt: number, from: THREE.Vector3, look: (i: number) => { yaw: number; pitch: number } | THREE.Vector3 | null) {
    this.t += dt; const { works } = this; this.stages.forEach((g, i) => (g.visible = works.stage >= STAGE.castle + i)); this.fire.color.setScalar(blaze(this.t)); let near = -1, nd = HINT; this.weak.update(); this.camp?.update(this.t);
    this.stands.forEach((s, i) => {
      const p = works.plots[i]!; if (isWall(p.kind)) return; const w = works.wards.list[i]!, /* a flag is as grand as the place is, and there from the first time it goes up */ level = p.kind === "flag" && works.raised ? Math.max(1, works.stage) : works.levels[i]!, up = w.hp > 0;
      if (level !== s.level) { s.level = level; s.grew = 0; const g = isMachine(p.kind) ? [part(p.kind, level || 1, "foot"), part(p.kind, level || 1, "head")] : [shape(`ward${i}:${level}`, () => armour(w.plan.wide, w.plan.tall, level)), null]; [s.foot, s.head].forEach((m, k) => { m.visible = !!g[k]; if (g[k]) m.geometry = g[k]!; }); }
      s.root.visible = level > 0 && (up || isMachine(p.kind)) && !(isRuin(p.kind) && works.has(p.kind)); if (s.grew < 1) { s.grew = Math.min(1, s.grew + dt / RISE); s.root.scale.y = Math.max(0.02, ease(s.grew)); }
      if (up !== s.up) { s.up = up; /* a wreck slumps and hangs its head */ if (isMachine(p.kind)) s.root.rotation.z = up || !level ? 0 : 0.34; }
      if (p.kind === "sentry" || p.kind === "gun" || p.kind === "grenade") {
        const to = up ? look(i) : null;
        let yaw = s.yaw, pitch = up ? 0 : -0.7;
        if (to instanceof THREE.Vector3) {
          P.copy(to).sub(this.muzzle(i, Q, D, 0));
          yaw = Math.atan2(-P.x, -P.z) - s.root.rotation.y;
          pitch = Math.atan2(P.y, Math.hypot(P.x, P.z));
        } else if (to) {
          yaw = to.yaw - s.root.rotation.y;
          pitch = to.pitch;
        } else if (up && (p.kind === "grenade" || works.mount(i)?.auto)) yaw = Math.sin(this.t * 0.5 + i) * 0.7;
        const k = to && !(to instanceof THREE.Vector3) && p.kind === "gun" ? 1 : 1 - Math.exp(-(to ? 16 : 2.5) * dt); s.yaw += Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * k; s.pitch += (pitch - s.pitch) * k; s.head.rotation.set(s.pitch, s.yaw, 0); if (s.seat) { const e = perched(s.pitch); s.seat.rotation.y = s.yaw; s.seat.position.set(Math.sin(s.yaw) * (e.back - EYES.back) * 0.6, e.up - EYE - 0.05, Math.cos(s.yaw) * (e.back - EYES.back) * 0.6).add(s.head.position); /* whoever is on it would have it between them and what is right below */ s.seat.visible = up && !(to && !(to instanceof THREE.Vector3) && this.muzzle(i, Q, D, 0).distanceTo(from) < 2.2); }
      } else if (p.kind === "bucket") {
        const age = THREE.MathUtils.clamp((this.t - (this.moved.get(i) ?? -9)) / 1.1, 0, 1);
        s.head.rotation.x = up ? -1.85 * Math.sin(Math.PI * age) : -0.7;
      } else if (p.kind === "horn") { const k = Math.max(0, 1 - (this.t - (this.moved.get(i) ?? -9)) / BLAST); s.head.rotation.x = 0.4 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) + (k > 0 ? Math.sin(this.t * 60) * 0.012 : 0); } else if (p.kind === "radio" && up) s.head.rotation.y = this.t * 0.25; else if (p.kind === "flag") { s.head.position.y = 4.2 + level; s.head.rotation.y = 0.5 + Math.sin(this.t * 0.9) * 0.2; }
      const d = p.at.distanceTo(from), show = level === 0; if (show && d < nd) { nd = d; near = i; }
      const e = this.rings.instanceMatrix.array as Float32Array, size = show ? 1 : 0; if (e[i * 16] !== size) { e[i * 16] = e[i * 16 + 10] = size; this.rings.instanceMatrix.needsUpdate = true; }
      this.rings.setColorAt(i, show && !works.job(i)?.wave && works.money >= (works.job(i)?.price ?? 1e9) ? C.setRGB(2.2, 1.5, 0.45) : C.setRGB(0.5, 0.48, 0.44));
    });
    this.rings.instanceColor!.needsUpdate = true;
    if (near !== this.shown) { this.shown = near; this.ghost.visible = near >= 0; if (near >= 0) { const s = this.stands[near]!, p = works.plots[near]!, w = works.wards.list[near]!; this.ghost.position.copy(s.root.position); this.ghost.rotation.copy(s.root.rotation); this.ghost.geometry = isMachine(p.kind) ? shape(`${p.kind}ghost${p.over ? "over" : ""}`, () => { const g = part(p.kind as Machine, 1, "foot")!.clone(), h = part(p.kind as Machine, 1, "head")?.clone(); return h ? [g, h.translate(...hung(p.kind, p.over, P).toArray()), ...(p.over ? boom() : [])] : [g]; })! : shape(`ghost${near}`, () => [box(w.plan.wide * 2, w.plan.tall, 0.2, 0xffffff, [0, w.plan.tall / 2, 0])])!; } }
    if (near >= 0) (this.ghost.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.07 * Math.sin(this.t * 3);
  }
  drop() { this.weak.drop(); this.camp?.drop(); this.rings.dispose(); for (const m of this.made) m.dispose(); for (const m of [this.rings, this.ring, this.beam]) m.geometry.dispose(); }
}
