import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Kit } from "../src/world/kit";
import { BOTTLES, CANS, DRINK_PARTS, DRINK_SHEET } from "../src/world/marks";
import { bottle, can, litter, machine, necks, spirit, standing, vending } from "../src/world/parts/drinks";
import type { Dir, Face } from "../src/world/parts/forms";
import { luck } from "../src/world/parts/hand";
import { place } from "../src/world/parts/plan";
import { reads } from "./lettered";

const SIDES: Dir[] = ["x+", "x-", "z+", "z-"], drawn = (k: Kit) => [...k.batches.values(), ...k.panes.flatMap((p) => [...p.drawn.glass.values(), ...p.drawn.behind.values()])], tris = (k: Kit) => drawn(k).reduce((n, b) => n + b.idx.length / 3, 0);
const backwards = (k: Kit) => { let bad = 0; for (const b of drawn(k)) { const P = (i: number) => new THREE.Vector3().fromArray(b.pos, i * 3); for (let i = 0; i < b.idx.length; i += 3) { const p = P(b.idx[i]!), n = P(b.idx[i + 1]!).sub(p).cross(P(b.idx[i + 2]!).sub(p)); if (n.length() > 1e-8 && n.dot(new THREE.Vector3().fromArray(b.nor, b.idx[i]! * 3)) < 0) bad++; } } return bad; };
const many = (draw: (f: Face, u: number) => void) => SIDES.flatMap((side) => [false, true].map((flip) => { const k = new Kit(); place(k, { yaw: 1, flip }, () => { for (let i = 0; i < 6; i++) draw({ k, side, at: 3 }, i * 1.3); }); return k; }));

test("nothing on the sheet overlaps or runs off it, and the pictures are there", () => {
  const c = Object.entries({ ...CANS, ...BOTTLES, ...DRINK_PARTS }); for (const [id, [x, y, w, h]] of c) { expect(x + w).toBeLessThanOrEqual(DRINK_SHEET); expect(y + h).toBeLessThanOrEqual(DRINK_SHEET); expect(c.filter(([o, [p, q, a, b]]) => o !== id && x < p + a && p < x + w && y < q + b && q < y + h)).toEqual([]); }
  for (const f of ["diff", "arm", "nor"]) expect(existsSync(`public/tex/drinks_${f}.webp`)).toBe(true);
});
test("a machine is only drawn, faces outward on every side and mirrored, and stays within its triangles", () => {
  for (const k of many((f, u) => machine(f, u, 0, 0xc83a34))) { expect(k.soup.pos).toHaveLength(0); expect(k.lamps).toHaveLength(0); expect(k.rand()).toBe(new Kit().rand()); expect(backwards(k)).toBe(0); expect(tris(k) / 6).toBeLessThan(4200); for (const b of drawn(k)) if (b.fade) expect(b.fade).toHaveLength(b.pos.length / 3); }
});
test("labels read left to right on every side, and on the mirrored half of a map", () => {
  for (const k of many((f, u) => { const y = 0; for (const [i, id] of (["lag", "wet"] as const).entries()) can(standing(f.k, [u, y, i], 1), id, { show: 1, stood: true }); bottle(standing(f.k, [u, y, 3]), "yellow", { show: 1 }); })) { const b = k.batches.get("drinks")!, up = b.idx.filter((_, i) => Math.abs(b.nor[b.idx[i - (i % 3)]! * 3 + 1]!) < 0.6); expect(reads({ ...b, idx: up })).toBe(true); }
});
test("two machines side by side don't sell the same things", () => {
  const k = new Kit(), f: Face = { k, side: "z+", at: 0 }; machine(f, 0, 0, 0xffffff); const n = k.batches.get("drinks")!.uv.length; machine(f, 1.1, 0, 0xffffff); const uv = k.batches.get("drinks")!.uv; expect(uv.slice(n, n + 2000)).not.toEqual(uv.slice(0, 2000));
});
test("a whole machine stops a bullet at its glass and lights the ground", () => {
  const k = new Kit(); vending({ k, side: "z+", at: 0 }, 0, 0, 0xc83a34); expect(k.lamps).toHaveLength(1); expect(new Collision(k.soup).cast(new THREE.Vector3(0, 1.2, 5), new THREE.Vector3(0, 0, -1), 9)!.distance).toBeCloseTo(4.21, 2);
});
test("loose drinks face outward however they lie", () => {
  const k = new Kit(); for (let i = 0; i < 40; i++) { const l = luck([i, 0, 0]); litter(k, [i, 0, 0], l); spirit(standing(k, [i, 0, 1]), l); necks(standing(k, [i, 0, 2]), 0.46, 0.36, l); } expect(backwards(k)).toBe(0);
});
