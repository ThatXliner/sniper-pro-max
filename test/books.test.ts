import { expect, test } from "bun:test";
import * as THREE from "three";
import { Kit } from "../src/world/kit";
import { SPINE, BINDINGS } from "../src/world/marks";
import { board, books, post, recess, shelfCard, type Volume } from "../src/world/parts/books";
import type { Dir, Face } from "../src/world/parts/forms";
import { place } from "../src/world/parts/plan";

const SIDES: Dir[] = ["x+", "x-", "z+", "z-"], volumes: Volume[] = Array.from({ length: 24 }, (_, i) => ({ u: i * 0.07 + (i > 11 ? 0.2 : 0), w: 0.066, high: 0.24, hide: 0x8c3428, set: Math.floor(i / 6), gilt: i % 2 === 0 }));
const row = { y: 1, roof: 1.34, front: 0.08, back: -0.2, volumes, piles: [{ from: 1.9, to: 2.2, hides: [0x2f5548, 0xb8803c] }], from: 0, to: 2.4, close: true };
const drawn = (side: Dir, flip = false) => { const k = new Kit(); place(k, { yaw: 1, flip }, () => { const f: Face = { k, side, at: 3 }; for (let y = 0; y < 5; y++) books(f, { ...row, y: 1 + y, roof: 1.34 + y }); board(f, 0, 2.4, 1, 0.035, -0.2, 0.12, 0xf0c494); post(f, 0, 0.07, 0, 3, -0.2, 0.14, 0xc08c62); recess(f, 0, 2.4, 0, 3, -0.2); shelfCard(f, 1, 1, 0.12, 0); }); return k; };

test("books are only drawn: nothing to walk into, nothing in the bake, and the kit's dice aren't touched", () => {
  for (const side of SIDES) { const k = drawn(side); expect(k.batches.get("books")!.idx.length).toBeGreaterThan(300); expect(k.soup.solid).toHaveLength(0); expect(k.soup.pos).toHaveLength(0); expect(k.rand()).toBe(new Kit().rand()); }
});
test("every piece faces outward and says how much light it gets, on all sides and mirrored", () => {
  for (const side of SIDES) for (const flip of [false, true]) for (const b of drawn(side, flip).batches.values()) { let bad = 0; const P = (i: number) => new THREE.Vector3().fromArray(b.pos, i * 3); for (let i = 0; i < b.idx.length; i += 3) { const p = P(b.idx[i]!), n = P(b.idx[i + 1]!).sub(p).cross(P(b.idx[i + 2]!).sub(p)); if (n.length() > 1e-7 && n.dot(new THREE.Vector3().fromArray(b.nor, b.idx[i]! * 3)) < 0) bad++; } expect(bad).toBe(0); if (b.fade) expect(b.fade).toHaveLength(b.pos.length / 3); }
});
test("titles read left to right on every side, and on the mirrored half of a map", () => {
  for (const side of SIDES) for (const flip of [false, true]) {
    const b = drawn(side, flip).batches.get("books")!; let read = 0;
    // a spine standing up: four corners off the left of the sheet, as tall as its cell
    for (let i = 0; i + 3 < b.pos.length / 3; i++) { const uv = [0, 1, 2, 3].map((j) => [b.uv[(i + j) * 2]! * 2048, b.uv[(i + j) * 2 + 1]! * 2048] as const); if (uv.some(([u]) => u > BINDINGS.length * SPINE.w) || Math.abs(uv[0]![0] - uv[1]![0]) < 100 || Math.abs(uv[0]![1] - uv[1]![1]) > 1 || Math.abs(uv[1]![1] - uv[2]![1]) < 400) continue; const at = (j: number) => new THREE.Vector3().fromArray(b.pos, (i + j) * 3), n = new THREE.Vector3().fromArray(b.nor, i * 3); if (Math.abs(n.y) > 0.01) continue; const right = new THREE.Vector3(0, 1, 0).cross(n); expect(Math.sign(at(1).sub(at(0)).dot(right))).toBe(Math.sign(uv[1]![0] - uv[0]![0])); read++; }
    expect(read).toBeGreaterThan(20);
  }
});
test("two shelves given the same books don't come out the same", () => {
  const k = new Kit(), f: Face = { k, side: "z+", at: 0 }; books(f, row); const n = k.batches.get("books")!.uv.length; books(f, row); const uv = k.batches.get("books")!.uv; expect(uv.slice(n, n + 200)).not.toEqual(uv.slice(0, 200));
});
