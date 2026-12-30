import * as THREE from "three";
import { BRASS, CLOTH, DARK, IRON, LIE, OLIVE, RED, STEEL, WOOD, bags, bar, bit, box, rod, type V3 } from "./pieces";

/** What a castle gains at each step of its flag, as shapes to be merged: things the light falls on, and things that burn or shine by themselves. */
export interface Dressing { solid: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[] }
type G = THREE.BufferGeometry;
const OCHRE = 0xc08a2e, SLATE = 0x37506e, MAROON = 0x7d1f24, PALE = 0x9aa3a8, FLAME = 0xff7a1c, LAMP = 0xfff2cf;
/** The gatehouse and what flanks it on the drawbridge map: its front, the round towers either side with the floor and rim of each, the corner towers, and the keep. */
const FRONT = -1.52, TOWER = { x: 9.3, z: -2.9, r: 3, floor: 12.2 }, CORNER = { x: 35, z: 0.8, floor: 10.5, front: -3.55 }, KEEP = { front: 44, top: 14.1 }, SIDES = [-1, 1] as const;
const move = (parts: G[], x: number, y: number, z: number, yaw = 0) => parts.map((g) => g.rotateY(yaw).translate(x, y, z));
/** A cloth hung down a wall, `tall` long, with its foot cut to a point. It faces -z. */
const banner = (x: number, top: number, z: number, wide: number, tall: number, hex: number, trim: number): G[] => {
  const s = new THREE.Shape([[-wide / 2, 0], [wide / 2, 0], [wide / 2, -tall], [0, -tall - wide * 0.45], [-wide / 2, -tall]].map(([a, b]) => new THREE.Vector2(a, b))), d = wide * 0.27;
  return [bit(new THREE.ShapeGeometry(s).rotateY(Math.PI), hex, [x, top, z - 0.06]), box(wide * 0.12, tall, 0.02, trim, [x - wide * 0.36, top - tall / 2, z - 0.08]), box(wide * 0.12, tall, 0.02, trim, [x + wide * 0.36, top - tall / 2, z - 0.08]), box(d * 1.5, d * 1.5, 0.02, trim, [x, top - tall * 0.5, z - 0.08], [0, 0, Math.PI / 4]), box(d * 0.8, d * 0.8, 0.02, hex, [x, top - tall * 0.5, z - 0.095], [0, 0, Math.PI / 4]), rod(0.05, wide + 0.3, WOOD, [x, top + 0.02, z - 0.08], [0, 0, Math.PI / 2])];
};
/** An iron basket of fire on legs. */
const brazier = (x: number, y: number, z: number, k = 1): { solid: G[]; lit: G[] } => ({
  solid: [...[0, 2.1, 4.2].map((a) => bar(0.035 * k, IRON, [x + Math.sin(a) * 0.36 * k, y, z + Math.cos(a) * 0.36 * k], [x + Math.sin(a) * 0.2 * k, y + 1.1 * k, z + Math.cos(a) * 0.2 * k])), rod(0.22 * k, 0.34 * k, IRON, [x, y + 1.15 * k, z], undefined, 10, 0.36 * k)],
  lit: [bit(new THREE.ConeGeometry(0.27 * k, 0.75 * k, 7), FLAME, [x, y + 1.62 * k, z]), bit(new THREE.ConeGeometry(0.16 * k, 0.5 * k, 7), 0xffc24a, [x + 0.1 * k, y + 1.55 * k, z - 0.1 * k], [0.15, 0, -0.12]), bit(new THREE.ConeGeometry(0.15 * k, 0.55 * k, 7), 0xffa22e, [x - 0.12 * k, y + 1.55 * k, z + 0.06 * k], [-0.1, 0, 0.15])],
});
/** Sharpened logs crossed through a beam, laid from `a` to `b`. */
const spikes = (a: V3, b: V3): G[] => { const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.55)), out = [bar(0.09, WOOD, [a[0], a[1] + 0.62, a[2]], [b[0], b[1] + 0.62, b[2]])]; for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k, s = i % 2 ? 1 : -1; out.push(bit(new THREE.CylinderGeometry(0.015, 0.075, 1.9, 6), i % 3 ? WOOD : 0x86613c, [x, y + 0.62, z], [-s * 0.85, 0, 0])); } return out; };
const crates = (x: number, y: number, z: number, yaw: number): G[] => move([box(0.9, 0.8, 0.9, WOOD, [0, 0.4, 0]), box(0.94, 0.08, 0.94, DARK, [0, 0.62, 0]), box(0.8, 0.7, 0.8, 0x86613c, [1, 0.35, 0.1], [0, 0.3, 0]), box(0.7, 0.6, 0.7, OLIVE, [0.3, 1.1, 0], [0, -0.25, 0]), rod(0.3, 0.8, 0x7a5636, [-0.85, 0.4, 0.1], undefined, 14), rod(0.315, 0.06, DARK, [-0.85, 0.6, 0.1], undefined, 14)], x, y, z, yaw);
/** A ridge tent, open toward +z. */
const tent = (x: number, y: number, z: number, yaw: number, hex: number): G[] => move([...SIDES.map((s) => box(1.95, 0.03, 3, hex, [s * 0.68, 0.76, 0], [0, 0, -s * 0.84])), bar(0.04, WOOD, [0, 1.5, -1.6], [0, 1.5, 1.6]), ...SIDES.map((s) => bar(0.04, WOOD, [0, 0, s * 1.45], [0, 1.55, s * 1.45])), box(1.1, 0.16, 2, CLOTH, [0, 0.1, 0])], x, y, z, yaw);
/** A lamp on a mast that looks out over the field, `turn` to one side. */
const flood = (x: number, y: number, z: number, turn: number, tall: number): Dressing => {
  const head: V3 = [x, y + tall, z], tip = -0.32;
  return { solid: [bar(0.07, STEEL, [x, y, z], head), bar(0.03, STEEL, [x - 0.7, y, z + 0.5], [x, y + tall * 0.7, z]), bar(0.03, STEEL, [x + 0.7, y, z + 0.5], [x, y + tall * 0.7, z]), ...SIDES.map((s) => bit(new THREE.CylinderGeometry(0.42, 0.26, 0.42, 16).rotateX(-Math.PI / 2 + tip).translate(s * 0.48, 0, 0).rotateY(turn), DARK, head)), bit(new THREE.BoxGeometry(1.5, 0.1, 0.1).rotateY(turn), STEEL, head)],
    lit: SIDES.map((s) => bit(new THREE.CircleGeometry(0.37, 18).rotateY(Math.PI).translate(0, 0, -0.225).rotateX(tip).translate(s * 0.48, 0, 0).rotateY(turn), LAMP, head)) };
};
const join = (...ds: Partial<Dressing>[]): Dressing => ({ solid: ds.flatMap((d) => d.solid ?? []), lit: ds.flatMap((d) => d.lit ?? []) });

/** A timber gallery hung across the gatehouse. It stays under the battlements, so nothing you'd shoot at from the roof is behind it. */
const gallery = (): G[] => {
  const n = 16, out: G[] = []; for (let i = 0; i < n; i++) out.push(box(12.6 / n - 0.03, 1.5, 0.07, i % 2 ? WOOD : 0x7b5937, [(i + 0.5 - n / 2) * (12.6 / n), 10.3, FRONT - 1.05]));
  out.push(box(12.8, 0.12, 1.2, WOOD, [0, 9.55, FRONT - 0.55]), box(12.9, 0.1, 1.5, SLATE, [0, 11.2, FRONT - 0.62], [-0.3, 0, 0])); for (let i = 0; i < 6; i++) { const px = -5.8 + i * 2.32; out.push(bar(0.09, WOOD, [px, 8, FRONT], [px, 9.5, FRONT - 1]), box(0.5, 0.18, 0.04, 0x15110d, [px + 1.1 - 0.02, 10.5, FRONT - 1.1])); } return out;
};

/** Held: somebody lives here again. Colours on the walls, a gallery over the gate, fires below it, spikes in the field and a camp in the yard. */
const held = () => join(
  { solid: [...gallery(), ...SIDES.flatMap((s) => [...banner(s * 4.5, 9.3, FRONT, 1.5, 4.2, OCHRE, 0x3a2a18), ...banner(s * CORNER.x, 10.6, CORNER.front, 2.4, 5.6, OCHRE, 0x3a2a18), ...banner(s * 5, 11.6, KEEP.front, 2, 5.4, OCHRE, 0x3a2a18)]),
    ...spikes([4.2, 0, -13.5], [15, 0, -14.5]), ...spikes([-4.2, 0, -13.5], [-11.5, 0, -14.5]), ...spikes([5, 0, -19.5], [12, 0, -21]), ...spikes([-5, 0, -19.5], [-12, 0, -21]), ...crates(9.6, 0, 12.6, 0.1), ...crates(-5.6, 0, 27.4, 1.2), ...tent(7.6, 0, 38, -0.6, CLOTH), ...tent(-7.4, 0, 39, 0.5, 0x9c8c66)] },
  brazier(-3.4, 0, -11.4), brazier(3.4, 0, -11.4), brazier(-6.2, 0, 12.6), brazier(6.6, 0, 12.6), brazier(-6, 0, 42.4), brazier(6, 0, 42.4),
);
/** Fortified: carpenters have been. Roofs over the towers, frames in the breach. */
const fortified = () => {
  const { x, z, r, floor } = TOWER, solid: G[] = [];
  for (const s of SIDES) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; solid.push(bar(0.1, WOOD, [s * x + Math.sin(a) * (r - 0.45), floor, z + Math.cos(a) * (r - 0.45)], [s * x + Math.sin(a) * (r - 0.45), floor + 4.3, z + Math.cos(a) * (r - 0.45)])); }
    solid.push(bit(new THREE.ConeGeometry(r + 0.95, 4.4, 20), SLATE, [s * x, floor + 6.4, z]), bit(new THREE.CylinderGeometry(r + 1.02, r + 1.02, 0.16, 20), 0x263a50, [s * x, floor + 4.2, z]), rod(0.05, 1.5, BRASS, [s * x, floor + 9.2, z], undefined, 8, 0.02));
    // a hipped roof on eight posts over each corner tower
    const cx = s * CORNER.x, cz = CORNER.z, y = CORNER.floor; for (const a of [-3.3, 0, 3.3]) for (const b of [-3.6, 3.6]) solid.push(bar(0.13, WOOD, [cx + a, y, cz + b], [cx + a, y + 5, cz + b])); solid.push(bit(new THREE.ConeGeometry(6.6, 3.6, 4).rotateY(Math.PI / 4), SLATE, [cx, y + 6.8, cz]), box(9.4, 0.18, 9.4, 0x263a50, [cx, y + 4.95, cz]));
  }
  for (const [a, b] of [[17.5, 20.2], [23.8, 26.5]] as const) { solid.push(box(0.3, 5.2, 0.3, WOOD, [a, 4.4, 0.4]), box(0.3, 5.2, 0.3, WOOD, [b, 4.4, 0.4]), box(b - a + 0.7, 0.34, 0.36, WOOD, [(a + b) / 2, 6.9, 0.4]), box(b - a + 0.4, 0.2, 0.28, 0x86613c, [(a + b) / 2, 4.75, 0.4]), bar(0.08, 0x86613c, [a, 4.8, 0.4], [b, 6.8, 0.4]), bar(0.08, 0x86613c, [b, 4.8, 0.4], [a, 6.8, 0.4])); }
  solid.push(...spikes([14, 0, -9.5], [16.5, 0, -10]), ...spikes([27, 0, -9.6], [33, 0, -10.5]), ...spikes([18, 0, -24], [29, 0, -25]));
  return join({ solid }, brazier(-1.9, floor - 1.7, 4.6, 1.2));
};
/** Stronghold: steel over the stone, lamps over the field, colours you can see from the camp. */
const stronghold = () => {
  const solid: G[] = [], plate = (x: number, y: number, w: number, h: number, z: number, i: number) => solid.push(box(w * 0.97, h * 0.97, 0.08, i % 2 ? 0x6f8291 : 0x8496a3, [x, y, z - 0.05]), ...[-0.42, 0.42].flatMap((a) => [-0.42, 0.42].map((b) => rod(0.05, 0.05, DARK, [x + a * w, y + b * h, z - 0.1], LIE, 6))));
  for (const s of SIDES) { for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) plate(s * (2.95 + i * 1.3), 1 + k * 1.9, 1.3, 1.9, FRONT, i + k); for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) plate(s * CORNER.x + (i - 2) * 1.5, 1 + k * 1.9, 1.5, 1.9, CORNER.front, i + k); solid.push(...banner(s * 4.5, 9.3, FRONT - 0.06, 1.8, 4.6, MAROON, BRASS), ...banner(s * CORNER.x, 10.6, CORNER.front - 0.06, 3, 6.2, MAROON, BRASS), ...banner(s * 5, 11.6, KEEP.front - 0.06, 2.5, 6, MAROON, BRASS)); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) plate(21.35 + i * 1.3, 3.2 + k * 1.9, 1.3, 1.9, -0.02, i + k);
  // coils of wire along the field, and a flag on the keep that shows over everything
  for (const [a, b, z] of [[-13, -4.4, -16.8], [4.4, 14, -16.8], [16, 32, -20]] as const) for (let x = a; x < b; x += 0.42) solid.push(bit(new THREE.TorusGeometry(0.46, 0.016, 4, 12).rotateY(Math.PI / 2 + 0.35), PALE, [x, 0.44, z]));
  solid.push(rod(0.13, 12, STEEL, [0, KEEP.top + 4, 47], undefined, 10, 0.06), rod(0.2, 0.3, BRASS, [0, KEEP.top + 10.1, 47])); for (let i = 0; i < 12; i++) solid.push(box(0.46, 3, 0.03, i % 6 === 5 ? BRASS : MAROON, [0.3 + i * 0.44, KEEP.top + 8.2 + Math.sin(i * 0.8) * 0.08, 47 + Math.sin(i * 0.75) * 0.25], [0, Math.cos(i * 0.75) * -0.4, 0]));
  solid.push(...move(bags(1.3, 3, 14), 8.6, 0, 17), ...move(bags(1.3, 3, 14), -5.2, 0, 34.5), rod(0.05, 0.4, RED, [0, KEEP.top + 10.4, 47]));
  return join({ solid }, flood(-6.3, 10.5, 1.6, 0.25, 4.2), flood(6.3, 10.5, 1.6, -0.25, 4.2), flood(-31.6, 10.5, -2.2, -0.2, 3.4), flood(31.6, 10.5, -2.2, 0.2, 3.4), brazier(-9.3, 12.2, -2.9, 1.3), brazier(9.3, 12.2, -2.9, 1.3));
};
/** What each step of the flag adds, on top of the ones before. */
export const STAGED = [held, fortified, stronghold] as const;
/** How bright the fires and lamps burn at `t` seconds. */
export const blaze = (t: number) => 1.9 + 0.35 * Math.sin(t * 9) * Math.sin(t * 5.3) + 0.2 * Math.sin(t * 17);
