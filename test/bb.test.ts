import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { noTags, type Actor, type ShotTags } from "../src/game/actor";
import { Bot, animate } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { holdover, manual, SIDEARMS, zeroLift } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { EYES, Rig } from "../src/game/rig";
import { Score } from "../src/game/score";
import { MOST } from "../src/net/protocol";
import { Kit } from "../src/world/kit";
import type { SurfaceId } from "../src/world/surfaces";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const bb = SIDEARMS.find((r) => r.id === "bb")!, EYE = new THREE.Vector3(0, 1.62, 0);
/** Somebody standing there, turned `away` radians from facing you. */
function stand(metres: number, away = 0, x = 0) { const b = new Bot(2, "b", 1, new Rig(soldier)); b.alive = true; b.pos.set(x, 0, -metres); b.yaw = Math.PI + away; animate(b, 1 / 60, () => {}); return b; }
const chest = (b: Bot) => b.rig.j.chest.clone().lerp(b.rig.j.pelvis, 0.3), brow = (b: Bot) => eyes(b, 0.07);
/** The middle of the soft spot, or a point some metres above it or to its side. */
function eyes({ rig: { j, fwd } }: Bot, above = 0, beside = 0) { const up = j.head.clone().sub(j.neck).normalize(), out = fwd.clone().addScaledVector(up, -fwd.dot(up)).normalize(); return j.neck.clone().addScaledVector(up, EYES.up + above).addScaledVector(out, EYES.out).addScaledVector(new THREE.Vector3().crossVectors(up, out), beside); }

/** One shot at a point, allowing for the drop, and everything the BB did on its way. */
function pull(at: THREE.Vector3, foes: Bot[] = [], walls = new Kit(), fps = 60, from = EYE) {
  const hits: { who: Actor; zone: string; killed: boolean; tags: ShotTags; distance: number }[] = [], taps: { p: THREE.Vector3; kind: string }[] = [], score = new Score(), me = { id: 1, human: true, team: 0, alive: true, pos: new THREE.Vector3() } as unknown as Actor;
  walls.slab("sand", -60, 60, -2, -1, -90, 90);
  const fx = { peck() {}, roll() {}, bead() {} } as unknown as Fx;
  const b = new Bullets(new Collision(walls.soup), fx, () => foes, () => new THREE.Vector3(0, 999, 0), { onHit: (s, who, zone, _p, killed, distance) => hits.push({ who, zone, killed, tags: s.tags, distance }), onImpact: (p, kind) => taps.push({ p: p.clone(), kind }), onNearMiss() {}, smokeOnLine: () => false });
  const dir = at.clone().sub(from), far = dir.length(); dir.normalize(); dir.y += zeroLift(bb) + holdover(bb, far);
  b.fire({ origin: from, muzzle: from, dir, speed: bb.velocity, drop: bb.drop, power: bb.power, from: me, gun: bb, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 3 * fps; i++) b.update(1 / fps);
  return { hits, taps, score, flying: b.count };
}
const wall = (kind: SurfaceId, thick = 0.02) => { const k = new Kit(); k.slab(kind, -5, 5, -1, 4, -5 - thick, -5); return k; };

test("it takes seven BBs to the body to put somebody down, or two to the helmet", () => {
  for (const m of [3, 8, 15]) { const b = stand(m); let n = 0; while (b.alive && n < 99) { pull(chest(b), [b]); n++; } expect(n).toBe(7); }
  const b = stand(4); let n = 0; while (b.alive && n < 99) { pull(brow(b), [b]); n++; } expect(n).toBe(2);
});
test("one in the eye kills from in front, and it's a headshot with a name of its own", () => {
  for (const fps of [30, 60, 144]) for (const m of [1.5, 4, 8, 14]) for (const away of [0, 0.5, -0.5]) {
    const b = stand(m, away), { hits, score } = pull(eyes(b), [b], new Kit(), fps); expect(hits.length).toBe(1); expect(hits[0]).toMatchObject({ zone: "head", killed: true, tags: { eye: true } });
    const { awards } = score.kill({ zone: "head", distance: m, tags: hits[0]!.tags, revenge: false, saved: false, weapon: bb.name }, 1); expect(awards[0]!.text).toBe("Shot your eye out"); expect(awards.map((a) => a.text)).not.toContain("Headshot"); expect(score.heads).toBe(1);
  }
});
test("the same spot is only a head from the side, and safe from behind", () => {
  for (const away of [Math.PI / 2, -Math.PI / 2, 1.2, 2.4, Math.PI]) { const b = stand(4, away), { hits } = pull(eyes(b), [b]); expect(hits.length).toBe(1); expect(hits[0]!.tags.eye).toBeFalsy(); expect(b.alive).toBe(true); expect(b.hp).toBe(100 - bb.damage.head); }
});
test("the eyes are a small target", () => {
  for (const [above, beside] of [[0.03, 0], [-0.03, 0], [0, 0.055], [0, -0.055]] as const) { const b = stand(4), { hits } = pull(eyes(b, above, beside), [b]); expect(hits[0]?.zone).toBe("head"); expect(b.hp).toBe(100 - bb.damage.head); }
});
test("nothing is thin enough for a BB to go through", () => { for (const kind of ["plaster", "wood", "shutter", "pane", "cloth"] as const) { const b = stand(8), { hits, taps } = pull(chest(b), [b], wall(kind)); expect(hits.length).toBe(0); expect(taps[0]!.p.z).toBeCloseTo(-5, 2); expect(b.hp).toBe(100); } });
test("it stops in the first person it meets", () => { const a = stand(4), b = stand(6), { hits } = pull(chest(a), [a, b]); expect(hits.length).toBe(1); expect(b.hp).toBe(100); });
test("it comes back off stone and dies in sand and cloth", () => {
  const stone = pull(new THREE.Vector3(0, 1.6, -5), [], wall("plaster", 1)); expect(stone.taps.length).toBeGreaterThan(1); expect(stone.taps[1]!.p.z).toBeGreaterThan(-5); expect(stone.flying).toBe(0);
  for (const kind of ["sand", "cloth"] as const) expect(pull(new THREE.Vector3(0, 1.6, -5), [], wall(kind, 1)).taps.map((t) => t.kind)).toEqual(["bb_soft"]);
});
test("it bounces twice and no more", () => { const box = new Kit(); box.slab("concrete", -3, 3, -1, 4, -5, -4); box.slab("concrete", -3, 3, -1, 4, 4, 5); expect(pull(new THREE.Vector3(0, 1.6, -4), [], box).taps.length).toBeLessThanOrEqual(bb.bead!.bounces + 1); });
test("a kill off a wall is a ricochet", () => {
  // round a corner: off a wall on the right, into somebody the wall in the middle hides
  const k = new Kit(); k.slab("concrete", 2, 3, -1, 4, -20, 5); const b = stand(8); b.hp = 2; let hit;
  for (let x = 3; x < 12 && !hit; x += 0.1) hit = pull(new THREE.Vector3(2, 1.3, -x), [b], k).hits[0];
  expect(hit).toMatchObject({ killed: true, tags: { bounces: 1 } }); const s = new Score(); expect(s.kill({ zone: "torso", distance: 8, tags: hit!.tags, revenge: false, saved: false, weapon: bb.name }, 1).awards.map((a) => a.text)).toEqual(["Kill", "Ricochet"]);
});
test("a live room believes a BB in the eye, and nothing worse", () => { expect(MOST[bb.name]).toBe(bb.bead!.eye); expect(MOST[bb.name]).toBeGreaterThanOrEqual(100); for (const r of SIDEARMS) if (!r.bead) expect(MOST[r.name]).toBe(r.damage.head * (r.pellets?.count ?? 1) * (r.both ? r.mag : 1)); });
test("it drops 1 cm at 10 m, 15 cm at 25 m and 73 cm at 50 m", () => { const low = (m: number) => Math.tan(holdover(bb, m)) * m; expect(low(10)).toBeCloseTo(0.007, 2); expect(low(25)).toBeCloseTo(0.147, 2); expect(low(50)).toBeCloseTo(0.727, 2); });
test("650 BBs, and the lever between each", () => { expect(bb.mag).toBe(650); expect(manual(bb)).toBe(true); });
