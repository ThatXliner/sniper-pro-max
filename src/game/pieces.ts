import * as THREE from "three";

/** Shapes in one colour each, to be merged into one piece of scenery that draws in a single go. */
export const STEEL = 0x4a5157, DARK = 0x24282c, BRASS = 0xb08a3c, OLIVE = 0x5a6040, WOOD = 0x6f4f31, CLOTH = 0x8a7a58, RED = 0x9c3526, IRON = 0x3a3533;
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
export type V3 = readonly [number, number, number];
/** One piece of something, all one colour, turned and put where it goes. */
export function bit(g: THREE.BufferGeometry, hex: number, at: V3, turn: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute("position").count, c = C.setHex(hex).toArray(), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(c, i * 3);
  o.setAttribute("color", new THREE.BufferAttribute(col, 3)); o.deleteAttribute("uv"); return o.applyMatrix4(M.compose(P.set(...at), Q.setFromEuler(E.set(...turn, "YXZ")), S));
}
export const box = (w: number, h: number, d: number, hex: number, at: V3, turn?: V3) => bit(new THREE.BoxGeometry(w, h, d), hex, at, turn);
export const rod = (r: number, l: number, hex: number, at: V3, turn?: V3, n = 12, top = r) => bit(new THREE.CylinderGeometry(top, r, l, n), hex, at, turn);
/** A round bar from one place to another. */
export const bar = (r: number, hex: number, a: V3, b: V3, n = 8) => { const u = P.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = u.length(), g = new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(Q.setFromUnitVectors(UP, u.divideScalar(l))); return bit(g, hex, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); };
export const LIE: V3 = [Math.PI / 2, 0, 0];
/** A barrel along -z from `z`, with the jacket round its near half. */
export const barrel = (x: number, y: number, z: number, l: number, r: number) => [rod(r, l, DARK, [x, y, z - l / 2], LIE), rod(r * 1.75, l * 0.5, STEEL, [x, y, z - l * 0.27], LIE), rod(r * 1.6, 0.09, DARK, [x, y, z - l], LIE)];
export const bags = (r: number, rows: number, n: number) => Array.from({ length: rows * n }, (_, i) => { const row = Math.floor(i / n), a = ((i % n) + (row % 2) / 2) * ((Math.PI * 2) / n); return bit(new THREE.CapsuleGeometry(0.12, 0.3, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.72, 1), CLOTH, [Math.sin(a) * r, 0.09 + row * 0.16, Math.cos(a) * r], [0, a, 0]); });
