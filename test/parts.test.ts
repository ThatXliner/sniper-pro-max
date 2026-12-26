import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Kit } from "../src/world/kit";
import { building, STYLES, type StyleId } from "../src/world/parts/buildings";
import { placed } from "../src/world/parts/mesh";
import type { Dir, V3 } from "../src/world/parts/forms";
import { poster, signboard } from "../src/world/parts/inside";
import { colonnade, curtainWall, roundTower, vault } from "../src/world/parts/masonry";
import { place, Plan } from "../src/world/parts/plan";
import { conveyor, scaffold, trussTower } from "../src/world/parts/steel";
import { bridge, stairs, tunnel } from "../src/world/parts/ways";
import { container } from "../src/world/steelwork";
import { hexLinear } from "../src/world/surfaces";
import { jar, tubes } from "../src/world/parts/lamps";
import { lampPost } from "../src/world/parts/yard";
import { Lettered, reads } from "./lettered";

const field = (draw: (k: Kit) => void) => { const k = new Kit(); k.slab("gravel", -20, 20, -0.5, 0, -20, 20, { bevel: 0 }); draw(k); return k; };
const far = 1.2;
/** Whether a bot can walk from one spot to another, and stand where it was told to. */
function walks(k: Kit, from: V3, to: V3) {
  const nav = new Nav(new Collision(k.soup), { bounds: { min: [-20, -1, -20], max: [20, 16, 20] }, wide: { cell: 0.5, roof: 14, reach: 1, snipers: 2 } }), at = (p: V3) => { const v = new THREE.Vector3(...p), i = nav.nearest(v); return i < 0 ? 99 : Math.hypot(nav.x[i]! - v.x, nav.y[i]! - v.y, nav.z[i]! - v.z); };
  if (at(from) > far || at(to) > far) return `nowhere to stand: ${at(from).toFixed(1)} from the start, ${at(to).toFixed(1)} from the end`;
  return nav.path(new THREE.Vector3(...from), new THREE.Vector3(...to)) ? "yes" : "no way there";
}
const backwards = (k: Kit) => { let bad = 0; for (const [s, b] of k.batches) { if (s === "cloth") continue; const P = (i: number) => new THREE.Vector3().fromArray(b.pos, i * 3); for (let i = 0; i < b.idx.length; i += 3) { const p = P(b.idx[i]!), n = P(b.idx[i + 1]!).sub(p).cross(P(b.idx[i + 2]!).sub(p)); if (n.length() > 1e-7 && n.dot(new THREE.Vector3().fromArray(b.nor, b.idx[i]! * 3)) < 0) bad++; } } return bad; };

for (const id of Object.keys(STYLES) as StyleId[]) test(`a ${id} can be walked into and climbed`, () => {
  const st = STYLES[id], flat = st.roof.kind === "flat" || st.roof.kind === "merlons", k = field((k) => building(k, { x0: -6, x1: 6, z0: -8, z1: 8, floors: 2, style: id, doors: [["z-", 1]], windows: [["x+", 0, 1]], stairs: [{ side: "x-", from: -6.6, toward: "+", floors: flat ? undefined : [0, 1] }], dress: ["home", "bedroom"] }));
  expect(backwards(k)).toBe(0); expect(walks(k, [1, 0, -12], [2, st.storey, 0])).toBe("yes"); if (flat) expect(walks(k, [1, 0, -12], [3, st.storey * 2, -5])).toBe("yes");
});

const CLIMBS: [string, (k: Kit) => void, V3, V3][] = [
  ["a round tower", (k) => { roundTower(k, 0, 0, 0, 3.6, 8); }, [0, 0, -7], [0, 8, -2.4]],
  ["a truss tower", (k) => { trussTower(k, 0, 0, 0, 3); }, [0.8, 0, -7], [0, 9, 3.1]],
  ["a scaffold", (k) => scaffold(k, -5, 5, 0, -1.1, 1.1, 3), [0, 0, 5], [-3, 6.6, -0.6]],
  ["a conveyor", (k) => { conveyor(k, [0, 0.1, -6], [0, 5, 4], 0); k.slab("concrete", -2, 2, 4.6, 5, 4, 7); }, [0, 0, -9], [0, 5, 5.5]],
  ["a curtain wall", (k) => { curtainWall(k, "z-", 0, -10, 10, 0, 4, { stairs: { from: -4, toward: "+" } }); }, [-6, 0, 6], [-8, 4, 1.4]],
  ["a gate in a curtain wall", (k) => { curtainWall(k, "z-", 0, -20, 20, 0, 4, { gate: { at: 0, w: 2.8, h: 3.2 } }); }, [0, 0, 6], [0, 0, -4]],
  ["a colonnade", (k) => colonnade(k, "z-", 0, -20, 20, 0), [0, 0, 5], [0, 0, -5]],
  ["a vaulted hall", (k) => { for (const x of [-4, 4]) k.slab("sandstone", x - 0.3, x + 0.3, 0, 6, -6, 6); vault(k, "z", 0, 7.4, -6, 6, 2.6, 6); }, [0, 0, -9], [0, 0, 9]],
  ["a covered bridge", (k) => { for (const e of [-1, 1]) stairs(k, 0, 0, e * 13, e > 0 ? "z-" : "z+", 3, 3); bridge(k, [0, 3, -13 + 4.26], [0, 3, 13 - 4.26], { kind: "covered", w: 4.2, bed: 0 }); }, [0, 0, -16], [0, 0, 16]],
  ["a stone bridge", (k) => { for (const e of [-1, 1]) stairs(k, 0, 0, e * 13, e > 0 ? "z-" : "z+", 3, 3); bridge(k, [0, 3, -13 + 4.26], [0, 3, 13 - 4.26], { kind: "stone", bed: 0 }); }, [0, 0, -16], [0, 0, 16]],
  ["a rope bridge", (k) => { for (const e of [-1, 1]) stairs(k, 0, 0, e * 13, e > 0 ? "z-" : "z+", 3, 3); bridge(k, [0, 3, -13 + 4.26], [0, 3, 13 - 4.26], { kind: "rope" }); }, [0, 0, -16], [0, 0, 16]],
  ["a tunnel", (k) => tunnel(k, [0, 0, -8], [0, 0, 8], 2.4, 2.6), [0, 0, -10], [0, 0, 10]],
];
for (const [name, draw, from, to] of CLIMBS) test(`bots get through or up ${name}`, () => { const k = field(draw); expect(backwards(k)).toBe(0); expect(walks(k, from, to)).toBe("yes"); });

test("boards, posters and containers read left to right on every side, on the mirrored half too", () => {
  for (const flip of [false, true]) for (const side of ["x+", "x-", "z+", "z-"] as Dir[]) {
    const k = new Lettered((k) => place(k, { yaw: Math.PI, flip }, () => { signboard({ k, side, at: 3 }, "NORTH HALL", 2, 3); poster({ k, side, at: 3 }, "cafe", -4, 3); container(k, 20, 0, 20, 6.06, side[0] as "x" | "z", { tint: 0xa04030, ink: 0x00ff00, brand: "KELP" }); }));
    expect(k.strokes.length).toBeGreaterThan(20); expect(k.unreadable()).toEqual([]); expect(reads(k.batches.get("signs")!)).toBe(true);
    // a container's words are the only green on it
    const steel = k.batches.get("shipPaint")!, green = hexLinear(0x00ff00), ink = steel.idx.filter((i) => green.every((c, j) => steel.col[i * 3 + j] === c)); expect(ink.length).toBeGreaterThan(300); expect(reads({ ...steel, idx: ink })).toBe(true); expect(backwards(k)).toBe(0);
  }
});
test("a turned and flipped part keeps its faces outward and its collision with it", () => {
  const k = field((k) => place(k, { x: 5, z: 3, yaw: 0.7, flip: true }, () => { building(k, { x0: -5, x1: 5, z0: -5, z1: 5, floors: 1, style: "cottage", doors: [["z-", 1]] }); })); expect(backwards(k)).toBe(0);
  const w = new Collision(k.soup), p = (x: number, z: number) => new THREE.Vector3(5 + Math.cos(0.7) * -x + Math.sin(0.7) * z, 1.5, 3 + Math.sin(0.7) * x + Math.cos(0.7) * z); expect(w.clear(p(1, -8), p(1, -3.5))).toBe(true); expect(w.clear(p(-3.4, -8), p(-3.4, -3.5))).toBe(false);
});
test("a plan gives the other team the same map turned round", () => {
  const plan = new Plan("turn"); plan.build(new Kit(), () => plan.post([3, 0, 20], [4, 0, 18])); expect(plan.posts.map((p) => p.team)).toEqual([0, 1]); expect(plan.posts[1]!.peek.map((n) => Math.round(n) + 0)).toEqual([-4, 0, -18]);
  expect(plan.lanes([[0, 0, 30], [5, 0, 0], [0, 0, -30]])).toHaveLength(2); expect(plan.lanes([[0, 0, 30], [0, 0, 0], [0, 0, -30]])).toHaveLength(1);
});

test("a lamp's looks never reach its bake, its bullets or the map's dice", () => {
  const plain = field((k) => { k.box("lampWarm", 5, 3, 0, 0.14, 0.07, 1.1, { solid: false, bevel: 0 }); }), covered = field((k) => { tubes(k, 5, 3, 0, 0.14, 0.07, 1.1); jar(k, [0, 2, 0]); });
  expect(covered.soup).toEqual(plain.soup); expect(covered.batches.get("lens")).toBeDefined();
  const posts = field((k) => { lampPost(k, [0, 0, 0], 0, { on: true }); lampPost(k, [4, 0, 0], 1, { kind: "old" }); lampPost(k, [8, 0, 0], 2, { kind: "twin" }); });
  expect(backwards(posts)).toBe(0); expect(posts.rand()).toBe(field(() => {}).rand());
});
test("a lamp and its opposite number on the other half aren't twins", () => {
  const lamps = field((k) => { for (const half of [0, Math.PI]) placed(k, [0, 0, 0], half, () => lampPost(k, [3, 0, 8])); }).batches.get("lens")!;
  expect(new Set(Array.from({ length: lamps.col.length / 3 }, (_, i) => lamps.col[i * 3 + 2]!)).size).toBe(2);
});
