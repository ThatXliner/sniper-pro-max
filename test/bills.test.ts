import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { Kit } from "../src/world/kit";
import { BILL_SHEET, BILLS, billCell } from "../src/world/marks";
import { bills } from "../src/world/maps/lastorders/rooms";
import type { Dir } from "../src/world/parts/forms";

test("every poster has a picture and a place of its own on the sheet", () => {
  const c = BILLS.map(billCell); c.forEach(([x, y, w, h], i) => { expect(x + w).toBeLessThanOrEqual(BILL_SHEET); expect(y + h).toBeLessThanOrEqual(BILL_SHEET); expect(c.filter(([p, q, a, b], j) => j !== i && x < p + a && p < x + w && y < q + b && q < y + h)).toEqual([]); });
  for (const f of ["diff", "arm", "nor"]) expect(existsSync(`public/tex/bills_${f}.webp`)).toBe(true);
});
test("posters face out of the wall and read left to right on every side", () => {
  for (const side of ["x+", "x-", "z+", "z-"] as Dir[]) {
    const k = new Kit(); bills(k, side, 2, BILLS.map((_, i) => i), BILLS); const b = k.batches.get("bills")!, P = (i: number) => new THREE.Vector3().fromArray(b.pos, i * 3), N = (i: number) => new THREE.Vector3().fromArray(b.nor, i * 3); expect(b.fade).toHaveLength(b.pos.length / 3);
    for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [b.idx[i]!, b.idx[i + 1]!, b.idx[i + 2]!], n = N(p), right = new THREE.Vector3(0, 1, 0).cross(n); expect(P(q).sub(P(p)).cross(P(r).sub(P(p))).dot(n)).toBeGreaterThan(0);
      for (const [a, c] of [[p, q], [q, r], [r, p]] as const) { const across = P(c).sub(P(a)).dot(right); if (Math.abs(across) > 0.2) expect(Math.sign(b.uv[c * 2]! - b.uv[a * 2]!)).toBe(Math.sign(across)); }
    }
  }
});
