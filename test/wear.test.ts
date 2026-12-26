import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Kit } from "../src/world/kit";
import { MARKS, MARK_SHEET, MURALS } from "../src/world/marks";
import { building, mass, STYLES, type StyleId } from "../src/world/parts/buildings";
import type { Dir, Face } from "../src/world/parts/forms";
import { place } from "../src/world/parts/plan";
import { TAGS, THROW_UPS, aircon, bars, cables, dish, drainpipe, mark, meter, mural, vent, weather, weatherHouse } from "../src/world/parts/wear";

const SIDES: Dir[] = ["x+", "x-", "z+", "z-"], all = { grime: 1, streaks: 1, cracks: 1, brick: 1, fade: 1, coat: 1, tags: 1, pipes: 1, clutter: 1, bars: 1 };
const backwards = (k: Kit) => { let bad = 0; for (const [s, b] of k.batches) { if (s === "cloth") continue; const P = (i: number) => new THREE.Vector3().fromArray(b.pos, i * 3); for (let i = 0; i < b.idx.length; i += 3) { const p = P(b.idx[i]!), n = P(b.idx[i + 1]!).sub(p).cross(P(b.idx[i + 2]!).sub(p)); if (n.length() > 1e-7 && n.dot(new THREE.Vector3().fromArray(b.nor, b.idx[i]! * 3)) < 0) bad++; } } return bad; };
/** Every piece of picture on a map: where it is on the wall and which bit of the sheet it shows, in pixels. */
const pieces = (k: Kit, s: "wear" | "murals" = "wear") => { const b = k.batches.get(s); return Array.from({ length: (b?.pos.length ?? 0) / 12 }, (_, i) => { const at = [0, 1, 2, 3].map((j) => b!.pos.slice((i * 4 + j) * 3, (i * 4 + j) * 3 + 3)), uv = [0, 1, 2, 3].map((j) => b!.uv.slice((i * 4 + j) * 2, (i * 4 + j) * 2 + 2)); return { at, nor: b!.nor.slice(i * 12, i * 12 + 3), uv, x: Math.min(...uv.map((q) => q[0]!)) * MARK_SHEET, y: (1 - Math.max(...uv.map((q) => q[1]!))) * MARK_SHEET }; }); };
const busy = (p: { y: number }) => p.y >= MARKS.snorp[1];
/** Whether writing runs left to right for somebody looking at the wall. */
const readable = (k: Kit, s: "wear" | "murals" = "wear") => pieces(k, s).every(({ at, uv, nor }) => { const right = new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3().fromArray(nor)), a = new THREE.Vector3().fromArray(at[0]!), b = new THREE.Vector3().fromArray(at[1]!); return b.sub(a).dot(right) * (uv[1]![0]! - uv[0]![0]!) > 0; });

test("nothing on a sheet overlaps, or runs off it, and the pictures are there", () => {
  for (const cells of [MARKS, MURALS]) { const c = Object.entries(cells); for (const [id, [x, y, w, h]] of c) { expect(x + w).toBeLessThanOrEqual(MARK_SHEET); expect(y + h).toBeLessThanOrEqual(MARK_SHEET); expect(c.filter(([o, [p, q, a, b]]) => o !== id && x < p + a && p < x + w && y < q + b && q < y + h).map(([o]) => o)).toEqual([]); } }
  for (const f of ["wear_diff", "wear_arm", "wear_nor", "murals_diff", "murals_arm"]) expect(existsSync(`public/tex/${f}.webp`)).toBe(true);
});
for (const id of Object.keys(STYLES) as StyleId[]) test(`a ${id} can be aged all over without covering a window or changing its shape`, () => {
  const plain = { x0: -6, x1: 6, z0: -8, z1: 8, floors: 2, style: id, doors: [["z-", 1]], windows: [["x+", 0, 1]] } as const, draw = (aged: boolean) => { const k = new Kit(), b = building(k, { ...plain, doors: [["z-", 1]], windows: [["x+", 0, 1]] }); if (aged) weatherHouse(b, all); return { k, b }; };
  const { k, b } = draw(true), was = draw(false).k; expect(backwards(k)).toBe(0); expect(b.fronts.map((f) => f.face.side).sort()).toEqual([...SIDES].sort());
  // all that's new to bullets, feet and the light is a box for each air conditioner
  const extra = k.soup.solid.length - was.soup.solid.length; expect(extra % 12).toBe(0); expect(k.soup.solid.slice(-extra || Infinity).every((s) => s === 1)).toBe(true); expect(k.soup.pos.slice(0, was.soup.pos.length)).toEqual(was.soup.pos);
  for (const f of b.fronts) for (const p of pieces(k)) {
    const X = f.face.side[0] === "x", flat = p.at.every((q) => Math.abs(q[X ? 0 : 2]! - f.face.at) < 0.1) && p.nor[X ? 0 : 2]! * (f.face.side[1] === "+" ? 1 : -1) > 0.5; if (!flat) continue;
    const u = p.at.map((q) => q[X ? 2 : 0]!), y = p.at.map((q) => q[1]!); expect(Math.min(...y)).toBeGreaterThan(f.y0 - 0.03); expect(Math.max(...y)).toBeLessThan(f.y1 + 0.03);
    for (const g of f.gaps) expect(Math.min(...u) < g.at + g.w / 2 - 0.01 && Math.max(...u) > g.at - g.w / 2 + 0.01 && Math.min(...y) < g.hi - 0.01 && Math.max(...y) > g.lo + 0.01).toBe(false);
    if (busy(p)) expect(Math.min(...y)).toBeGreaterThan(f.y0 + 2.09);
  }
});
test("the same seed ages a wall the same way, another one differently, and the kit's own dice aren't touched", () => {
  const draw = (seed: number) => { const k = new Kit(); weather({ k, side: "z+", at: 0 }, { from: 0, to: 14, y0: 0, y1: 7, seed }); return { wear: k.batches.get("wear"), next: k.rand() }; };
  expect(draw(1)).toEqual(draw(1)); expect(draw(1).wear).not.toEqual(draw(2).wear); expect(draw(1).next).toBe(new Kit().rand());
});
test("a row of houses never has the same fat letters twice running", () => {
  const k = new Kit(), seen: number[] = []; for (let i = 0; i < 24; i++) { const n = pieces(k).length; weather({ k, side: "z+", at: 0 }, { from: i * 9, to: i * 9 + 8, y0: 0, y1: 6, tags: 1 }); const fat = pieces(k).slice(n).find((p) => Math.abs(p.y - MARKS.snorp[1]) < 3); if (fat) seen.push(Math.floor(fat.x / 512)); }
  expect(seen.length).toBeGreaterThan(18); expect(new Set(seen).size).toBe(THROW_UPS.length); expect(seen.some((s, i) => s === seen[i - 1])).toBe(false);
});
test("writing reads left to right on every side of a house, and on the mirrored half of a map", () => {
  for (const flip of [false, true]) for (const side of SIDES) { const k = new Kit(); place(k, { yaw: Math.PI, flip }, () => { const f: Face = { k, side, at: 3 }; TAGS.forEach((t, i) => mark(f, t, i * 2, 3)); mural(f, "soup", 0, 4, { gaps: [{ at: 0.5, w: 1, lo: 3, hi: 4.4 }] }); }); expect(readable(k)).toBe(true); expect(readable(k, "murals")).toBe(true); expect(backwards(k)).toBe(0); }
});
test("a mural finds the wall between the windows, and leaves out the ones it can't miss", () => {
  const k = new Kit(), b = mass(k, { x0: 0, x1: 12, z0: 0, z1: 8, floors: 2, style: "greek", faces: ["z+"], blank: [["z+", 0, 8]] }); weatherHouse(b, { mural: { id: "chicken", side: "z+" } }); expect(pieces(k, "murals")).toHaveLength(1); expect(k.batches.size).toBeGreaterThan(2);
});
test("only what sticks out is solid", () => {
  const k = new Kit(), f: Face = { k, side: "z+", at: 0 }; drainpipe(f, 0, 0, 6); meter(f, 1, 1); cables(f, -5, 5, 3); dish(f, 2, 4); vent(f, 3, 1); bars(f, { at: 4, w: 1, lo: 1, hi: 2 }); aircon(f, -3, 4, { solid: false }); expect(k.soup.pos).toHaveLength(0); expect(backwards(k)).toBe(0);
  aircon(f, -1, 3); const hit = new Collision(k.soup).cast(new THREE.Vector3(-1, 3.3, 5), new THREE.Vector3(0, 0, -1), 9); expect(hit!.distance).toBeCloseTo(4.61, 2); expect(hit!.surface).toBe("shutter");
});
