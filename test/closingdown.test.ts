import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { posed } from "../src/engine/fittings";
import { Fixtures } from "../src/game/fixtures";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { lightsOf } from "../src/world/lights";
import { jumps } from "./jumps";

/** The bridge with its middle gone, and the ways off the roofs that are marked in yellow. The other half is the same in a mirror. */
await jumps("closingdown", [
  { name: "over the broken bridge, going west", from: [8.4, 5, 36.5], toward: "x-", edge: 1.55, lands: 5, past: -1.55 },
  { name: "over the broken bridge, going east", from: [-8.4, 5, 36.5], toward: "x+", edge: -1.55, lands: 5, past: 1.55 },
  { name: "shop roof down to the car deck", from: [-19, 10.05, 30.7], toward: "x-", edge: -23, lands: 5, past: -28 },
  { name: "atrium roof down to the shops, west", from: [-10.6, 15, 13.6], toward: "z+", edge: 17.3, lands: 10, past: 18 },
  { name: "atrium roof down over the skylight", from: [5.4, 15, 13.6], toward: "z+", edge: 17.3, lands: 10, past: 18 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), kit = async () => buildKit(await loadMap("closingdown"));
test("a dead escalator grinds on by one step when its steps or its stop button are hit, ends up looking as it was built, and does it again", async () => {
  const k = await kit(), pieces = k.hung.map((h) => h.drawn.body), heard: string[] = [], f = new Fixtures({ lights: lightsOf(k.batches, pieces), works: k.works, batches: k.batches, hung: pieces }, null, (cue) => heard.push(cue)), first = f.board.lights.length, all = k.works.flatMap((w, j) => (w.cue === "escalator_grind" ? [{ w, i: first + j }] : [])); expect(all.length).toBe(8);
  for (const { w, i } of all) {
    const [climbs, , sprout] = w.parts, up = V(...climbs!.axis), foot = V(...sprout!.pivot), flat = up.clone().setY(0).normalize(), side = V(flat.z, 0, -flat.x), corners = (at: () => (p: THREE.Vector3, part: number) => void) => w.parts.flatMap((p, n) => [...p.drawn.values()].flatMap((b) => { const move = at(), out: THREE.Vector3[] = []; for (let c = 0; c < b.pos.length; c += 3) { const v = V(b.pos[c]!, b.pos[c + 1]!, b.pos[c + 2]!); move(v, n); out.push(v); } return out; })), built = corners(() => () => {});
    const shots = [[foot.clone().addScaledVector(flat, 2).setY(foot.y + 3), V(0, -1, 0)], ...[1, -1].map((e) => [foot.clone().addScaledVector(flat, -0.02).addScaledVector(side, 2 * e).setY(foot.y + 0.5), side.clone().multiplyScalar(-e)] as const)] as const; let hits = 0;
    for (const [from, way] of shots) {
      const met = f.meet(from, way, 4); if (!met || met.who !== i) continue; hits++; heard.length = 0; f.strike(i, met.point, met.normal); expect(heard).toEqual(["escalator_grind"]);
      let far = 0, last: (THREE.Matrix4 | null)[] = []; for (let t = 0; t < 6 && f.hits[i]; t += 1 / 60) { const now = w.parts.map((p) => posed(w, p, f.hits[i]!)?.clone() ?? null); if (now[0]) { const go = V(0, 0, 0).applyMatrix4(now[0]).dot(up); expect(go).toBeGreaterThan(far - 0.05); far = Math.max(far, go); last = now; } f.update(1 / 60); }
      expect(f.moving).toBe(false); expect(far).toBeGreaterThan(climbs!.by - 0.03); expect(far).toBeLessThan(climbs!.by + 0.03);
      // the frame before it's put back, every corner of a step has one of the steps as built where it is
      const end = corners(() => (v, n) => { if (last[n]) v.applyMatrix4(last[n]!); }); for (const b of built.filter((_, n) => n % 7 === 0)) expect(Math.min(...end.map((e) => e.distanceTo(b)))).toBeLessThan(0.03);
    }
    /* two of them stand side by side, so one of its buttons may be behind the other's */ expect(hits).toBeGreaterThan(1);
  }
}, 60_000);
test("a shop dummy goes over stiff as a board, away from the round if there's room, lies on the floor and is up again next round", async () => {
  const k = await kit(), l = new LooseThings(k.looseThings, new Collision(k.soup)), all = l.list.flatMap((t, i) => (t.kind.does === "topples" ? [{ t, i }] : [])), p = V(0, 0, 0), q = new THREE.Quaternion(); expect(all.length).toBe(20); let flat = 0, away = 0, tries = 0;
  for (const { t, i } of all) for (let a = 0; a < 6.2; a += Math.PI / 3) {
    const way = V(Math.cos(a), 0, Math.sin(a)), mid = V(...t.at), from = mid.clone().addScaledVector(way, -0.8), met = l.meet(from, way, 1.6)!; expect(met.i).toBe(i); l.strike(i, met.point, way.clone().multiplyScalar(0.3)); tries++;
    const floor = t.at[1] - t.half[1] + 0.03, corners = () => { l.pose(i, p, q); return [...t.drawn.values()].flatMap((b) => { const out: THREE.Vector3[] = []; for (let c = 0; c < b.pos.length; c += 3) out.push(V(b.pos[c]!, b.pos[c + 1]!, b.pos[c + 2]!).sub(mid).applyQuaternion(q).add(p)); return out; }); };
    for (let s = 0; s < 3; s += 1 / 30) { l.update(1 / 30); if (s < 1.6) for (const c of corners().filter((_, n) => n % 9 === 0)) expect(c.y).toBeGreaterThan(floor - 0.06); }
    expect(l.moving).toBe(false); expect(l.meet(from, way, 1.6)?.i).not.toBe(i); if (V(0, 1, 0).applyQuaternion(q).y < 0.3) { flat++; if (p.clone().sub(mid).dot(way) > 0) away++; }
    const was = p.clone(), rows = l.save(); l.clear(); l.pose(i, p, q); expect(p.distanceTo(mid)).toBeLessThan(1e-6); l.load(rows); l.pose(i, p, q); expect(p.distanceTo(was)).toBeLessThan(0.01); l.clear();
  }
  expect(flat).toBeGreaterThan(tries * 0.9); expect(away).toBeGreaterThan(tries * 0.7);
}, 60_000);
